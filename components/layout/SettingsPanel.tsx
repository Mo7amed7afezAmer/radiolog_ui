'use client';
import { X, Sun, Moon, Monitor } from 'lucide-react';
import { useThemeStore } from '@/store/theme.store';
import { useWorkstationStore } from '@/store/workstation.store';
import s from '@/styles/layout/Settings.module.css';

interface Props { onClose: () => void; }

export function SettingsPanel({ onClose }: Props) {
  const { theme, setTheme } = useThemeStore();
  const {
    restructuringMode, setRestructuringMode,
    reportInsertionMode, setReportInsertionMode,
  } = useWorkstationStore();

  return (
    <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={s.panel}>
        {/* Header */}
        <div className={s.header}>
          <div className={s.headerLeft}>
            <div className={s.headerIcon}>⚙</div>
            <div>
              <h2 className={s.title}>Settings</h2>
              <p className={s.subtitle}>Customize your workstation preferences</p>
            </div>
          </div>
          <button className={s.closeBtn} onClick={onClose}><X size={16}/></button>
        </div>

        <div className={s.body}>
          {/* ── Appearance ── */}
          <section className={s.section}>
            <h3 className={s.sectionTitle}>
              <Sun size={14}/> Appearance
            </h3>
            <div className={s.sectionBody}>
              <p className={s.fieldLabel}>Interface Theme</p>
              <div className={s.themeGrid}>
                {([
                  { key: 'light', icon: <Sun size={18}/>, label: 'Light', desc: 'Clean clinical white' },
                  { key: 'dark',  icon: <Moon size={18}/>, label: 'Dark',  desc: 'Low-light workstation' },
                ] as const).map(({ key, icon, label, desc }) => (
                  <button
                    key={key}
                    className={`${s.themeCard} ${theme === key ? s.themeCardActive : ''}`}
                    onClick={() => setTheme(key)}
                  >
                    <div className={`${s.themePreview} ${s['preview_' + key]}`}>
                      <div className={s.previewSidebar}/>
                      <div className={s.previewContent}>
                        <div className={s.previewLine}/>
                        <div className={s.previewLineShort}/>
                        <div className={s.previewLineShort}/>
                      </div>
                    </div>
                    <div className={s.themeCardBody}>
                      <span className={s.themeIcon}>{icon}</span>
                      <div>
                        <p className={s.themeLabel}>{label}</p>
                        <p className={s.themeDesc}>{desc}</p>
                      </div>
                      {theme === key && <span className={s.themeCheck}>✓</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ── AI Scribe ── */}
          <section className={s.section}>
            <h3 className={s.sectionTitle}>✦ AI Scribe Mode</h3>
            <div className={s.sectionBody}>
              <p className={s.fieldLabel}>Restructuring Style</p>
              <div className={s.optionGrid}>
                {([
                  { key: 'order',       label: 'Order',        desc: 'Preserve dictation order' },
                  { key: 'concise',     label: 'Concise',      desc: 'Short clinical phrases' },
                  { key: 'academic',    label: 'Academic',     desc: 'Comprehensive radiology prose' },
                  { key: 'personalized',label: 'Personalized', desc: 'Match your historical style' },
                ] as const).map(({ key, label, desc }) => (
                  <button key={key}
                    className={`${s.optionBtn} ${restructuringMode === key ? s.optionBtnActive : ''}`}
                    onClick={() => setRestructuringMode(key)}>
                    <span className={s.optionLabel}>{label}</span>
                    <span className={s.optionDesc}>{desc}</span>
                  </button>
                ))}
              </div>

              <p className={s.fieldLabel} style={{ marginTop: 16 }}>Report Insertion Mode</p>
              <div className={s.toggleRow}>
                {(['automatic', 'manual'] as const).map((m) => (
                  <button key={m}
                    className={`${s.toggleBtn} ${reportInsertionMode === m ? s.toggleBtnActive : ''}`}
                    onClick={() => setReportInsertionMode(m)}>
                    {m === 'automatic' ? '⚡ Automatic' : '✋ Manual Review'}
                  </button>
                ))}
              </div>
              <p className={s.hint}>
                {reportInsertionMode === 'automatic'
                  ? 'AI findings are inserted into the report automatically after 1.2s pause.'
                  : 'AI findings are staged for your review before inserting into the report.'}
              </p>
            </div>
          </section>

          {/* ── Style Profile ── */}
          <section className={s.section}>
            <h3 className={s.sectionTitle}>📁 Personalized Style Profile</h3>
            <div className={s.sectionBody}>
              <p className={s.hint}>Upload your previous radiology reports (.docx or .txt) to train the AI on your personal writing style.</p>
              <div className={s.profileStatus}>
                {typeof window !== 'undefined' && localStorage.getItem('apex_style_profile_text')
                  ? <span className={s.profileOk}>✓ Style profile loaded</span>
                  : <span className={s.profileMissing}>No profile yet</span>
                }
              </div>
            </div>
          </section>
        </div>

        <div className={s.footer}>
          <button className={s.btnClose} onClick={onClose}>Close Settings</button>
        </div>
      </div>
    </div>
  );
}
