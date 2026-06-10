import { create } from 'zustand';
import {
  ReportNode, Patient, ClinicalTemplate,
  RestructuringMode, ReportInsertionMode, DisplayMode,
  DbTemplate,
} from '@/types';
import { DEFAULT_TEMPLATES, SAMPLE_PATIENTS } from '@/lib/data';
import api from '@/lib/api';
import toast from 'react-hot-toast';

// ─── Convert DB template → ClinicalTemplate (live editor format) ─────────────
export function dbTemplateToLocal(tpl: DbTemplate): ClinicalTemplate {
  const nodes: ReportNode[] = tpl.sections
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => {
      const lower = s.sectionName.toLowerCase();
      const isTech = lower.includes('technique');
      const isImp  = lower.includes('impression');
      return {
        id: `node-${s.sectionCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        name: s.sectionName,
        text: s.defaultContent || '',
        isNormal: true,
        isHeader: isTech || isImp,
        category: isTech ? 'Technique' : isImp ? 'Impression' : 'Findings',
      };
    });
  return { id: String(tpl.id), name: tpl.title, modality: tpl.modality, nodes };
}

// ─── State shape ──────────────────────────────────────────────────────────────
interface WorkstationState {
  /* Patient */
  selectedPatient: Patient;
  availablePatients: Patient[];
  setSelectedPatient: (p: Patient) => void;

  /* Templates — merged local defaults + DB templates */
  selectedTemplateId: string;
  nodes: ReportNode[];
  templates: ClinicalTemplate[];
  dbTemplates: DbTemplate[];
  templatesLoading: boolean;
  setTemplateId: (id: string) => void;
  setNodes: (nodes: ReportNode[] | ((prev: ReportNode[]) => ReportNode[])) => void;
  loadDbTemplates: () => Promise<void>;
  addDbTemplate: (tpl: DbTemplate) => void;

  /* Report persistence */
  savedReportId: number | null;
  isSaving: boolean;
  lastSavedAt: Date | null;
  saveDraft: () => Promise<void>;
  signAndSave: () => Promise<void>;

  /* Signing */
  isSigned: boolean;
  setIsSigned: (v: boolean) => void;

  /* Settings */
  restructuringMode: RestructuringMode;
  reportInsertionMode: ReportInsertionMode;
  displayMode: DisplayMode;
  setRestructuringMode: (m: RestructuringMode) => void;
  setReportInsertionMode: (m: ReportInsertionMode) => void;
  setDisplayMode: (m: DisplayMode) => void;

  /* Reset */
  newReport: () => void;
}

export const useWorkstationStore = create<WorkstationState>((set, get) => ({
  /* ─ Patient ─────────────────────────────────────────────────────────────── */
  selectedPatient: SAMPLE_PATIENTS[0],
  availablePatients: SAMPLE_PATIENTS,
  setSelectedPatient: (p) => set({ selectedPatient: p, isSigned: false, savedReportId: null }),

  /* ─ Templates ────────────────────────────────────────────────────────────── */
  selectedTemplateId: DEFAULT_TEMPLATES[0].id,
  nodes: DEFAULT_TEMPLATES[0].nodes.map((n) => ({ ...n })),
  templates: DEFAULT_TEMPLATES,
  dbTemplates: [],
  templatesLoading: false,

  loadDbTemplates: async () => {
    set({ templatesLoading: true });
    try {
      const res = await api.get('/templates');
      const dbTemplates: DbTemplate[] = res.data;
      const converted: ClinicalTemplate[] = dbTemplates.map(dbTemplateToLocal);
      set((state) => ({
        dbTemplates,
        // merge: local defaults first, then DB templates (avoid id collision)
        templates: [
          ...DEFAULT_TEMPLATES,
          ...converted.filter((c) => !DEFAULT_TEMPLATES.find((d) => d.id === c.id)),
        ],
        templatesLoading: false,
      }));
    } catch {
      // silently keep local defaults on failure
      set({ templatesLoading: false });
    }
  },

  addDbTemplate: (tpl) => {
    const converted = dbTemplateToLocal(tpl);
    set((state) => ({
      dbTemplates: [...state.dbTemplates, tpl],
      templates: [...state.templates, converted],
    }));
  },

  setTemplateId: (id) => {
    const tpl = get().templates.find((t) => t.id === id);
    if (tpl) {
      set({
        selectedTemplateId: id,
        nodes: tpl.nodes.map((n) => ({ ...n })),
        isSigned: false,
        savedReportId: null,
      });
    }
  },

  setNodes: (nodes) =>
    set((state) => ({
      nodes: typeof nodes === 'function' ? nodes(state.nodes) : nodes,
    })),

  /* ─ Report persistence ───────────────────────────────────────────────────── */
  savedReportId: null,
  isSaving: false,
  lastSavedAt: null,

  saveDraft: async () => {
    const { nodes, selectedPatient, selectedTemplateId, savedReportId, dbTemplates } = get();
    set({ isSaving: true });

    // Map nodes → ReportItems
    const items = nodes.map((n, idx) => ({
      sectionCode: n.id.replace('node-', '').toUpperCase(),
      sectionName: n.name,
      content: n.text,
      sortOrder: idx + 1,
    }));

    // Find DB template id if using a DB template
    const numericTemplateId = parseInt(selectedTemplateId, 10);
    const dbTpl = isNaN(numericTemplateId) ? null : dbTemplates.find((t) => t.id === numericTemplateId);

    const payload: Record<string, any> = {
      patientName: selectedPatient.name,
      accessionNumber: selectedPatient.accessionNumber,
      studyUid: '',
      items,
      ...(dbTpl ? { templateId: dbTpl.id } : {}),
    };

    try {
      if (savedReportId) {
        await api.put(`/reports/${savedReportId}`, payload);
      } else {
        const res = await api.post('/reports', payload);
        set({ savedReportId: res.data.id });
      }
      set({ lastSavedAt: new Date(), isSaving: false });
      toast.success('Draft saved');
    } catch {
      set({ isSaving: false });
      toast.error('Failed to save draft');
    }
  },

  signAndSave: async () => {
    const { saveDraft, savedReportId } = get();
    await saveDraft();
    const id = get().savedReportId;
    if (!id) return;
    try {
      await api.patch(`/reports/${id}/sign`);
      set({ isSigned: true });
      toast.success('Report signed & saved to archive');
    } catch {
      toast.error('Failed to sign report');
    }
  },

  /* ─ Signing ──────────────────────────────────────────────────────────────── */
  isSigned: false,
  setIsSigned: (v) => set({ isSigned: v }),

  /* ─ Settings ─────────────────────────────────────────────────────────────── */
  restructuringMode: 'concise',
  reportInsertionMode: 'automatic',
  displayMode: 'organ',
  setRestructuringMode: (m) => set({ restructuringMode: m }),
  setReportInsertionMode: (m) => set({ reportInsertionMode: m }),
  setDisplayMode: (m) => set({ displayMode: m }),

  /* ─ Reset ────────────────────────────────────────────────────────────────── */
  newReport: () => {
    const { selectedTemplateId, templates } = get();
    const tpl = templates.find((t) => t.id === selectedTemplateId) || DEFAULT_TEMPLATES[0];
    set({ nodes: tpl.nodes.map((n) => ({ ...n })), isSigned: false, savedReportId: null });
  },
}));
