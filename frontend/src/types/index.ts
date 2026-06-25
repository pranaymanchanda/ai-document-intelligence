export type UserRole = "admin" | "editor" | "viewer";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export type DocumentStatus = "pending" | "processing" | "ready" | "failed";
export type FileType = "pdf" | "image";

export interface Document {
  id: string;
  title: string;
  filename: string;
  file_size: number;
  mime_type: string;
  file_type: FileType;
  owner_id: string;
  status: DocumentStatus;
  summary: string | null;
  page_count: number | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentDetail extends Document {
  extracted_text: string | null;
}

export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export type AnnotationType = "highlight" | "comment" | "underline" | "strikethrough" | "rect";

export interface AnnotationPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  rects?: Array<{ x: number; y: number; width: number; height: number }>;
  selectedText?: string;
}

export interface Annotation {
  id: string;
  document_id: string;
  user_id: string;
  page_number: number;
  annotation_type: AnnotationType;
  content: string | null;
  color: string;
  position: AnnotationPosition;
  created_at: string;
  updated_at: string;
}

export interface DocumentPermission {
  id: string;
  document_id: string;
  user_id: string | null;
  role: string | null;
  permission: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface SearchResult extends Document {
  similarity?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface AdminStats {
  users: {
    total: number;
    active: number;
    by_role: Record<UserRole, number>;
  };
  documents: {
    total: number;
    by_status: Record<DocumentStatus, number>;
  };
}
