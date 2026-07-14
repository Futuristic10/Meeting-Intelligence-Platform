'use client';

import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { GitBranch } from 'lucide-react';
import { VersionTimeline } from './version-timeline';

interface VersionHistorySheetProps {
  meetingId: string;
}

export function VersionHistorySheet({ meetingId }: VersionHistorySheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="outline" size="sm" className="gap-2 bg-background/50 backdrop-blur-sm border-primary/20 hover:bg-primary/10 transition-all duration-300">
            <GitBranch className="w-4 h-4 text-primary" />
            <span className="hidden sm:inline">Version History</span>
          </Button>
        }
      />
      <SheetContent side="right" className="w-[400px] sm:w-[540px] p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-border shrink-0">
          <SheetTitle className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-primary" />
            Version History
          </SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-hidden relative">
          <VersionTimeline meetingId={meetingId} entityType="summary" hideHeader />
        </div>
      </SheetContent>
    </Sheet>
  );
}
