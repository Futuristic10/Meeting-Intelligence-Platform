import { useEffect } from 'react';
import { useMeetingStore } from '@/stores/meeting-store';
import { api } from '@/lib/api';
import type { MeetingList } from '@/types';

export function useMeetings(autoFetch = true) {
  const { setMeetings, setIsLoadingList, meetings } = useMeetingStore();

  const fetchMeetings = async (showLoadingState = true) => {
    if (showLoadingState) setIsLoadingList(true);
    const { data, error } = await api.get<MeetingList>('/api/meetings');
    if (data && !error) {
      setMeetings(data.meetings, data.total);
    }
    if (showLoadingState) setIsLoadingList(false);
  };

  useEffect(() => {
    if (autoFetch) {
      fetchMeetings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFetch]);

  // Polling mechanism
  useEffect(() => {
    const hasProcessingMeetings = meetings.some(m => 
      ['uploading', 'transcribing', 'analyzing'].includes(m.status)
    );

    if (hasProcessingMeetings) {
      const intervalId = setInterval(() => {
        fetchMeetings(false); // fetch without showing loading state
      }, 5000); // Poll every 5 seconds

      return () => clearInterval(intervalId);
    }
  }, [meetings]);

  return { fetchMeetings };
}
