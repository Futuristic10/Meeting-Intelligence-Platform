import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { ActionItem } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Circle, Clock, CheckCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

function HighlightText({ text, search }: { text: string; search?: string | null }) {
  if (!search) return <>{text}</>;
  
  const parts = text.split(new RegExp(`(${search})`, 'gi'));
  return (
    <>
      {parts.map((part, i) => 
        part.toLowerCase() === search.toLowerCase() ? (
          <mark key={i} className="bg-yellow-200 dark:bg-yellow-900/50 text-inherit rounded-sm px-0.5">{part}</mark>
        ) : (
          part
        )
      )}
    </>
  );
}

export function ActionItemsWidget({ meetingId }: { meetingId?: string }) {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  const searchParams = useSearchParams();
  const search = searchParams.get('search');
  const type = searchParams.get('type');

  useEffect(() => {
    async function fetchItems() {
      setLoading(true);
      if (meetingId) {
        // Fetch action items specific to this meeting
        const detail = await api.get<any>(`/api/meetings/${meetingId}`);
        if (detail.data && detail.data.action_items) {
          // Show both pending and completed for a specific meeting
          const sorted = [...detail.data.action_items].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
          setItems(sorted);
        }
      } else {
        // Fetch all meetings and aggregate pending items for dashboard
        const { data } = await api.get<any>('/api/meetings');
        if (data && data.meetings) {
          let allItems: ActionItem[] = [];
          for (const m of data.meetings) {
            const detail = await api.get<any>(`/api/meetings/${m.id}`);
            if (detail.data && detail.data.action_items) {
              allItems = [...allItems, ...detail.data.action_items];
            }
          }
          // Sort by created desc, filter out completed
          const pending = allItems
            .filter(i => i.status !== 'completed')
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            
          setItems(pending.slice(0, 5)); // Show top 5
        }
      }
      setLoading(false);
    }
    fetchItems();
  }, [meetingId]);

  // Scroll to first match if search is present
  useEffect(() => {
    if (!loading && type === 'action_item' && search) {
      setTimeout(() => {
        const mark = document.querySelector('mark');
        if (mark) {
          mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 300);
    }
  }, [loading, type, search, items]);

  const handleToggleItem = async (itemId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    
    // Optimistic UI update
    setItems(items.map(item => {
      if (item.id === itemId) {
        return { ...item, status: newStatus as 'pending' | 'completed' };
      }
      return item;
    }));
    
    // If we're on the dashboard (no meetingId), we should visually remove it shortly after checking it
    if (!meetingId && newStatus === 'completed') {
      setTimeout(() => {
        setItems(prev => prev.filter(item => item.id !== itemId || item.status !== 'completed'));
      }, 500); // 500ms delay to let the user see the checkmark animation
    }
    
    const { error } = await api.patch(`/api/action-items/${itemId}`, { status: newStatus });
    if (error) {
      toast.error('Failed to update action item');
      // Revert on error
      setItems(items);
    } else {
      toast.success(newStatus === 'completed' ? 'Action item completed!' : 'Action item reopened');
    }
  };

  if (loading) {
    return (
      <Card className="surface-elevated flex-1 h-full">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            {meetingId ? 'Action Items' : 'Cross-Meeting Action Items'}
          </CardTitle>
        </CardHeader>
        <CardContent className="animate-pulse space-y-4">
          <div className="h-10 bg-muted/50 rounded-lg"></div>
          <div className="h-10 bg-muted/50 rounded-lg"></div>
          <div className="h-10 bg-muted/50 rounded-lg"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="surface-elevated flex-1 h-full flex flex-col">
      <CardHeader className="pb-3 shrink-0">
        <CardTitle className="text-base flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary" />
          {meetingId ? 'Action Items' : 'Cross-Meeting Action Items'}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground flex flex-col items-center justify-center h-full min-h-[150px]">
            <CheckCircle2 className="w-8 h-8 mb-2 opacity-20 text-primary" />
            {meetingId ? 'No action items for this meeting.' : 'No pending action items! You\'re all caught up.'}
          </div>
        ) : (
          <ScrollArea className="h-full px-6 pb-6">
            <div className="space-y-3 pr-4">
              {items.map(item => (
                <div 
                  key={item.id} 
                  className={`group relative flex items-start gap-3 p-3 rounded-lg border transition-all ${
                    item.status === 'completed' 
                      ? 'border-border/30 bg-muted/10 opacity-70' 
                      : 'border-border/50 hover:border-primary/30 hover:bg-primary/5'
                  }`}
                >
                  <div className="mt-0.5 shrink-0 cursor-pointer" onClick={() => handleToggleItem(item.id, item.status)}>
                    {item.status === 'completed' ? (
                      <CheckCircle className="w-4 h-4 text-green-500 transition-colors" />
                    ) : (
                      <Circle className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
                    )}
                  </div>
                  <div className={`flex-1 min-w-0 ${item.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                    <p className="text-sm font-medium leading-snug">
                      <HighlightText text={item.task} search={type === 'action_item' ? search : null} />
                    </p>
                    <div className="flex items-center flex-wrap gap-3 mt-2 no-underline">
                      {item.owner && (
                        <Badge variant="secondary" className="text-[10px] font-normal px-1.5 py-0 no-underline shrink-0">
                          {item.owner}
                        </Badge>
                      )}
                      {item.deadline && (
                        <span className="text-[10px] flex items-center gap-1 no-underline shrink-0">
                          <Clock className="w-3 h-3" />
                          {item.deadline}
                        </span>
                      )}
                      {item.review_status ? (
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] font-normal px-1.5 py-0 ml-auto capitalize no-underline shrink-0 ${
                            item.review_status === 'verified' ? 'text-green-600 border-green-200 bg-green-50/50 dark:text-green-400 dark:border-green-500/30 dark:bg-green-500/10' : 
                            item.review_status === 'needs_review' ? 'text-amber-600 border-amber-200 bg-amber-50/50 dark:text-amber-400 dark:border-amber-500/30 dark:bg-amber-500/10' : 
                            'text-red-600 border-red-200 bg-red-50/50 dark:text-red-400 dark:border-red-500/30 dark:bg-red-500/10'
                          }`}
                        >
                          {item.review_status.replace('_', ' ')}
                        </Badge>
                      ) : item.confidence_score !== null && (
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] font-normal px-1.5 py-0 ml-auto no-underline shrink-0 ${
                            item.confidence_score >= 0.90 ? 'text-green-600 border-green-200 bg-green-50/50 dark:text-green-400 dark:border-green-500/30 dark:bg-green-500/10' : 
                            item.confidence_score >= 0.70 ? 'text-amber-600 border-amber-200 bg-amber-50/50 dark:text-amber-400 dark:border-amber-500/30 dark:bg-amber-500/10' : 
                            'text-red-600 border-red-200 bg-red-50/50 dark:text-red-400 dark:border-red-500/30 dark:bg-red-500/10'
                          }`}
                        >
                          {Math.round(item.confidence_score * 100)}% Confident
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
