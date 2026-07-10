'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui-store';
import { useMeetingStore } from '@/stores/meeting-store';
import { APP_NAME } from '@/lib/constants';
import {
  LayoutDashboard,
  Mic,
  GitCompare,
  FileText,
  Plus,
  ChevronLeft,
  Sparkles,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Meetings', href: '/meetings', icon: Mic },
  { name: 'Templates', href: '/templates', icon: FileText },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setUploadDialogOpen, setCommandOpen } = useUiStore();
  const { meetings } = useMeetingStore();
  const recentMeetings = meetings.slice(0, 5);

  return (
    <AnimatePresence mode="wait">
      {sidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 256, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
          className="h-full border-r border-border bg-sidebar flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 h-14 shrink-0">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-semibold text-sm tracking-tight">{APP_NAME}</span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={toggleSidebar}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>

          {/* Search trigger */}
          <div className="px-3 mb-1">
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 h-8 px-2 text-muted-foreground text-xs font-normal"
              onClick={() => setCommandOpen(true)}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search...</span>
              <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                ⌘K
              </kbd>
            </Button>
          </div>

          <Separator className="mx-3" />

          <ScrollArea className="flex-1 px-3 py-2">
            {/* New Meeting button */}
            <Button
              onClick={() => setUploadDialogOpen(true)}
              className="w-full justify-start gap-2 mb-3 h-9"
              size="sm"
            >
              <Plus className="h-4 w-4" />
              New Meeting
            </Button>

            {/* Main navigation */}
            <nav className="space-y-0.5">
              {navigation.map((item) => {
                const isActive = pathname === item.href || 
                  (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Recent meetings */}
            {recentMeetings.length > 0 && (
              <>
                <div className="mt-6 mb-2">
                  <span className="px-2.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                    Recent
                  </span>
                </div>
                <div className="space-y-0.5">
                  {recentMeetings.map((meeting) => (
                    <Link
                      key={meeting.id}
                      href={`/meetings/${meeting.id}`}
                      className={cn(
                        'flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm transition-colors',
                        pathname === `/meetings/${meeting.id}`
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                      )}
                    >
                      <div className={cn(
                        'status-dot shrink-0',
                        meeting.status === 'ready' && 'status-dot-ready',
                        (meeting.status === 'transcribing' || meeting.status === 'analyzing' || meeting.status === 'uploading') && 'status-dot-processing',
                        meeting.status === 'error' && 'status-dot-error',
                      )} />
                      <span className="truncate text-[13px]">{meeting.title}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </ScrollArea>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-border">
            <p className="text-[11px] text-muted-foreground/50">MeetingMind v1.0</p>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
