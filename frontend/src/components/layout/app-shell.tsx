'use client';

import { Sidebar } from './sidebar';
import { Header } from './header';
import { CommandMenu } from '@/components/layout/command-menu';
import { UploadDialog } from '@/components/upload/upload-dialog';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <CommandMenu />
      <UploadDialog />
    </div>
  );
}
