import { useEffect } from 'react';
import { useMeetingStore } from '@/stores/meeting-store';
import { api } from '@/lib/api';

export function useMeetingDetail(id: string) {
  const { 
    setCurrentMeeting, 
    setCurrentSummary, 
    setCurrentActionItems,
    setCurrentTranscript,
    setIsLoadingDetail,
    currentMeeting
  } = useMeetingStore();

  const fetchDetail = async (showLoadingState = true) => {
    if (showLoadingState) setIsLoadingDetail(true);
    const { data, error } = await api.get<any>(`/api/meetings/${id}`);
    
    if (data && !error) {
      setCurrentMeeting(data.meeting);
      setCurrentSummary(data.summary);
      setCurrentActionItems(data.action_items || []);
      setCurrentTranscript(data.transcript || null);
    }
    
    if (showLoadingState) setIsLoadingDetail(false);
  };

  useEffect(() => {
    if (id && currentMeeting?.id !== id) {
      fetchDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Polling mechanism for the detail view
  useEffect(() => {
    const isProcessing = currentMeeting && ['uploading', 'transcribing', 'analyzing'].includes(currentMeeting.status);
    
    if (isProcessing) {
      const intervalId = setInterval(() => {
        fetchDetail(false);
      }, 3000); // Poll every 3 seconds for faster updates on detail page

      return () => clearInterval(intervalId);
    }
  }, [currentMeeting?.status, id]);

  return { fetchDetail };
}
