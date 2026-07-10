import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { ActionItem } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Circle, Clock } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export function ActionItemsWidget() {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchItems() {
      // In a real app we'd have a specific /api/action-items endpoint
      // For now we will fetch all meetings and aggregate pending items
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
      setLoading(false);
    }
    fetchItems();
  }, []);

  if (loading) {
    return (
      <Card className="surface-elevated flex-1 h-full">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            Cross-Meeting Action Items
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
          Cross-Meeting Action Items
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground flex flex-col items-center justify-center h-full">
            <CheckCircle2 className="w-8 h-8 mb-2 opacity-20 text-primary" />
            No pending action items! You're all caught up.
          </div>
        ) : (
          <ScrollArea className="h-full px-6 pb-6">
            <div className="space-y-3 pr-4">
              {items.map(item => (
                <div key={item.id} className="group relative flex items-start gap-3 p-3 rounded-lg border border-border/50 hover:border-primary/30 hover:bg-primary/5 transition-all">
                  <div className="mt-0.5 shrink-0">
                    <Circle className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors cursor-pointer" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-snug">{item.task}</p>
                    <div className="flex items-center gap-3 mt-2">
                      {item.owner && (
                        <Badge variant="secondary" className="text-[10px] font-normal px-1.5 py-0">
                          {item.owner}
                        </Badge>
                      )}
                      {item.deadline && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.deadline}
                        </span>
                      )}
                      {item.confidence_score !== null && (
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] font-normal px-1.5 py-0 ml-auto ${
                            item.confidence_score >= 0.90 ? 'text-green-500 border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950' : 
                            item.confidence_score >= 0.70 ? 'text-amber-500 border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950' : 
                            'text-red-500 border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950'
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
