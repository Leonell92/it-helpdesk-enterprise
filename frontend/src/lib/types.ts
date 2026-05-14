export type Role = "employee" | "support" | "admin";

export type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_for_user"
  | "escalated"
  | "resolved"
  | "closed";

export type Priority = "low" | "medium" | "high" | "critical";

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  status: TicketStatus;
  created_at: string;
  assigned_to_id?: string | null;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  content: string;
  is_internal_note: boolean;
  created_at: string;
}

export interface Attachment {
  id: string;
  ticket_id: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

export interface TicketDetail {
  ticket: Ticket;
  comments: TicketComment[];
  attachments: Attachment[];
}
