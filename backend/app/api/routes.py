import asyncio
import csv
import io
from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.realtime import notify_ticket_changed
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.db.session import SessionLocal, get_db
from app.models.models import (
    ActivityLog,
    Attachment,
    KnowledgeBaseArticle,
    Notification,
    Ticket,
    TicketComment,
    TicketStatus,
    User,
    UserRole,
)
from app.schemas.schemas import (
    AIRequest,
    AIReplyRequest,
    CommentCreate,
    CommentOut,
    LoginInput,
    TicketCreate,
    TicketDetailOut,
    TicketOut,
    TicketUpdate,
    Token,
    UserCreate,
    UserOut,
)
from app.services.ai_service import get_ai_suggestions

router = APIRouter(prefix="/api")


def _create_notification(db: Session, user_id, title: str, message: str):
    db.add(Notification(user_id=user_id, title=title, message=message))


@router.post("/auth/register", response_model=UserOut)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/auth/login", response_model=Token)
def login(payload: LoginInput, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return Token(access_token=create_access_token(user.id))


@router.get("/auth/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/tickets", response_model=TicketOut)
def create_ticket(payload: TicketCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    ticket = Ticket(
        ticket_number=f"IT-{datetime.utcnow().strftime('%Y%m%d')}-{str(uuid4())[:6].upper()}",
        title=payload.title,
        description=payload.description,
        category=payload.category,
        priority=payload.priority,
        department_id=payload.department_id,
        created_by_id=current_user.id,
    )
    db.add(ticket)
    db.add(
        ActivityLog(
            actor_id=current_user.id,
            entity_type="ticket",
            entity_id=str(ticket.id),
            action="created",
            details=ticket.title,
        )
    )
    if current_user.id:
        _create_notification(db, current_user.id, "Ticket Created", f"{ticket.ticket_number} has been created.")
    db.commit()
    db.refresh(ticket)
    notify_ticket_changed(ticket.id)
    return ticket


@router.get("/tickets", response_model=list[TicketOut])
def list_tickets(
    status_filter: TicketStatus | None = None,
    q: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Ticket)
    if current_user.role == UserRole.employee:
        query = query.filter(Ticket.created_by_id == current_user.id)
    if current_user.role == UserRole.support:
        query = query.filter((Ticket.assigned_to_id == current_user.id) | (Ticket.assigned_to_id.is_(None)))
    if status_filter:
        query = query.filter(Ticket.status == status_filter)
    if q:
        query = query.filter((Ticket.title.ilike(f"%{q}%")) | (Ticket.description.ilike(f"%{q}%")))
    return query.order_by(Ticket.created_at.desc()).all()


@router.get("/tickets/{ticket_id}", response_model=TicketDetailOut)
def get_ticket_detail(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if current_user.role == UserRole.employee and ticket.created_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only access your own tickets")
    if current_user.role == UserRole.support and ticket.assigned_to_id not in [None, current_user.id]:
        raise HTTPException(status_code=403, detail="Ticket is not assigned to you")

    comments_query = db.query(TicketComment).filter(TicketComment.ticket_id == ticket.id)
    if current_user.role == UserRole.employee:
        comments_query = comments_query.filter(TicketComment.is_internal_note.is_(False))
    comments = comments_query.order_by(TicketComment.created_at.asc()).all()
    attachments = db.query(Attachment).filter(Attachment.ticket_id == ticket.id).order_by(Attachment.created_at.asc()).all()
    return {"ticket": ticket, "comments": comments, "attachments": attachments}


@router.patch("/tickets/{ticket_id}", response_model=TicketOut)
def update_ticket(
    ticket_id: str,
    payload: TicketUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.support, UserRole.admin)),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(ticket, field, value)
    if payload.status == TicketStatus.resolved and not ticket.resolved_at:
        ticket.resolved_at = datetime.utcnow()
    db.add(ticket)
    db.add(
        ActivityLog(
            actor_id=current_user.id,
            entity_type="ticket",
            entity_id=str(ticket.id),
            action="updated",
            details=f"status={ticket.status}, priority={ticket.priority}",
        )
    )
    if ticket.created_by_id:
        _create_notification(
            db,
            ticket.created_by_id,
            "Ticket Updated",
            f"{ticket.ticket_number} has been updated to {ticket.status.value}.",
        )
    db.commit()
    db.refresh(ticket)
    notify_ticket_changed(ticket.id)
    return ticket


@router.post("/tickets/{ticket_id}/comments", response_model=CommentOut)
def add_comment(
    ticket_id: str,
    payload: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    comment = TicketComment(
        ticket_id=ticket_id,
        author_id=current_user.id,
        content=payload.content,
        is_internal_note=payload.is_internal_note and current_user.role in [UserRole.support, UserRole.admin],
    )
    db.add(comment)
    db.add(
        ActivityLog(
            actor_id=current_user.id,
            entity_type="ticket_comment",
            entity_id=str(comment.id),
            action="commented",
            details=f"Ticket {ticket_id}",
        )
    )
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket and ticket.created_by_id != current_user.id:
        _create_notification(
            db,
            ticket.created_by_id,
            "New Reply on Ticket",
            f"There is a new update on {ticket.ticket_number}.",
        )
    db.commit()
    db.refresh(comment)
    notify_ticket_changed(ticket_id)
    return comment


@router.post("/tickets/{ticket_id}/attachments")
async def upload_attachment(
    ticket_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    file_path = f"uploads/{uuid4()}-{file.filename}"
    content = await file.read()
    with open(f"app/{file_path}", "wb") as output:
        output.write(content)

    attachment = Attachment(
        ticket_id=ticket_id,
        uploaded_by_id=current_user.id,
        file_name=file.filename,
        file_path=file_path,
        mime_type=file.content_type or "application/octet-stream",
        file_size=len(content),
    )
    db.add(attachment)
    db.add(
        ActivityLog(
            actor_id=current_user.id,
            entity_type="attachment",
            entity_id=str(attachment.id),
            action="uploaded",
            details=f"{file.filename} attached to ticket {ticket_id}",
        )
    )
    db.commit()
    notify_ticket_changed(ticket_id)
    return {"message": "Attachment uploaded"}


@router.post("/ai/suggest")
async def ai_suggest(payload: AIRequest, current_user: User = Depends(require_roles(UserRole.support, UserRole.admin))):
    return await get_ai_suggestions(payload.title, payload.description)


@router.post("/ai/reply-draft")
async def ai_reply_draft(
    payload: AIReplyRequest,
    current_user: User = Depends(require_roles(UserRole.support, UserRole.admin)),
):
    combined = f"{payload.description}\n\nConversation context:\n{payload.conversation or 'No conversation yet.'}"
    suggestion = await get_ai_suggestions(payload.title, combined)
    if "reply_draft" in suggestion:
        return {"reply_draft": suggestion["reply_draft"]}
    return {
        "reply_draft": "Thanks for the update. We are actively investigating this issue and will provide next steps soon."
    }


@router.get("/dashboard/admin")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin)),
):
    total_tickets = db.query(func.count(Ticket.id)).scalar() or 0
    open_tickets = db.query(func.count(Ticket.id)).filter(Ticket.status == TicketStatus.open).scalar() or 0
    resolved_tickets = db.query(func.count(Ticket.id)).filter(Ticket.status == TicketStatus.resolved).scalar() or 0
    users = db.query(func.count(User.id)).scalar() or 0
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "resolved_tickets": resolved_tickets,
        "users": users,
    }


