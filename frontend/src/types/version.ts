export type ChangeType = 'ai_generated' | 'ai_improved' | 'user_edited' | 'restored';
export type EntityType = 'summary' | 'action_items' | 'mom';

export interface Version {
  id: string;
  meeting_id: string;
  entity_type: EntityType;
  version_number: number;
  change_type: ChangeType;
  snapshot: string;
  description: string | null;
  created_at: string;
}
