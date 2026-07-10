export const APP_NAME = 'MeetingMind';
export const APP_DESCRIPTION = 'AI Meeting Intelligence Platform';

export const SUPPORTED_AUDIO_FORMATS = [
  'audio/mpeg',      // .mp3
  'audio/mp4',       // .m4a
  'audio/wav',       // .wav
  'audio/webm',      // .webm
  'audio/ogg',       // .ogg
  'video/mp4',       // .mp4 (video with audio)
  'audio/x-m4a',     // .m4a alternative
];

export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const MEETING_STATUS_LABELS: Record<string, string> = {
  uploading: 'Uploading',
  transcribing: 'Transcribing',
  analyzing: 'Analyzing',
  ready: 'Ready',
  error: 'Error',
};

export const MEETING_STATUS_COLORS: Record<string, string> = {
  uploading: 'text-info',
  transcribing: 'text-warning',
  analyzing: 'text-warning',
  ready: 'text-success',
  error: 'text-destructive',
};

export const TEMPLATE_CATEGORIES = [
  { value: 'executive', label: 'Executive' },
  { value: 'client', label: 'Client' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'sprint', label: 'Sprint' },
  { value: 'weekly', label: 'Weekly Status' },
  { value: 'general', label: 'General' },
  { value: 'custom', label: 'Custom' },
] as const;