@router.get("/knowledge-base")
def list_knowledge_base(q: str | None = None, db: Session = Depends(get_db)):
    query = db.query(KnowledgeBaseArticle)
    if q:
        query = query.filter(
            (KnowledgeBaseArticle.title.ilike(f"%{q}%")) | (KnowledgeBaseArticle.content.ilike(f"%{q}%"))
        )
    return query.order_by(KnowledgeBaseArticle.created_at.desc()).all()


@router.get("/notifications")
def notifications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Notification).filter(Notification.user_id == current_user.id).order_by(Notification.created_at.desc()).all()


@router.get("/tickets/export/csv")
def export_tickets_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.support, UserRole.admin)),
):
    tickets = db.query(Ticket).order_by(Ticket.created_at.desc()).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "ticket_number",
            "title",
            "category",
            "priority",
            "status",
            "created_at",
            "assigned_to_id",
        ]
    )
    for ticket in tickets:
        writer.writerow(
            [
                ticket.ticket_number,
                ticket.title,
                ticket.category.value,
                ticket.priority.value,
                ticket.status.value,
                ticket.created_at.isoformat(),
                ticket.assigned_to_id or "",
            ]
        )
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tickets-export.csv"},
    )


@router.websocket("/ws/activity")
async def activity_ws(websocket: WebSocket):
    from app.core.realtime import register_subscriber, unregister_subscriber

    token = websocket.query_params.get("token")
    user_id = decode_access_token(token or "")
    if not user_id:
        await websocket.close(code=1008)
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
    finally:
        db.close()
    if not user:
        await websocket.close(code=1008)
        return

    await websocket.accept()
    push_queue = register_subscriber()
    last_fingerprint = ""
    try:
        while True:
            # Instant push when tickets change (Swagger / another tab / same app)
            try:
                push = await asyncio.wait_for(push_queue.get(), timeout=0.4)
                await websocket.send_json(push)
                while True:
                    try:
                        extra = push_queue.get_nowait()
                        await websocket.send_json(extra)
                    except asyncio.QueueEmpty:
                        break
            except asyncio.TimeoutError:
                pass

            db = SessionLocal()
            try:
                activities = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(15).all()
                fingerprint = f"{activities[0].id if activities else 'empty'}:{len(activities)}"
                if fingerprint != last_fingerprint:
                    await websocket.send_json(
                        {
                            "type": "activity",
                            "items": [
                                {
                                    "id": str(a.id),
                                    "action": a.action,
                                    "entity_type": a.entity_type,
                                    "details": a.details,
                                    "created_at": a.created_at.isoformat(),
                                }
                                for a in activities
                            ],
                        }
                    )
                    last_fingerprint = fingerprint
            finally:
                db.close()
            await asyncio.sleep(0.6)
    except WebSocketDisconnect:
        pass
    finally:
        unregister_subscriber(push_queue)
