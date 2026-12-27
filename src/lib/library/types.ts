export type MemberType = "umum" | "pelajar" | "mahasiswa";
export type MembershipStatus = "aktif" | "nonaktif" | "dibekukan";
export type CardStatus = "active" | "revoked" | "expired";
export type CopyStatus =
  | "available"
  | "reserved"
  | "borrowed"
  | "maintenance"
  | "lost";
export type BookCondition = "baik" | "rusak" | "hilang";
export type BorrowRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "expired"
  | "fulfilled";
export type LoanStatus = "active" | "completed" | "overdue";
export type FineStatus = "unpaid" | "paid" | "waived";

export interface MemberProfile {
  id: string;
  user_id: string;
  member_number: string;
  phone: string;
  address: string;
  member_type: MemberType;
  membership_status: MembershipStatus;
  registered_at: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemberCard {
  id: string;
  profile_id: string;
  card_code: string;
  status: CardStatus;
  issued_at: string;
  created_at: string;
  updated_at: string;
}

export interface BookCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Book {
  id: string;
  category_id: string | null;
  title: string;
  isbn: string;
  author: string;
  publisher: string;
  publish_year: number | null;
  description: string;
  cover_url: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookWithStats extends Book {
  category_name: string | null;
  total_copies: number;
  available_copies: number;
}

export interface BookCopy {
  id: string;
  book_id: string;
  inventory_code: string;
  status: CopyStatus;
  condition: BookCondition;
  notes: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BorrowRequest {
  id: string;
  request_code: string;
  user_id: string;
  status: BorrowRequestStatus;
  pickup_deadline: string | null;
  notes: string;
  reject_reason: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BorrowRequestItem {
  id: string;
  request_id: string;
  book_id: string;
  quantity: number;
  assigned_copy_id: string | null;
  created_at: string;
}

export interface Loan {
  id: string;
  loan_code: string;
  user_id: string;
  request_id: string | null;
  processed_by: string;
  borrowed_at: string;
  due_at: string;
  status: LoanStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface LoanItem {
  id: string;
  loan_id: string;
  copy_id: string;
  returned_at: string | null;
  return_condition: BookCondition | null;
  created_at: string;
}

export interface ReturnRecord {
  id: string;
  loan_item_id: string;
  processed_by: string;
  condition: BookCondition;
  notes: string;
  returned_at: string;
  created_at: string;
}

export interface Fine {
  id: string;
  loan_item_id: string;
  user_id: string;
  amount: number;
  reason: string;
  status: FineStatus;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
