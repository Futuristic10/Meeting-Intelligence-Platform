export type ActionItemStatus = 'pending' | 'in_progress' | 'completed';

export interface ActionItem {
  id: string;
  meeting_id: string;
  task: string;
  owner: string | null;
  deadline: string | null;
  confidence_score: number | null;
  review_status: string | null;
  status: ActionItemStatus;
  created_at: string;
  updated_at: string;
}
