'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMeetingStore } from '@/stores/meeting-store';
import { Brain, Sparkles, CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export function MeetingMemoryWidget({ meetingId }: { meetingId: string }) {
  const { currentSummary } = useMeetingStore();
  
  if (!currentSummary?.meeting_memory) return null;
  
  const memory = currentSummary.meeting_memory;
  
  // Only render if we have at least one list with items
  const hasContent = 
    (memory.whats_new && memory.whats_new.length > 0) ||
    (memory.whats_changed && memory.whats_changed.length > 0) ||
    (memory.still_pending && memory.still_pending.length > 0) ||
    (memory.resolved_items && memory.resolved_items.length > 0);

  if (!hasContent && !memory.previous_context) return null;

  return (
    <Card className="surface-elevated border-primary/20 overflow-hidden mb-6 relative">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
      
      <CardHeader className="pb-3 border-b border-border/40 bg-muted/20 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              Meeting Memory
              <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 text-[10px] font-medium uppercase tracking-wider">
                <Sparkles className="w-3 h-3 mr-1" /> AI Context
              </Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Automatically retrieved from previous meetings
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
        {/* Left Column: Context & What's New */}
        <div className="space-y-6">
          {memory.previous_context && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
                <ArrowRight className="w-3 h-3" />
                Previous Context
              </h4>
              <p className="text-sm text-foreground/80 leading-relaxed bg-muted/30 p-3 rounded-lg border border-border/50">
                {memory.previous_context}
              </p>
            </div>
          )}
          
          {memory.whats_new && memory.whats_new.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2 flex items-center gap-2">
                <Sparkles className="w-3 h-3" />
                What's New
              </h4>
              <ul className="space-y-2">
                {memory.whats_new.map((item, i) => (
                  <motion.li 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={i} 
                    className="text-sm flex items-start gap-2"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    <span className="text-foreground/90">{item}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
          )}

          {memory.whats_changed && memory.whats_changed.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-orange-500 mb-2 flex items-center gap-2">
                <ArrowRight className="w-3 h-3" />
                What's Changed
              </h4>
              <ul className="space-y-2">
                {memory.whats_changed.map((item, i) => (
                  <li key={i} className="text-sm flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Column: Pending & Resolved */}
        <div className="space-y-6">
          {memory.still_pending && memory.still_pending.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-destructive mb-2 flex items-center gap-2">
                <Circle className="w-3 h-3" />
                Still Pending
              </h4>
              <ul className="space-y-2">
                {memory.still_pending.map((item, i) => (
                  <li key={i} className="text-sm flex items-start gap-2 bg-destructive/5 p-2 rounded-md border border-destructive/10">
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {memory.resolved_items && memory.resolved_items.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-green-500 mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3" />
                Resolved Items
              </h4>
              <ul className="space-y-2">
                {memory.resolved_items.map((item, i) => (
                  <li key={i} className="text-sm flex items-start gap-2 bg-green-500/5 p-2 rounded-md border border-green-500/10 text-foreground/80 line-through decoration-green-500/30">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
