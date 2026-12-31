from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
import hashlib
from typing import List
from backend.app.database import get_db
from backend.app.schemas.analysis import JudicialOrderCreate, JudicialOrderResponse
from backend.app.models.judicial_order import JudicialOrder
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.permission_service import PermissionService
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/judicial-orders", tags=["Judicial Orders"])

@router.get("/case/{case_id}", response_model=List[JudicialOrderResponse])
def get_case_orders(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    orders = db.query(JudicialOrder).filter(JudicialOrder.case_id == case_id).all()
    
    # Hide private_judge_notes if requester is not a judge or admin!
    results = []
    for ord_item in orders:
        resp = JudicialOrderResponse.model_validate(ord_item)
        if current_user.role not in ["judge", "admin"]:
            resp.private_judge_notes = None # Redacted from parties and general public
        results.append(resp)
    return results

@router.post("", response_model=JudicialOrderResponse)
def create_judicial_order(
    order_in: JudicialOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["judge", "admin"]))
):
    case = db.query(Case).filter(Case.id == order_in.case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    status_str = "recorded" if order_in.sign_and_record else "draft"
    sig_hash = None
    recorded_dt = None

    if order_in.sign_and_record:
        # Create digital signature hash
        hasher = hashlib.sha256()
        hasher.update(f"{case.case_number}:{order_in.order_title}:{order_in.order_body}:{current_user.id}:{datetime.utcnow().isoformat()}".encode("utf-8"))
        sig_hash = hasher.hexdigest()
        recorded_dt = datetime.utcnow()
        case.procedural_status = "Order Recorded"

    order = JudicialOrder(
        case_id=order_in.case_id,
        judge_id=current_user.id,
        order_type=order_in.order_type,
        order_title=order_in.order_title,
        order_body=order_in.order_body,
        private_judge_notes=order_in.private_judge_notes,
        status=status_str,
        digital_signature_hash=sig_hash,
        recorded_at=recorded_dt
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    # Disclose order notification if recorded
    if order.status == "recorded":
        NotificationService.notify_order_recorded(
            db=db,
            case=case,
            order_title=order.order_title,
            order_type=order.order_type
        )

    AuditService.log_action(
        db=db,
        action="RECORD_JUDICIAL_ORDER",
        resource_type="judicial_order",
        resource_id=order.id,
        user=current_user,
        case_id=case.id,
        details={"order_title": order.order_title, "status": order.status, "type": order.order_type}
    )

    return order
