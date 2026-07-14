'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui-store';
import { useMeetingStore } from '@/stores/meeting-store';
import { useAuthStore } from '@/stores/auth-store';
import { APP_NAME } from '@/lib/constants';
import {
  LayoutDashboard,
  Mic,
  Plus,
  ChevronLeft,
  Sparkles,
  Search,
  ChevronsUpDown,
  LogOut,
  Settings,
  Check,
  ShieldCheck
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Meetings', href: '/meetings', icon: Mic },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, toggleSidebar, setUploadDialogOpen, setCommandOpen } = useUiStore();
  const { meetings } = useMeetingStore();
  const { user, workspaces, activeWorkspaceId, setActiveWorkspace, logout } = useAuthStore();
  
  const recentMeetings = meetings.slice(0, 5);
  
  const activeWorkspace = workspaces?.find(w => w.id === activeWorkspaceId) || workspaces?.[0];

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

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
          {/* Workspace Switcher Header */}
          <div className="flex items-center justify-between px-3 h-14 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "flex items-center gap-2 px-2 py-1.5 h-auto hover:bg-sidebar-accent w-full justify-start")}>
                  <span className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                  </span>
                  <span className="flex flex-col flex-1 items-start text-left overflow-hidden">
                    <span className="text-sm font-semibold truncate leading-none mb-1 block">
                      {activeWorkspace?.name || 'My Workspace'}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate leading-none block">
                      {APP_NAME}
                    </span>
                  </span>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-auto" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[220px]" align="start" sideOffset={8}>
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Workspaces</DropdownMenuLabel>
                </DropdownMenuGroup>
                {workspaces?.map((ws) => (
                  <DropdownMenuItem 
                    key={ws.id}
                    onClick={() => setActiveWorkspace(ws.id)}
                    className="flex items-center justify-between"
                  >
                    <span className="truncate">{ws.name}</span>
                    {activeWorkspaceId === ws.id && <Check className="w-3.5 h-3.5 text-primary" />}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-muted-foreground">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Workspace
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0 ml-1"
              onClick={toggleSidebar}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>

          {/* Search trigger */}
          <div className="px-3 mb-1 mt-1">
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

          <Separator className="mx-3 my-2" />

          <ScrollArea className="flex-1 px-3">
            {/* New Meeting button */}
            <Button
              onClick={() => setUploadDialogOpen(true)}
              className="w-full justify-start gap-2 mb-4 h-9"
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

          {/* User Footer Menu */}
          <div className="p-3 border-t border-border mt-auto">
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start gap-2 h-auto py-1.5 px-2 hover:bg-sidebar-accent")}>
                  <Avatar className="h-7 w-7 rounded-md">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs rounded-md">
                      {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex flex-col flex-1 items-start overflow-hidden">
                    <span className="text-sm font-medium truncate leading-none mb-1 block">
                      {user?.email?.split('@')[0] || 'User'}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate leading-none w-full block">
                      {user?.email || 'user@example.com'}
                    </span>
                  </span>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-auto" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[230px]" align="start" sideOffset={8}>
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.email?.split('@')[0] || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    <Settings className="w-4 h-4 mr-2 text-muted-foreground" />
                    Account Settings
                  </DropdownMenuItem>
                  {user?.is_admin && (
                    <DropdownMenuItem onClick={() => router.push('/admin')}>
                      <ShieldCheck className="w-4 h-4 mr-2 text-primary" />
                      Admin Panel
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-500 focus:text-red-500 focus:bg-red-500/10">
                  <LogOut className="w-4 h-4 mr-2" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
