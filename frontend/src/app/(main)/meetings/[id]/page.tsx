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
import { VersionHistorySheet } from '@/components/shared/version-history-sheet';
import { AlertCircle, Loader2, Sparkles } from 'lucide-react';

import { TranscriptDrawer } from '@/components/meeting/transcript-drawer';
import { ClarificationWidget } from '@/components/meeting/clarification-widget';
import { MeetingMemoryWidget } from '@/components/meeting/meeting-memory-widget';
import { InsightsWidget } from '@/components/meeting/insights-widget';
import { ExportDropdown } from '@/components/meeting/export-dropdown';
import { ActionItemsWidget } from '@/components/dashboard/action-items-widget';

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  
  // Triggers the fetch on mount and populates store
  useMeetingDetail(id);
  
  const { currentMeeting, isLoadingDetail } = useMeetingStore();
  
  if (isLoadingDetail) {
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
  
  if (!currentMeeting || currentMeeting.id !== id) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Meeting Not Found</h2>
          <p className="text-muted-foreground">The meeting you're looking for doesn't exist or failed to load.</p>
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
              <VersionHistorySheet meetingId={currentMeeting.id} />
              <ExportDropdown meetingId={currentMeeting.id} />
              <TranscriptDrawer />
            </div>
          )}
        </div>

        {isProcessing ? (
          <Card className="surface-elevated flex-1 flex items-center justify-center min-h-[400px] border-primary/20 overflow-hidden relative">
            {/* Background animated gradients */}
            <div className="absolute inset-0 bg-primary/5">
              <motion.div 
                className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_50%_50%,_var(--tw-gradient-stops))] from-primary/40 via-transparent to-transparent"
                animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.5, 0.3] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>

            <CardContent className="flex flex-col items-center justify-center text-center relative z-10 p-10">
              <div className="relative mb-8">
                {/* Outer pulsing rings */}
                <motion.div 
                  className="absolute inset-0 rounded-full border-2 border-primary/30"
                  animate={{ scale: [1, 2], opacity: [0.8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                />
                <motion.div 
                  className="absolute inset-0 rounded-full border-2 border-primary/20"
                  animate={{ scale: [1, 2.5], opacity: [0.6, 0] }}
                  transition={{ duration: 2, delay: 0.4, repeat: Infinity, ease: "easeOut" }}
                />
                <motion.div 
                  className="absolute inset-0 rounded-full border-2 border-primary/10"
                  animate={{ scale: [1, 3], opacity: [0.4, 0] }}
                  transition={{ duration: 2, delay: 0.8, repeat: Infinity, ease: "easeOut" }}
                />
                
                {/* Center icon */}
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center relative z-10 backdrop-blur-sm border border-primary/20 shadow-[0_0_15px_rgba(var(--primary),0.3)]">
                  <Sparkles className="w-8 h-8 text-primary animate-pulse" />
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h3 className="font-semibold text-xl tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
                  AI Context Engine is working...
                </h3>
                <p className="text-muted-foreground text-sm mt-3 max-w-md leading-relaxed">
                  We are transcribing the audio, analyzing past meetings for context, tracking decisions, and structuring the intelligence.
                </p>
                <div className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing takes 1-3 minutes</span>
                </div>
              </motion.div>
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
          <div className="flex flex-col gap-6 flex-1 min-h-0 h-full overflow-hidden">
            <InsightsWidget meetingId={currentMeeting.id} />
            <MeetingMemoryWidget meetingId={currentMeeting.id} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[300px]">
              <ActionItemsWidget meetingId={currentMeeting.id} />
              <ClarificationWidget meetingId={currentMeeting.id} />
            </div>
            
            <Card className="surface-elevated flex-1 flex flex-col overflow-hidden">
              <CardContent className="py-6 flex-1 flex flex-col overflow-hidden">
                <SummaryEditor meetingId={currentMeeting.id} />
              </CardContent>
            </Card>
          </div>
        )}
      </motion.div>
    </div>
  );
}
