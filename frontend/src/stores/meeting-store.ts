import { create } from 'zustand';
import type { Meeting, Summary, ActionItem, Version } from '@/types';

interface MeetingState {
  // List
  meetings: Meeting[];
  totalMeetings: number;
  isLoadingList: boolean;
  
  // Current meeting
  currentMeeting: Meeting | null;
  currentSummary: Summary | null;
  currentEditorContent: string | null;
  currentActionItems: ActionItem[];
  currentVersions: Version[];
  currentTranscript: any | null;
  isLoadingDetail: boolean;
  
  // Upload
  isUploading: boolean;
  uploadProgress: number;
  
  // Actions
  setMeetings: (meetings: Meeting[], total: number) => void;
  setCurrentMeeting: (meeting: Meeting | null) => void;
  setCurrentSummary: (summary: Summary | null) => void;
  setCurrentEditorContent: (content: string | null) => void;
  setCurrentActionItems: (items: ActionItem[]) => void;
  setCurrentTranscript: (transcript: any | null) => void;
  setCurrentVersions: (versions: Version[]) => void;
  setIsLoadingList: (loading: boolean) => void;
  setIsLoadingDetail: (loading: boolean) => void;
  setIsUploading: (uploading: boolean) => void;
  setUploadProgress: (progress: number) => void;
  updateMeetingStatus: (id: string, status: Meeting['status']) => void;
  reset: () => void;
}

const initialState = {
  meetings: [],
  totalMeetings: 0,
  isLoadingList: false,
  currentMeeting: null,
  currentSummary: null,
  currentEditorContent: null,
  currentActionItems: [],
  currentTranscript: null,
  currentVersions: [],
  isLoadingDetail: false,
  isUploading: false,
  uploadProgress: 0,
};

export const useMeetingStore = create<MeetingState>((set) => ({
  ...initialState,
  setMeetings: (meetings, total) => set({ meetings, totalMeetings: total }),
  setCurrentMeeting: (meeting) => set({ currentMeeting: meeting }),
  setCurrentSummary: (summary) => set({ currentSummary: summary }),
  setCurrentEditorContent: (content) => set({ currentEditorContent: content }),
  setCurrentActionItems: (items) => set({ currentActionItems: items }),
  setCurrentTranscript: (transcript) => set({ currentTranscript: transcript }),
  setCurrentVersions: (versions) => set({ currentVersions: versions }),
  setIsLoadingList: (loading) => set({ isLoadingList: loading }),
  setIsLoadingDetail: (loading) => set({ isLoadingDetail: loading }),
  setIsUploading: (uploading) => set({ isUploading: uploading }),
  setUploadProgress: (progress) => set({ uploadProgress: progress }),
  updateMeetingStatus: (id, status) => set((state) => ({
    meetings: state.meetings.map((m) => m.id === id ? { ...m, status } : m),
    currentMeeting: state.currentMeeting?.id === id ? { ...state.currentMeeting, status } : state.currentMeeting,
  })),
  reset: () => set(initialState),
}));
