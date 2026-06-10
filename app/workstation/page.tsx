'use client';
import { AppShell } from '@/components/layout/AppShell';
import { ScribePanel } from '@/components/workstation/ScribePanel';
import { ReportPanel } from '@/components/workstation/ReportPanel';

export default function WorkstationPage() {
  return (
    <AppShell>
      <div style={{ display: 'flex', height: 'calc(100vh - var(--navbar-height))', overflow: 'hidden' }}>
        <ScribePanel />
        <ReportPanel />
      </div>
    </AppShell>
  );
}
