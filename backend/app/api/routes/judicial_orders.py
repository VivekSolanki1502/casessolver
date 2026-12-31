import hashlib
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from backend.app.database import get_db
from backend.app.schemas.analysis import JudicialOrderCreate, JudicialOrderResponse
from backend.app.models.judicial_order import JudicialOrder
from backend.app.models.analysis_report import AnalysisReport
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.permission_service import PermissionService
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService
from backend.app.utils.logging_config import logger

router = APIRouter(prefix="/judicial-orders", tags=["Judicial Orders"])


@router.get("/case/{case_id}", response_model=List[JudicialOrderResponse])
def get_case_orders(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    orders = db.query(JudicialOrder).filter(JudicialOrder.case_id == case_id).all()

    results = []
    for ord_item in orders:
        # Draft judicial orders are visible ONLY to the presiding judge
        if ord_item.status == "draft" and current_user.role != "judge":
            continue
        resp = JudicialOrderResponse.model_validate(ord_item)
        if current_user.role != "judge":
            resp.private_judge_notes = None
        results.append(resp)
    return results


@router.post("", response_model=JudicialOrderResponse)
def create_judicial_order(
    order_in: JudicialOrderCreate,
    db: Session = Depends(get_db),
    # Strictly judges ONLY — administrators and AI cannot sign or record judicial orders.
    current_user: User = Depends(require_role(["judge"], allow_admin=False)),
):
    case = PermissionService.verify_case_access(db, order_in.case_id, current_user, "judicial_order")

    if order_in.order_type == "final_judgment" and order_in.sign_and_record:
        report = db.query(AnalysisReport).filter(AnalysisReport.case_id == case.id).first()
        if report and report.status not in {"judge_accepted", "judge_edited", "judge_rejected"}:
            raise HTTPException(
                status_code=409,
                detail="Review the current advisory brief and record an accept, modify, or reject decision before recording a final judgment.",
            )

    status_str = "recorded" if order_in.sign_and_record else "draft"
    sig_hash = None
    recorded_dt = None
    now = datetime.now(timezone.utc)

    if order_in.sign_and_record:
        hasher = hashlib.sha256()
        hasher.update(
            f"{case.case_number}:{order_in.order_title}:{order_in.order_body}:{current_user.id}:{now.isoformat()}".encode("utf-8")
        )
        sig_hash = hasher.hexdigest()
        recorded_dt = now
        case.procedural_status = "Order Recorded"

    order = JudicialOrder(
        case_id=order_in.case_id,
        judge_id=current_user.id,
        order_type=order_in.order_type,
        order_title=order_in.order_title.strip(),
        order_body=order_in.order_body.strip(),
        private_judge_notes=order_in.private_judge_notes,
        status=status_str,
        digital_signature_hash=sig_hash,
        recorded_at=recorded_dt,
    )
    try:
        db.add(order)
        db.commit()
        db.refresh(order)
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to persist judicial order.")
        raise HTTPException(status_code=500, detail="Failed to record judicial order.")

    if order.status == "recorded":
        NotificationService.notify_order_recorded(
            db=db,
            case=case,
            order_title=order.order_title,
            order_type=order.order_type,
            order_id=order.id,
        )

    AuditService.log_action(
        db=db,
        action="RECORD_JUDICIAL_ORDER",
        resource_type="judicial_order",
        resource_id=order.id,
        user=current_user,
        case_id=case.id,
        details={"order_type": order.order_type, "status": order.status},
    )
    return order
