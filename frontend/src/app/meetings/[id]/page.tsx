'use client';

import { use } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { useMeetingDetail } from '@/hooks/use-meeting-detail';
import { useMeetingStore } from '@/stores/meeting-store';
import { MEETING_STATUS_LABELS } from '@/lib/constants';
import { SummaryEditor } from '@/components/meeting/summary-editor';
import { VersionTimeline } from '@/components/shared/version-timeline';
import { AlertCircle } from 'lucide-react';

import { TranscriptDrawer } from '@/components/meeting/transcript-drawer';
import { ClarificationWidget } from '@/components/meeting/clarification-widget';
import { ExportDropdown } from '@/components/meeting/export-dropdown';

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  
  // Triggers the fetch on mount and populates store
  useMeetingDetail(id);
  
  const { currentMeeting, isLoadingDetail } = useMeetingStore();
  
  if (isLoadingDetail || !currentMeeting || currentMeeting.id !== id) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-10 w-[300px]" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[600px] rounded-xl" />
          <Skeleton className="h-[600px] rounded-xl" />
        </div>
      </div>
    );
  }
  
  const isProcessing = ['uploading', 'transcribing', 'analyzing'].includes(currentMeeting.status);
  
  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto h-full flex flex-col">
      <motion.div 
        initial={{ opacity: 0, y: 8 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ duration: 0.3 }}
        className="flex-1 flex flex-col"
      >
        <div className="mb-6 flex items-start justify-between shrink-0">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{currentMeeting.title}</h1>
            <div className="flex items-center gap-3 mt-2">
              <p className="text-muted-foreground text-sm">
                {new Date(currentMeeting.created_at).toLocaleDateString()}
              </p>
              <Badge variant="secondary" className="text-[10px]">
                {MEETING_STATUS_LABELS[currentMeeting.status]}
              </Badge>
            </div>
          </div>
          {!isProcessing && currentMeeting.status !== 'error' && (
            <div className="flex items-center gap-2">
              <ExportDropdown meetingId={currentMeeting.id} />
              <TranscriptDrawer />
            </div>
          )}
        </div>

        {isProcessing ? (
          <Card className="surface-elevated flex-1 flex items-center justify-center min-h-[400px]">
            <CardContent className="flex flex-col items-center justify-center text-center">
              <div className="status-dot status-dot-processing w-4 h-4 mb-4" />
              <h3 className="font-medium text-lg">Processing Meeting...</h3>
              <p className="text-muted-foreground text-sm mt-2 max-w-md">
                We are currently transcribing and analyzing your meeting. This usually takes a few minutes depending on the audio length.
              </p>
            </CardContent>
          </Card>
        ) : currentMeeting.status === 'error' ? (
          <Card className="border-destructive/30 bg-destructive/5 flex-1 flex items-center justify-center min-h-[400px]">
            <CardContent className="flex flex-col items-center justify-center text-center text-destructive">
              <AlertCircle className="w-10 h-10 mb-4 opacity-80" />
              <h3 className="font-medium text-lg">Processing Failed</h3>
              <p className="text-sm mt-2 max-w-md opacity-80">
                An error occurred while analyzing this meeting. Please try uploading the file again.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
            {/* Main Content Area */}
            <div className="lg:col-span-9 flex flex-col gap-6 h-full overflow-hidden">
              <ClarificationWidget meetingId={currentMeeting.id} />
              
              <Card className="surface-elevated flex-1 flex flex-col overflow-hidden">
                <CardContent className="py-6 flex-1 flex flex-col overflow-hidden">
                  <SummaryEditor meetingId={currentMeeting.id} />
                </CardContent>
              </Card>
            </div>

            {/* Version History Panel */}
            <Card className="surface-elevated h-full flex flex-col overflow-hidden lg:col-span-3">
              <VersionTimeline meetingId={currentMeeting.id} entityType="summary" />
            </Card>
          </div>
        )}
      </motion.div>
    </div>
  );
}
