import { AppShell } from '@/components/layout/app-shell';
import { AuthWrapper } from '@/components/auth/auth-wrapper';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthWrapper>
      <AppShell>
        {children}
      </AppShell>
    </AuthWrapper>
  );
}
