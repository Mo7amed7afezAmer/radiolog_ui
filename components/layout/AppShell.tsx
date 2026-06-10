'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { initTheme } from '@/store/theme.store';
import { Sidebar } from './Sidebar';
import { TopNavbar } from './TopNavbar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { init } = useAuthStore();
  const router   = useRouter();

  useEffect(() => {
    init();
    initTheme();
    if (!localStorage.getItem('token')) router.replace('/login');
  }, []);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
      <Sidebar />
      <div style={{ marginLeft: 56, flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <TopNavbar />
        <main style={{
          marginTop: 'var(--navbar-height)',
          flex: 1,
          background: 'var(--bg-base)',
          overflow: 'auto',
          transition: 'background 0.25s',
        }}>
          {children}
        </main>
      </div>
    </div>
  );
}
