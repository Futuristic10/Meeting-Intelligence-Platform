export type MeetingStatus = 'uploading' | 'transcribing' | 'analyzing' | 'ready' | 'error';

export interface Meeting {
  id: string;
  title: string;
  description: string | null;
  audio_file_path: string | null;
  duration_seconds: number | null;
  status: MeetingStatus;
  created_at: string;
  updated_at: string;
}

export interface MeetingList {
  meetings: Meeting[];
  total: number;
}
