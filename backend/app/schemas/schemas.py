from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from app.models.models import TicketCategory, TicketPriority, TicketStatus, UserRole


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str = Field(min_length=8)
    role: UserRole = UserRole.employee


class UserOut(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr
    role: UserRole
    is_active: bool

    class Config:
        from_attributes = True


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class TicketCreate(BaseModel):
    title: str
    description: str
    category: TicketCategory
    priority: TicketPriority = TicketPriority.medium
    department_id: UUID | None = None


class TicketUpdate(BaseModel):
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    assigned_to_id: UUID | None = None


class TicketOut(BaseModel):
    id: UUID
    ticket_number: str
    title: str
    description: str
    category: TicketCategory
    priority: TicketPriority
    status: TicketStatus
    created_by_id: UUID
    assigned_to_id: UUID | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CommentCreate(BaseModel):
    content: str
    is_internal_note: bool = False


class CommentOut(BaseModel):
    id: UUID
    ticket_id: UUID
    author_id: UUID
    content: str
    is_internal_note: bool
    created_at: datetime

    class Config:
        from_attributes = True


class AttachmentOut(BaseModel):
    id: UUID
    ticket_id: UUID
    file_name: str
    file_path: str
    mime_type: str
    file_size: int
    created_at: datetime

    class Config:
        from_attributes = True


class TicketDetailOut(BaseModel):
    ticket: TicketOut
    comments: list[CommentOut]
    attachments: list[AttachmentOut]


class AIRequest(BaseModel):
    title: str
    description: str


class AIReplyRequest(BaseModel):
    title: str
    description: str
    conversation: str = ""
