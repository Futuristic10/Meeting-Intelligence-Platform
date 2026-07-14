import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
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

export function TranscriptDrawer() {
  const { currentMeeting, currentTranscript } = useMeetingStore();
  const searchParams = useSearchParams();
  const search = searchParams.get('search');
  const type = searchParams.get('type');
  
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (type === 'transcript' && search) {
      setIsOpen(true);
    }
  }, [type, search]);

  // We need to parse segments from currentTranscript if they exist
  const segments = useMemo(() => {
    let segs = [];
    if (currentTranscript?.segments) {
      try {
        segs = typeof currentTranscript.segments === 'string' 
          ? JSON.parse(currentTranscript.segments) 
          : currentTranscript.segments;
      } catch (e) {
        console.error("Failed to parse transcript segments");
      }
    }
    return segs;
  }, [currentTranscript?.segments]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Scroll to first match if open
  useEffect(() => {
    if (isOpen && search) {
      setTimeout(() => {
        const mark = document.querySelector('mark');
        if (mark) {
          mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 300);
    }
  }, [isOpen, search, segments]);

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
                  <HighlightText text={seg.text} search={type === 'transcript' ? search : null} />
                </div>
              </div>
            ))
          ) : (
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              <HighlightText text={currentTranscript.full_text || currentTranscript.text} search={type === 'transcript' ? search : null} />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
