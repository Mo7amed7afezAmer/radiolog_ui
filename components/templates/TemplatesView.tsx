'use client';
import { useState } from 'react';
import { useTemplates, useDeleteTemplate } from '@/lib/hooks';
import { DbTemplate } from '@/types';
import { BookOpen, Search, Upload, Plus, Edit2, Trash2, Check } from 'lucide-react';
import { TemplateFormModal } from './TemplateFormModal';
import toast from 'react-hot-toast';
import s from '@/styles/templates/Templates.module.css';

export function TemplatesView() {
  const { data: templates, isLoading } = useTemplates();
  const deleteTemplate = useDeleteTemplate();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editTemplate, setEditTemplate] = useState<DbTemplate | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);

  const filtered = templates?.filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase()) ||
    t.modality?.toLowerCase().includes(search.toLowerCase())) || [];

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this template?')) return;
    try { await deleteTemplate.mutateAsync(id); toast.success('Template deleted'); }
    catch { toast.error('Failed to delete template'); }
  };

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div className={s.headerLeft}>
          <BookOpen size={20} strokeWidth={1.5}/>
          <div>
            <h1 className={s.title}>STUDY REPORT TEMPLATES</h1>
            <p className={s.subtitle}>Establish baseline anatomical sections, default normal findings, and structural headers for zero-click dictation mappings.</p>
          </div>
        </div>
        <div className={s.headerActions}>
          <button className={s.btnUpload}><Upload size={14}/> Upload Template (.docx)</button>
          <button className={s.btnCreate} onClick={() => { setEditTemplate(null); setShowForm(true); }}>
            <Plus size={14}/> Create Template Manually
          </button>
        </div>
      </div>

      <div className={s.searchWrap}>
        <Search size={14} className={s.searchIcon}/>
        <input className={s.searchInput}
          placeholder="Search report templates by layout name, type, or specific organ section..."
          value={search} onChange={(e) => setSearch(e.target.value)}/>
      </div>

      {isLoading ? (
        <div className={s.loading}><div className={s.loadingRing}/></div>
      ) : (
        <div className={s.grid}>
          {filtered.map((template) => (
            <TemplateCard key={template.id} template={template}
              isActive={activeId === template.id}
              onActivate={() => setActiveId(template.id)}
              onEdit={() => { setEditTemplate(template); setShowForm(true); }}
              onDelete={() => handleDelete(template.id)}/>
          ))}
        </div>
      )}

      {showForm && (
        <TemplateFormModal template={editTemplate} onClose={() => setShowForm(false)}/>
      )}
    </div>
  );
}

function TemplateCard({ template, isActive, onActivate, onEdit, onDelete }: {
  template: DbTemplate; isActive: boolean;
  onActivate: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const sectionTags = template.sections?.sort((a, b) => a.sortOrder - b.sortOrder).map((s) => s.sectionName) || [];
  const updatedDate = new Date(template.updatedAt).toLocaleDateString('en-CA');

  return (
    <div className={`${s.card} ${isActive ? s.cardActive : ''}`}>
      <div className={s.cardTop}>
        <span className={`${s.typeBadge} ${template.isGlobal ? s.typeBadgeGlobal : s.typeBadgePersonal}`}>
          {template.isGlobal ? 'SYSTEM TEMPLATE' : 'MY TEMPLATE'}
        </span>
        {isActive && <span className={s.activeBadge}><Check size={10}/> Active Protocol</span>}
      </div>
      <h3 className={s.cardTitle}>{template.title}</h3>
      <div className={s.cardMeta}>
        <span>Mod: {updatedDate}</span><span>•</span>
        <span>{sectionTags.length} Sections</span>
        {template.modality && <><span>•</span><span>{template.modality}</span></>}
      </div>
      <div className={s.tags}>
        {sectionTags.slice(0, 6).map((name) => (
          <span key={name} className={s.tag}>{name}</span>
        ))}
        {sectionTags.length > 6 && <span className={`${s.tag} ${s.tagMuted}`}>+{sectionTags.length - 6}</span>}
      </div>
      <div className={s.cardFooter}>
        <button className={s.btnUse} onClick={onActivate}>Use active template →</button>
        <div className={s.cardActions}>
          <button className={s.actionBtn} onClick={onEdit}><Edit2 size={13}/></button>
          {!template.isGlobal && (
            <button className={`${s.actionBtn} ${s.actionBtnDanger}`} onClick={onDelete}><Trash2 size={13}/></button>
          )}
        </div>
      </div>
    </div>
  );
}
