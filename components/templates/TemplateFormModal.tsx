'use client';
import { useState } from 'react';
import { DbTemplate } from '@/types';
import { useCreateTemplate, useUpdateTemplate } from '@/lib/hooks';
import { X, Plus, Trash2, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import s from '@/styles/templates/Templates.module.css';

interface SectionDraft {
  sectionCode: string; sectionName: string;
  defaultContent: string; sortOrder: number; isRequired: boolean;
}

interface Props { template: DbTemplate | null; onClose: () => void; }

export function TemplateFormModal({ template, onClose }: Props) {
  const isEdit = !!template;
  const createTemplate = useCreateTemplate();
  const updateTemplate  = useUpdateTemplate(template?.id || 0);

  const [title,       setTitle]       = useState(template?.title       || '');
  const [modality,    setModality]    = useState(template?.modality    || '');
  const [bodyPart,    setBodyPart]    = useState(template?.bodyPart    || '');
  const [description, setDescription] = useState(template?.description || '');
  const [isGlobal,    setIsGlobal]    = useState(template?.isGlobal    || false);
  const [sections,    setSections]    = useState<SectionDraft[]>(
    template?.sections?.map((sec) => ({
      sectionCode: sec.sectionCode, sectionName: sec.sectionName,
      defaultContent: sec.defaultContent || '', sortOrder: sec.sortOrder, isRequired: sec.isRequired,
    })) || [{ sectionCode: 'TECHNIQUE', sectionName: 'Technique', defaultContent: '', sortOrder: 1, isRequired: true }],
  );
  const [isSaving, setIsSaving] = useState(false);

  const addSection = () =>
    setSections((prev) => [...prev, { sectionCode: `SECTION_${prev.length+1}`, sectionName: '', defaultContent: '', sortOrder: prev.length+1, isRequired: false }]);

  const removeSection = (idx: number) => setSections((prev) => prev.filter((_, i) => i !== idx));

  const updateSection = (idx: number, field: keyof SectionDraft, value: string | boolean) =>
    setSections((prev) => prev.map((sec, i) => {
      if (i !== idx) return sec;
      const updated = { ...sec, [field]: value };
      if (field === 'sectionName') updated.sectionCode = (value as string).toUpperCase().replace(/\s+/g, '_');
      return updated;
    }));

  const handleSave = async () => {
    if (!title.trim()) return toast.error('Template title is required');
    setIsSaving(true);
    try {
      if (isEdit) { await updateTemplate.mutateAsync({ title, modality, bodyPart, description, isGlobal, sections } as any); toast.success('Template updated'); }
      else        { await createTemplate.mutateAsync({ title, modality, bodyPart, description, isGlobal, sections } as any); toast.success('Template created'); }
      onClose();
    } catch { toast.error('Failed to save template'); }
    finally { setIsSaving(false); }
  };

  return (
    <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={s.modal}>
        <div className={s.modalHeader}>
          <h2 className={s.modalTitle}>{isEdit ? 'Edit Template' : 'Create New Template'}</h2>
          <button className={s.modalClose} onClick={onClose}><X size={16}/></button>
        </div>

        <div className={s.modalBody}>
          <div className={s.formRow}>
            <div className={`${s.formField} ${s.formField2}`}>
              <label>Template Title *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., CT Chest Standard"/>
            </div>
            <div className={s.formField}>
              <label>Modality</label>
              <input value={modality} onChange={(e) => setModality(e.target.value)} placeholder="CT, MRI, X-Ray..."/>
            </div>
            <div className={s.formField}>
              <label>Body Part</label>
              <input value={bodyPart} onChange={(e) => setBodyPart(e.target.value)} placeholder="Chest, Abdomen..."/>
            </div>
          </div>
          <div className={s.formField}>
            <label>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description..." rows={2}/>
          </div>
          <label className={s.checkboxLabel}>
            <input type="checkbox" checked={isGlobal} onChange={(e) => setIsGlobal(e.target.checked)}/>
            Make globally available to all radiologists
          </label>

          <div className={s.sectionsLabel}>
            <span className={s.sectionsLabelText}>TEMPLATE SECTIONS</span>
            <button className={s.btnAddSection} onClick={addSection}><Plus size={12}/> Add Section</button>
          </div>

          <div className={s.sectionsList}>
            {sections.map((section, idx) => (
              <div key={idx} className={s.sectionRow}>
                <GripVertical size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }}/>
                <div className={s.sectionRowFields}>
                  <input className={s.sectionNameInput}
                    placeholder="Section name (e.g., Lungs)"
                    value={section.sectionName}
                    onChange={(e) => updateSection(idx, 'sectionName', e.target.value)}/>
                  <input className={s.sectionCodeInput}
                    placeholder="CODE"
                    value={section.sectionCode}
                    onChange={(e) => updateSection(idx, 'sectionCode', e.target.value.toUpperCase())}/>
                </div>
                <textarea className={s.sectionDefaultInput}
                  placeholder="Default normal finding text..."
                  value={section.defaultContent}
                  onChange={(e) => updateSection(idx, 'defaultContent', e.target.value)}
                  rows={2}/>
                <label className={s.reqLabel}>
                  <input type="checkbox" checked={section.isRequired} onChange={(e) => updateSection(idx, 'isRequired', e.target.checked)}/>
                  Req
                </label>
                <button className={s.btnRemoveSection} onClick={() => removeSection(idx)}><Trash2 size={13}/></button>
              </div>
            ))}
          </div>
        </div>

        <div className={s.modalFooter}>
          <button className={s.btnCancel} onClick={onClose}>Cancel</button>
          <button className={s.btnSave} onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : isEdit ? 'Update Template' : 'Create Template'}
          </button>
        </div>
      </div>
    </div>
  );
}
