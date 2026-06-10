'use client';
import { AppShell } from '@/components/layout/AppShell';
import { use } from 'react';
import { useReport, useSignReport, useDeleteReport } from '@/lib/hooks';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { Shield, ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import s from '@/styles/pages/ReportDetail.module.css';

export default function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AppShell><ReportDetail id={+id}/></AppShell>;
}

function ReportDetail({ id }: { id: number }) {
  const { data: report, isLoading } = useReport(id);
  const signReport   = useSignReport();
  const deleteReport = useDeleteReport();
  const { user } = useAuthStore();
  const router   = useRouter();

  const handleSign = async () => {
    if (!confirm('Sign and finalize this report?')) return;
    try { await signReport.mutateAsync(id); toast.success('Report signed'); }
    catch { toast.error('Failed to sign report'); }
  };

  const handleDelete = async () => {
    if (!confirm('Permanently delete this report?')) return;
    try { await deleteReport.mutateAsync(id); toast.success('Report deleted'); router.push('/worklist'); }
    catch { toast.error('Failed to delete report'); }
  };

  if (isLoading) return <div className={s.loadingWrap}><div className={s.loadingRing}/></div>;
  if (!report)   return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Report not found.</div>;

  const canSign   = report.status === 'draft' || report.status === 'review';
  const signedDate = report.signedAt
    ? new Date(report.signedAt).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })
    : null;

  return (
    <div className={s.page}>
      <div className={s.toolbar}>
        <Link href="/worklist" className={s.btnBack}><ArrowLeft size={14}/> Back to Worklist</Link>
        <div className={s.toolbarRight}>
          <span className={`${s.statusBadge} badge-${report.status}`}>{report.status}</span>
          {canSign && <button className={s.btnSign} onClick={handleSign}>✦ Sign Report</button>}
          <button className={s.btnDelete} onClick={handleDelete}><Trash2 size={14}/></button>
        </div>
      </div>

      <div className={s.patientHeader}>
        <div className={s.patientName}>{report.patientName || 'Unknown Patient'}</div>
        <div className={s.metaRow}>
          {report.accessionNumber && <span className={s.meta}>ACC: {report.accessionNumber}</span>}
          {report.template        && <span className={s.meta}>{report.template.title}</span>}
          {report.studyUid        && <span className={s.meta}>UID: {report.studyUid}</span>}
        </div>
      </div>

      <div className={s.body}>
        <div className={s.sections}>
          {report.items?.sort((a, b) => a.sortOrder - b.sortOrder).map((item) => {
            const abnWords = ['calcul','mass','nodule','effusion','obstruct','abnormal'];
            const isAbnormal = abnWords.some((w) => item.content?.toLowerCase().includes(w));
            return (
              <div key={item.sectionCode}>
                <div className={`${s.sectionTitle} ${isAbnormal ? s.sectionTitleAbnormal : ''}`}>
                  {item.sectionName.toUpperCase()}
                  {isAbnormal && <span className={s.abnormalFlag}>ABNORMAL</span>}
                </div>
                <div className={s.sectionContent}>{item.content}</div>
              </div>
            );
          })}
        </div>

        <div className={s.signature}>
          <div>
            <div className={s.sigLabel}>Electronically Signed By:</div>
            <div className={s.sigName}>{report.radiologist?.fullName || user?.fullName || 'Dr. —'}, MD</div>
            <div className={s.sigTitle}>Board-Certified Diagnostic Radiologist</div>
            <div className={s.sigMeta}>Classification: HL7-RAD-49</div>
            {signedDate && <div className={s.sigDate}>Signed: {signedDate}</div>}
          </div>
          <div className={s.sigRight}>
            <div className={s.vaultBadge}><Shield size={10}/> VAULT CERTIFIED SECURE</div>
            <div className={s.sigMeta}>NileCloud Security Compliant</div>
            <div className={s.sigMeta}>Cert-ID: RadScribeAI-P000-242</div>
          </div>
        </div>
      </div>
    </div>
  );
}
