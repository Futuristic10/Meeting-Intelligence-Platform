'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUiStore } from '@/stores/ui-store';
import { useMeetingStore } from '@/stores/meeting-store';
import { Plus, Mic, Clock, FileText, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMeetings } from '@/hooks/use-meetings';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

export default function MeetingsPage() {
  const { setUploadDialogOpen } = useUiStore();
  const { meetings, isLoadingList } = useMeetingStore();
  
  useMeetings();
  
  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Meetings</h1>
            <p className="text-muted-foreground mt-1 text-sm">All your meeting recordings and intelligence.</p>
          </div>
          <Button onClick={() => setUploadDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            New Meeting
          </Button>
        </div>

        {meetings.length === 0 && !isLoadingList ? (
          <Card className="surface-elevated">
            <CardContent className="py-16 flex flex-col items-center justify-center text-center">
              <Mic className="w-10 h-10 text-muted-foreground/30 mb-4" />
              <h3 className="font-medium text-muted-foreground">No meetings yet</h3>
              <p className="text-sm text-muted-foreground/60 mt-1 mb-4">Upload your first recording to get started.</p>
              <Button onClick={() => setUploadDialogOpen(true)} variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                Upload Audio
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {meetings.map((meeting) => (
              <Link key={meeting.id} href={`/meetings/${meeting.id}`}>
                <Card className="surface-elevated hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer group">
                  <CardContent className="p-6 flex items-center justify-between">
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-semibold text-lg">{meeting.title}</h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(meeting.created_at).toLocaleDateString()}
                        </span>
                        <Badge variant="outline" className={
                          meeting.status === 'ready' ? 'text-green-500 border-green-200 bg-green-50/50 dark:bg-green-950 dark:border-green-900' :
                          meeting.status === 'error' ? 'text-red-500 border-red-200 bg-red-50/50 dark:bg-red-950 dark:border-red-900' :
                          'text-amber-500 border-amber-200 bg-amber-50/50 dark:bg-amber-950 dark:border-amber-900'
                        }>
                          {meeting.status.charAt(0).toUpperCase() + meeting.status.slice(1)}
                        </Badge>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground opacity-50 group-hover:opacity-100 group-hover:text-primary transition-all" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
