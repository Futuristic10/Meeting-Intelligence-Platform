'use client';

import { useMeetingStore } from '@/stores/meeting-store';
import { useUiStore } from '@/stores/ui-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, ArrowRight, Upload, FileAudio, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { MEETING_STATUS_LABELS } from '@/lib/constants';
import { useMeetings } from '@/hooks/use-meetings';
import { ActionItemsWidget } from '@/components/dashboard/action-items-widget';
import { api } from '@/lib/api';
import { toast } from 'sonner';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function DashboardPage() {
  const { meetings, totalMeetings } = useMeetingStore();
  const { setUploadDialogOpen } = useUiStore();
  
  const { fetchMeetings } = useMeetings();

  const readyMeetings = meetings.filter((m) => m.status === 'ready').length;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault(); // prevent navigation
    if (!confirm('Are you sure you want to delete this meeting?')) return;
    
    const { error } = await api.delete(`/api/meetings/${id}`);
    if (error) {
      toast.error('Failed to delete meeting');
    } else {
      toast.success('Meeting deleted');
      fetchMeetings();
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto h-full flex flex-col">
      <motion.div initial="hidden" animate="show" variants={container} className="flex-1 flex flex-col">
        
        {/* Greeting */}
        <motion.div variants={item} className="mb-6 shrink-0">
          <h1 className="text-2xl font-bold tracking-tight">{getGreeting()} 👋</h1>
          <p className="text-muted-foreground text-sm mt-1">Here&apos;s what&apos;s happening with your meetings.</p>
        </motion.div>

        {/* Header Stats */}
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 shrink-0">
          <Card className="surface-elevated">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Meetings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalMeetings}</div>
            </CardContent>
          </Card>
          <Card className="surface-elevated">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Processed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{readyMeetings}</div>
            </CardContent>
          </Card>
          <Card className="surface-elevated border-primary/20 bg-primary/5 cursor-pointer hover:bg-primary/10 transition-colors" onClick={() => setUploadDialogOpen(true)}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-primary flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-semibold">Upload New Meeting</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
          
          {/* Recent Meetings */}
          <motion.div variants={item} className="lg:col-span-8 flex flex-col h-full">
            <div className="flex items-center justify-between mb-4 shrink-0">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <FileAudio className="w-5 h-5 text-primary" />
                Recent Meetings
              </h2>
              <Link href="/meetings">
                <Button variant="ghost" size="sm" className="text-xs">
                  View All
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 space-y-3">
              {meetings.length === 0 ? (
                <div className="text-center py-12 text-sm text-muted-foreground border border-dashed rounded-xl border-border/50 bg-muted/10">
                  No meetings found. Upload an audio file to get started.
                </div>
              ) : (
                meetings.slice(0, 5).map((meeting) => (
                  <Link key={meeting.id} href={`/meetings/${meeting.id}`}>
                    <Card className="hover-lift border-border/50 group cursor-pointer">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                            {meeting.title}
                          </h3>
                          <div className="flex items-center gap-3 mt-1.5">
                            <Badge variant={meeting.status === 'ready' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 h-4">
                              {MEETING_STATUS_LABELS[meeting.status]}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(meeting.created_at).toLocaleDateString()}
                            </span>
                            {meeting.duration_seconds && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {Math.round(meeting.duration_seconds / 60)} min
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => handleDelete(e, meeting.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </div>
          </motion.div>

          {/* Action Items Widget */}
          <motion.div variants={item} className="lg:col-span-4 h-full flex flex-col">
            <ActionItemsWidget />
          </motion.div>
          
        </div>
      </motion.div>
    </div>
  );
}
