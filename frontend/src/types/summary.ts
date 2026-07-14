export interface TimelineEntry {
  timestamp_seconds: number;
  label: string;
}

export interface ClarificationQuestion {
  question: string;
  context: string | null;
  type: string;
}

export interface MeetingMemory {
  previous_context: string | null;
  whats_new: string[] | null;
  whats_changed: string[] | null;
  still_pending: string[] | null;
  resolved_items: string[] | null;
}

export interface Summary {
  id: string;
  meeting_id: string;
  meeting_purpose: string | null;
  executive_summary: string | null;
  key_decisions: string[] | null;
  risks: string[] | null;
  open_questions: string[] | null;
  ai_clarification_questions: ClarificationQuestion[] | null;
  meeting_memory: MeetingMemory | null;
  timeline_entries: TimelineEntry[] | null;
  decision_register: any[] | null;
  open_issues: any[] | null;
  suggested_next_steps: string[] | null;
  raw_editor_content: string | null;
  mom_content: string | null;
  created_at: string;
}
