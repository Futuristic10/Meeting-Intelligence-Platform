'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useMeetingStore } from '@/stores/meeting-store';
import type { Version } from '@/types';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  GitBranch, 
  RotateCcw, 
  User, 
  Sparkles,
  History
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface VersionTimelineProps {
  meetingId: string;
  entityType: 'summary' | 'action_items' | 'mom';
  hideHeader?: boolean;
}

export function VersionTimeline({ meetingId, entityType, hideHeader }: VersionTimelineProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRestoring, setIsRestoring] = useState<string | null>(null);
  const { currentSummary, setCurrentSummary } = useMeetingStore();

  useEffect(() => {
    if (!meetingId) return;
    let mounted = true;
    
    const loadData = async () => {
      try {
        const { data } = await api.get<{ versions: Version[] }>(`/api/versions/meeting/${meetingId}/${entityType}`);
        if (mounted && data) {
          setVersions(data.versions);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    
    loadData();
    
    return () => { mounted = false; };
  }, [meetingId, entityType, currentSummary]);

  const handleRestore = async (versionId: string) => {
    setIsRestoring(versionId);
    const { data, error } = await api.post<{ status: string; restored_version: number }>(`/api/versions/${versionId}/restore`);
    
    if (error || !data) {
      toast.error('Failed to restore version');
    } else {
      toast.success(`Restored to Version ${data.restored_version}`);
      // Now we need to refresh the summary in the store
      const summaryRes = await api.get<any>(`/api/meetings/${meetingId}`);
      if (summaryRes.data) {
        setCurrentSummary(summaryRes.data.summary);
      }
      
      // Refresh versions manually
      const versionsRes = await api.get<{ versions: Version[] }>(`/api/versions/meeting/${meetingId}/${entityType}`);
      if (versionsRes.data) {
        setVersions(versionsRes.data.versions);
      }
    }
    setIsRestoring(null);
  };

  if (isLoading) {
    return <div className="p-4 text-sm text-muted-foreground animate-pulse">Loading version history...</div>;
  }

  if (versions.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        <History className="w-8 h-8 mx-auto mb-2 opacity-20" />
        No version history available yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {!hideHeader && (
        <div className="p-4 border-b border-border flex items-center gap-2 shrink-0">
          <GitBranch className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm">Version History</h3>
        </div>
      )}
      
      <ScrollArea className="flex-1 p-4">
        <div className="relative border-l border-border ml-3 space-y-6">
          {versions.map((version, index) => {
            const isLatest = index === 0;
            const isUser = version.change_type === 'user_edited';
            const isAI = version.change_type === 'ai_generated' || version.change_type === 'ai_improved';
            
            return (
              <div key={version.id} className="relative pl-6 group">
                <div className={cn(
                  "absolute -left-1.5 top-1.5 w-3 h-3 rounded-full border-2 bg-background",
                  isLatest ? "border-primary" : "border-muted-foreground",
                  isUser ? "bg-accent/20" : isAI ? "bg-primary/20" : "bg-muted"
                )} />
                
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      {isUser && <User className="w-3 h-3 text-muted-foreground" />}
                      {isAI && <Sparkles className="w-3 h-3 text-primary" />}
                      {version.change_type === 'restored' && <RotateCcw className="w-3 h-3 text-warning" />}
                      Version {version.version_number}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(version.created_at).toLocaleString(undefined, {
                        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                      })}
                    </span>
                  </div>
                  
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {version.description || (isUser ? 'Manual edits saved' : 'AI generated')}
                  </p>
                  
                  {!isLatest && (
                    <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        className="h-6 text-[10px] px-2 gap-1 w-full justify-center"
                        onClick={() => handleRestore(version.id)}
                        disabled={isRestoring === version.id}
                      >
                        <RotateCcw className="w-3 h-3" />
                        {isRestoring === version.id ? 'Restoring...' : 'Restore this version'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
