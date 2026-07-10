export type TemplateCategory = 'executive' | 'client' | 'engineering' | 'sprint' | 'weekly' | 'general' | 'custom';

export interface MomTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  structure: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}
