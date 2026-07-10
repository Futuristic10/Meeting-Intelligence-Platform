import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { FileAudio } from 'lucide-react';
import { useMeetingStore } from '@/stores/meeting-store';

export function TranscriptDrawer() {
  const { currentMeeting, currentTranscript } = useMeetingStore();
  const [isOpen, setIsOpen] = useState(false);

  // We need to parse segments from currentTranscript if they exist
  let segments = [];
  if (currentTranscript?.segments) {
    try {
      segments = typeof currentTranscript.segments === 'string' 
        ? JSON.parse(currentTranscript.segments) 
        : currentTranscript.segments;
    } catch (e) {
      console.error("Failed to parse transcript segments");
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
        <FileAudio className="w-4 h-4" />
        View Transcript
      </SheetTrigger>
      <SheetContent side="right" className="w-[400px] sm:w-[540px] flex flex-col p-0 border-l border-border/50">
        <SheetHeader className="p-6 border-b border-border/50">
          <SheetTitle>Transcript</SheetTitle>
        </SheetHeader>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!currentTranscript ? (
            <div className="text-center text-muted-foreground mt-10">
              No transcript available for this meeting.
            </div>
          ) : segments.length > 0 ? (
            segments.map((seg: any, idx: number) => (
              <div key={idx} className="flex gap-4 group">
                <div className="text-xs font-mono text-muted-foreground w-12 pt-1 shrink-0 group-hover:text-primary transition-colors">
                  {formatTime(seg.start)}
                </div>
                <div className="text-sm leading-relaxed text-foreground/90 group-hover:text-foreground transition-colors">
                  {seg.text}
                </div>
              </div>
            ))
          ) : (
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              {currentTranscript.full_text || currentTranscript.text}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
