'use client';
import { useState } from 'react';
import { useReports } from '@/lib/hooks';
import { DbReport } from '@/types';
import { Archive, Clock, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import s from '@/styles/worklist/WorklistView.module.css';

type StatusFilter = 'all' | 'draft' | 'review' | 'signed' | 'final';

export function WorklistView() {
  const { data: allReports, isLoading } = useReports();
  const [filter, setFilter] = useState<StatusFilter>('all');

  const filtered = allReports?.filter((r) =>
    filter === 'all' || r.status === filter) || [];

  const filters: StatusFilter[] = ['all', 'draft', 'review', 'signed', 'final'];

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div className={s.headerLeft}>
          <Archive size={20} strokeWidth={1.5}/>
          <div>
            <h1 className={s.title}>PACS ARCHIVED DIAGNOSTIC WORKLIST</h1>
            <p className={s.subtitle}>Review finalized signatures, pending transmittals, and clinical documents</p>
          </div>
        </div>
        <div className={s.filters}>
          {filters.map((f) => (
            <button key={f}
              className={`${s.filterBtn} ${filter === f ? s.filterBtnActive : ''}`}
              onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f !== 'all' && (
                <span className={s.filterCount}>
                  {allReports?.filter((r) => r.status === f).length || 0}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className={s.loading}><div className={s.loadingRing}/><span>Loading worklist...</span></div>
      ) : filtered.length === 0 ? (
        <div className={s.empty}>
          <AlertCircle size={32} strokeWidth={1}/>
          <p>No reports found</p>
          <Link href="/workstation" className={s.btnNew}>+ New Report</Link>
        </div>
      ) : (
        <div className={s.grid}>
          {filtered.map((report) => <ReportCard key={report.id} report={report}/>)}
        </div>
      )}
    </div>
  );
}

function ReportCard({ report }: { report: DbReport }) {
  const dateStr = report.signedAt
    ? new Date(report.signedAt).toLocaleDateString('en-CA')
    : new Date(report.createdAt).toLocaleDateString('en-CA');

  const abnormalWords = ['calcul','mass','nodule','effusion','obstruct','abnormal'];

  return (
    <Link href={`/reports/${report.id}`} className={s.card}>
      <div className={s.cardTop}>
        <span className={s.cardId}>ID: REP-{String(report.id).padStart(8,'0')}</span>
        <span className={s.cardDate}><Clock size={11}/>{report.status === 'signed' ? 'Signed' : 'Created'}: {dateStr}</span>
      </div>
      <div className={s.cardPatient}>{report.patientName || '—'}</div>
      {report.accessionNumber && <div className={s.cardMeta}>ACC: {report.accessionNumber}</div>}
      <div className={s.divider}/>
      <div className={s.sections}>
        {report.items?.slice(0, 5).map((item) => {
          const abnormal = abnormalWords.some((w) => item.content?.toLowerCase().includes(w));
          return (
            <div key={item.sectionCode} className={`${s.sectionRow} ${abnormal ? s.sectionAbnormal : ''}`}>
              <span className={s.sectionName}>[{item.sectionName}]:</span>
              <span className={s.sectionContent}>{item.content?.slice(0,80)}{(item.content?.length||0) > 80 ? '...' : ''}</span>
            </div>
          );
        })}
      </div>
      <div className={s.cardFooter}>
        <span className={`${s.statusBadge} badge-${report.status}`}>{report.status}</span>
        {report.template && <span className={s.protocol}>{report.template.title}</span>}
      </div>
    </Link>
  );
}
