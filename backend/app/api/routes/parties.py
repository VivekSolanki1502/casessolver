from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.app.database import get_db
from backend.app.schemas.party import PartyResponse, PartyCreate
from backend.app.models.party import Party
from backend.app.models.user import User
from backend.app.dependencies import get_current_user
from backend.app.services.permission_service import PermissionService
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/parties", tags=["Parties"])

@router.get("/case/{case_id}", response_model=List[PartyResponse])
def get_case_parties(case_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return db.query(Party).filter(Party.case_id == case_id).all()

@router.post("/{party_id}/acknowledge-service")
def acknowledge_service(party_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    party = db.query(Party).filter(Party.id == party_id).first()
    if not party:
        raise HTTPException(status_code=404, detail="Party record not found")

    # Only that party or court staff can acknowledge
    if current_user.email != party.email and current_user.role not in ["court_staff", "admin"]:
        raise HTTPException(status_code=403, detail="Unauthorized to acknowledge service on behalf of another party")

    party.service_status = "Service Acknowledged"
    party.is_verified = True
    db.commit()

    AuditService.log_action(
        db=db,
        action="ACKNOWLEDGE_SERVICE",
        resource_type="party",
        resource_id=party.id,
        user=current_user,
        case_id=party.case_id,
        details={"party_type": party.party_type, "status": party.service_status}
    )

    return {"message": "Service of notice successfully acknowledged", "service_status": party.service_status}
