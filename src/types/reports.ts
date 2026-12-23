export type ReportType = "question" | "content" | "user" | "comment" | "exam" | "list" | "bug" | "suggestion" | "other";

export type ReportStatus = "pending" | "reviewing" | "resolved" | "rejected";

export type ReportPriority = "low" | "normal" | "high" | "urgent";

export interface UserReport {
  id: number;
  user_id: string;
  type: ReportType;
  description: string | null;
  target_type: string | null;
  target_id: string | null;
  page_url: string | null;
  status: ReportStatus;
  priority: ReportPriority;
  metadata: Record<string, unknown>;
  admin_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export type CreateUserReport = Pick<UserReport, "type" | "user_id"> &
  Partial<Pick<UserReport, "description" | "target_type" | "target_id" | "page_url" | "metadata">>;

export type UpdateUserReport = Partial<
  Pick<UserReport, "status" | "priority" | "admin_notes" | "resolved_by" | "resolved_at">
>;
