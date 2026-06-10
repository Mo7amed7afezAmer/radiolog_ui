'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  GripVertical, Trash2, Command, CheckCircle, Copy, Download,
  Send, Check, AlertCircle, FileText, Undo, Redo, Bold, Italic,
  Underline, Plus, Shuffle, User, Save,
} from 'lucide-react';
import { useWorkstationStore } from '@/store/workstation.store';
import { useAuthStore } from '@/store/auth.store';
import { aiApi } from '@/lib/api';
import { ReportNode } from '@/types';
import { SAMPLE_PATIENTS } from '@/lib/data';
import s from '@/styles/workstation/ReportPanel.module.css';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function stripHtml(html: string) {
  if (typeof window === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

function getBullets(node: ReportNode) {
  const isFinding = !['technique', 'impression'].includes(node.name.toLowerCase());
  if (!isFinding) return [];
  const sentences = stripHtml(node.text)
    .split(/(?:\. |\n)+/)
    .map((p) => { const c = p.trim().replace(/^[\s\-*•]+/, ''); return c && !c.endsWith('.') ? c + '.' : c; })
    .filter((p) => p && p !== '.');
  return sentences.length === 0
    ? [{ isAbnormal: !node.isNormal, text: 'No findings recorded.' }]
    : [{ isAbnormal: !node.isNormal, text: sentences.join(' ') }];
}

// ─── Rich Editor ──────────────────────────────────────────────────────────────
function RichEditor({ id, value, onChange, disabled, style, placeholder, onFocus, onBlur }: {
  id: string; value: string; onChange: (v: string) => void;
  disabled?: boolean; style?: React.CSSProperties;
  placeholder?: string; onFocus?: () => void; onBlur?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || '';
  }, [value]);
  return (
    <div id={id} ref={ref}
      contentEditable={!disabled}
      suppressContentEditableWarning
      onInput={() => { if (ref.current) onChange(ref.current.innerHTML); }}
      onFocus={onFocus} onBlur={onBlur}
      data-placeholder={placeholder}
      style={{ outline: 'none', minHeight: 42, whiteSpace: 'pre-wrap', wordBreak: 'break-word', ...style }}
      className={s.richEditor}
    />
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function ReportPanel() {
  const { user } = useAuthStore();
  const {
    nodes, setNodes, selectedPatient, availablePatients, setSelectedPatient,
    isSigned, setIsSigned, displayMode, setDisplayMode, restructuringMode,
    isSaving, lastSavedAt, savedReportId,
    saveDraft, signAndSave,
  } = useWorkstationStore();

  const [activeCommandId, setActiveCommandId] = useState<string | null>(null);
  const [currentCommand, setCurrentCommand] = useState('');
  const [isCommandProcessing, setIsCommandProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success'|'error'|'info' } | null>(null);
  const [sendingPACS, setSendingPACS] = useState(false);
  const [pacsProgress, setPacsProgress] = useState(0);
  const [pacsDetails, setPacsDetails] = useState('');
  const [pacsCompleted, setPacsCompleted] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [showPatientDrop, setShowPatientDrop] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [fontStyle, setFontStyle] = useState('Arial');
  const [fontSize, setFontSize] = useState('12px');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const historyRef = useRef<ReportNode[][]>([]);
  const historyPointerRef = useRef(-1);
  const isUndoRedoingRef = useRef(false);

  // ── History ──────────────────────────────────────────────────────────────
  const updateUndoRedoStates = () => {
    setCanUndo(historyPointerRef.current > 0);
    setCanRedo(historyPointerRef.current < historyRef.current.length - 1);
  };

  useEffect(() => {
    if (isUndoRedoingRef.current) { isUndoRedoingRef.current = false; return; }
    if (historyRef.current.length === 0) {
      historyRef.current = [JSON.parse(JSON.stringify(nodes))];
      historyPointerRef.current = 0;
      updateUndoRedoStates();
      return;
    }
    const timer = setTimeout(() => {
      const cur = historyRef.current[historyPointerRef.current];
      const changed = !cur || cur.length !== nodes.length || cur.some((n, i) => n.text !== nodes[i]?.text || n.id !== nodes[i]?.id);
      if (changed) {
        const next = historyRef.current.slice(0, historyPointerRef.current + 1);
        next.push(JSON.parse(JSON.stringify(nodes)));
        historyRef.current = next;
        historyPointerRef.current = next.length - 1;
        updateUndoRedoStates();
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [nodes]);

  const handleUndo = () => {
    if (historyPointerRef.current > 0 && !isSigned) {
      isUndoRedoingRef.current = true;
      historyPointerRef.current--;
      setNodes(JSON.parse(JSON.stringify(historyRef.current[historyPointerRef.current])));
      updateUndoRedoStates();
      showFeedback('Undone', 'info');
    }
  };
  const handleRedo = () => {
    if (historyPointerRef.current < historyRef.current.length - 1 && !isSigned) {
      isUndoRedoingRef.current = true;
      historyPointerRef.current++;
      setNodes(JSON.parse(JSON.stringify(historyRef.current[historyPointerRef.current])));
      updateUndoRedoStates();
      showFeedback('Redone', 'info');
    }
  };

  // ── Format ───────────────────────────────────────────────────────────────
  const updateSelectionStates = () => {
    try { setIsBold(document.queryCommandState('bold')); setIsItalic(document.queryCommandState('italic')); setIsUnderline(document.queryCommandState('underline')); } catch {}
  };
  useEffect(() => {
    document.addEventListener('selectionchange', updateSelectionStates);
    return () => document.removeEventListener('selectionchange', updateSelectionStates);
  }, []);
  const applyFormat = (cmd: 'bold'|'italic'|'underline') => {
    if (isSigned) return;
    document.execCommand(cmd, false);
    updateSelectionStates();
    if (editingNodeId) {
      const el = document.getElementById(`editor-${editingNodeId}`);
      if (el) handleNodeChange(editingNodeId, el.innerHTML);
    }
  };

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (isSigned) return;
      const mod = /Mac/.test(navigator.platform) ? e.metaKey : e.ctrlKey;
      if (!mod) return;
      if (e.key === 'z') { e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo(); }
      if (e.key === 'y') { e.preventDefault(); handleRedo(); }
      if (e.key === 'b') { e.preventDefault(); applyFormat('bold'); }
      if (e.key === 'i') { e.preventDefault(); applyFormat('italic'); }
      if (e.key === 'u') { e.preventDefault(); applyFormat('underline'); }
      if (e.key === 's') { e.preventDefault(); saveDraft(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [canUndo, canRedo, isSigned, editingNodeId, nodes]);

  // ── Auto-impression ──────────────────────────────────────────────────────
  const lastStateKey = nodes
    .filter((n) => n.name.toLowerCase() !== 'impression')
    .map((n) => `${n.id}:${n.text}:${n.isNormal}`).join('|');

  useEffect(() => {
    if (!nodes.length || isSigned) return;
    const timer = setTimeout(async () => {
      const abnormal = nodes.filter(
        (n) => !n.isNormal && !['technique','impression'].includes(n.name.toLowerCase()),
      );
      const simulated = abnormal.length
        ? abnormal.map((n, i) => `${i+1}. Significant findings in ${n.name}: ${stripHtml(n.text)}`).join('\n')
        : '1. Unremarkable study. No acute pathology identified.';
      setNodes((prev) =>
        prev.map((node) =>
          node.name.toLowerCase() === 'impression' && stripHtml(node.text) !== simulated
            ? { ...node, text: simulated, isNormal: abnormal.length === 0 } : node,
        ),
      );
      try {
        const styleProfileText = typeof window !== 'undefined' ? localStorage.getItem('apex_style_profile_text') || '' : '';
        const mode = restructuringMode === 'personalized' && !styleProfileText ? 'concise' : restructuringMode;
        const data = await aiApi.generateImpression(nodes, mode, styleProfileText);
        if (data.impression?.trim()) {
          setNodes((prev) =>
            prev.map((node) =>
              node.name.toLowerCase() === 'impression'
                ? { ...node, text: data.impression, isNormal: abnormal.length === 0 } : node,
            ),
          );
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(timer);
  }, [lastStateKey, isSigned]);

  // ── Node helpers ─────────────────────────────────────────────────────────
  const handleNodeChange = useCallback((id: string, newText: string) => {
    if (isSigned) return;
    const target = nodes.find((n) => n.id === id);
    if (!target) return;
    const lower = target.name.toLowerCase();
    const isFinding = lower !== 'technique' && lower !== 'impression';
    let isNormal = target.isNormal;
    if (isFinding) {
      const clean = stripHtml(newText).toLowerCase().trim();
      const abnWords = ['cyst','mass','lesion','calculi','stone','fracture','enlarged','abnormal','effusion','nodule','consolidation'];
      const normWords = ['normal','unremarkable','no suspicious','clear','no acute','within normal'];
      if (!clean || normWords.some((w) => clean === w || clean === w+'.')) isNormal = true;
      else if (abnWords.some((w) => clean.includes(w))) isNormal = false;
      else if (normWords.some((w) => clean.includes(w))) isNormal = true;
      else isNormal = false;
    }
    setNodes((prev) => prev.map((n) => n.id === id ? { ...n, text: newText, isNormal: isFinding ? isNormal : n.isNormal } : n));
  }, [isSigned, nodes, setNodes]);

  const deleteNode = (id: string, name: string) => {
    if (isSigned) return;
    setNodes((prev) => prev.filter((n) => n.id !== id));
    showFeedback(`Removed '${name}' from report.`, 'info');
  };

  const addCustomSection = () => {
    if (isSigned || !newSectionName.trim()) return;
    const name = newSectionName.trim();
    const newNode: ReportNode = {
      id: `node-custom-${Date.now()}`,
      name, text: 'No abnormal findings identified.', isNormal: true, category: 'Findings',
    };
    setNodes((prev) => {
      const impIdx = prev.findIndex((n) => n.name.toLowerCase() === 'impression');
      if (impIdx !== -1) { const copy = [...prev]; copy.splice(impIdx, 0, newNode); return copy; }
      return [...prev, newNode];
    });
    setNewSectionName('');
    showFeedback(`Added '${name}' section.`, 'success');
  };

  // ── AI Command ───────────────────────────────────────────────────────────
  const triggerCommand = async (nodeId: string) => {
    if (isSigned || !currentCommand.trim()) return;
    setIsCommandProcessing(true);
    const target = nodes.find((n) => n.id === nodeId);
    if (!target) return;
    try {
      const data = await aiApi.command(target.text, currentCommand);
      setNodes((prev) => prev.map((n) => n.id === nodeId ? { ...n, text: data.updatedText, isNormal: false } : n));
      setActiveCommandId(null); setCurrentCommand('');
      showFeedback(data.usingFallback ? '⚠️ Offline fallback used.' : 'Command applied.', 'success');
    } catch (e: any) { showFeedback(e.message || 'Command failed.', 'error'); }
    finally { setIsCommandProcessing(false); }
  };

  // ── Drag ─────────────────────────────────────────────────────────────────
  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    if (isSigned || draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null); setDragOverIndex(null); return;
    }
    e.preventDefault();
    const updated = [...nodes];
    const [removed] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, removed);
    setNodes(updated);
    showFeedback('Sections reordered.', 'info');
    setDraggedIndex(null); setDragOverIndex(null);
  };

  // ── Export ───────────────────────────────────────────────────────────────
  const getFontFamily = () => ({
    Calibri: 'Calibri, sans-serif',
    'Times New Roman': "'Times New Roman', Georgia, serif",
    Inter: "'Inter', sans-serif",
    Roboto: "'Roboto', sans-serif",
  }[fontStyle] || 'Arial, sans-serif');

  const getPlainText = () => {
    const p = selectedPatient;
    let out = `====================================================\n            RADIOLOGY REPORT\n====================================================\n\n`;
    out += `PATIENT:  ${p.name}\nMRN:      ${p.mrn}\nAGE/SEX:  ${p.age}/${p.gender}\nDATE:     ${p.studyDate}\nACC:      ${p.accessionNumber}\nREF MD:   ${p.referringPhysician}\nIND:      ${p.indication}\n\n`;
    const tech = nodes.find((n) => n.name.toLowerCase() === 'technique');
    if (tech) out += `[TECHNIQUE]\n${stripHtml(tech.text)}\n\n`;
    out += '[FINDINGS]\n';
    nodes.forEach((n) => {
      if (['technique','impression'].includes(n.name.toLowerCase())) return;
      getBullets(n).forEach((b) => {
        out += displayMode === 'organ' ? `• ${n.name}: ${b.text}\n` : `• ${b.text}\n`;
      });
    });
    const imp = nodes.find((n) => n.name.toLowerCase() === 'impression');
    if (imp) out += `\n[IMPRESSION]\n${stripHtml(imp.text)}\n`;
    out += `\n----\nSigned By: ${user?.fullName || 'Radiologist'}, MD\n`;
    return out;
  };

  const copyReport = () => { navigator.clipboard.writeText(getPlainText()); showFeedback('Copied!', 'success'); };

  const downloadWord = () => {
    const p = selectedPatient;
    const tech = nodes.find((n) => n.name.toLowerCase() === 'technique');
    const imp = nodes.find((n) => n.name.toLowerCase() === 'impression');
    let findingsHtml = '<div style="font-weight:bold;border-bottom:1px solid #ccc;margin-top:12px;">FINDINGS</div>';
    nodes.forEach((n) => {
      if (['technique','impression'].includes(n.name.toLowerCase())) return;
      getBullets(n).forEach((b) => {
        findingsHtml += `<div style="margin:4px 0 4px 14px;">• ${displayMode==='organ' ? `<b>${n.name}:</b> ` : ''}${b.text}</div>`;
      });
    });
    const html = `<html><head><title>Radiology Report</title><style>
      body{font-family:${getFontFamily()};font-size:11pt;color:#0f172a;}
      table{width:100%;border-collapse:collapse;margin-bottom:12px;}
      td{padding:4px 6px;border:1px solid #94a3b8;font-size:9pt;}
    </style></head><body>
      <table>
        <tr><td><b>Patient:</b> ${p.name}</td><td><b>MRN:</b> ${p.mrn}</td></tr>
        <tr><td><b>Age/Sex:</b> ${p.age}/${p.gender}</td><td><b>Acc:</b> ${p.accessionNumber}</td></tr>
        <tr><td colspan="2"><b>Indication:</b> ${p.indication}</td></tr>
      </table>
      ${tech ? `<div style="font-weight:bold;border-bottom:1px solid #ccc;">TECHNIQUE</div><p>${tech.text}</p>` : ''}
      ${findingsHtml}
      ${imp ? `<div style="font-weight:bold;border-bottom:1px solid #ccc;margin-top:12px;">IMPRESSION</div><p>${imp.text}</p>` : ''}
      <div style="margin-top:30px;font-family:Georgia,serif;font-style:italic;font-size:18pt;">${user?.fullName||'Radiologist'}</div>
      <div style="border-top:1.5pt solid #000;width:220px;padding-top:4px;font-size:9pt;font-weight:bold;">${user?.fullName||'Radiologist'}, MD</div>
    </body></html>`;
    const blob = new Blob(['\ufeff'+html], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Report_${p.name.replace(/\s+/g,'_')}.doc`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    showFeedback('Downloaded!', 'success');
  };

  const sendToPACS = () => {
    setSendingPACS(true); setPacsCompleted(false); setPacsProgress(10);
    setPacsDetails('Connecting to DICOM gateway...');
    const stages = [
      { p: 25, msg: `Retrieving patient: ${selectedPatient.mrn}` },
      { p: 45, msg: 'Structuring HL7 ORU_R01 packet...' },
      { p: 70, msg: 'Transmitting to PACS port 104...' },
      { p: 90, msg: 'Validating. Waiting for ACK...' },
      { p: 100, msg: `ACK received. Acc ${selectedPatient.accessionNumber} updated.` },
    ];
    stages.forEach((stage, i) => {
      setTimeout(() => {
        setPacsProgress(stage.p); setPacsDetails(stage.msg);
        if (stage.p === 100) { setPacsCompleted(true); showFeedback('Transmitted to PACS!', 'success'); }
      }, (i+1)*800);
    });
  };

  const showFeedback = (text: string, type: 'success'|'error'|'info') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const reportStyle = { fontFamily: getFontFamily(), fontSize };

  return (
    <div className={s.wrap}>
      {/* Patient bar */}
      <div className={s.patientBar} onClick={() => !isSigned && setShowPatientDrop(!showPatientDrop)}>
        <div className={s.patientLeft}>
          <span className={s.tag}>PATIENT:</span>
          <button className={s.patientName}>
            <User size={11} style={{ color: 'var(--text-muted)' }} />
            {selectedPatient.name}
            {!isSigned && <Shuffle size={10} style={{ color: 'var(--accent)' }} />}
          </button>
          <span className={s.tag}>MRN:</span><span className={s.val}>{selectedPatient.mrn}</span>
          <span className={s.tag}>AGE/SEX:</span><span className={s.val}>{selectedPatient.age}/{selectedPatient.gender}</span>
          <span className={s.tag}>ACC:</span><span className={s.val}>{selectedPatient.accessionNumber}</span>
        </div>
        <span className={s.modalityBadge}>CT ABDOMEN & PELVIS</span>

        {showPatientDrop && !isSigned && (
          <div className={s.patientDrop} onClick={(e) => e.stopPropagation()}>
            <span className={s.dropLabel}>SELECT ACTIVE PACS PATIENT:</span>
            {availablePatients.map((p) => (
              <button key={p.id}
                className={`${s.dropItem} ${p.id === selectedPatient.id ? s.active : ''}`}
                onClick={() => { setSelectedPatient(p); setShowPatientDrop(false); }}>
                <span>{p.name} ({p.mrn})</span>
                <span className={s.dropInd}>{p.indication.slice(0,40)}...</span>
              </button>
            ))}
          </div>
        )}
        <div className={s.indication}>
          <span className={s.tag}>Indication:</span> {selectedPatient.indication}
        </div>
      </div>

      {/* Toolbar */}
      <div className={s.toolbar}>
        <div className={s.toolbarGroup}>
          <button className={`${s.tbBtn} ${(!canUndo||isSigned) ? s.tbDisabled : ''}`} onClick={handleUndo} title="Undo (Ctrl+Z)"><Undo size={13}/></button>
          <button className={`${s.tbBtn} ${(!canRedo||isSigned) ? s.tbDisabled : ''}`} onClick={handleRedo} title="Redo"><Redo size={13}/></button>
        </div>
        <div className={s.toolbarSep}/>
        <select className={s.tbSelect} value={fontStyle} disabled={isSigned} onChange={(e) => setFontStyle(e.target.value)}>
          {['Arial','Calibri','Times New Roman','Inter','Roboto'].map((f) => <option key={f}>{f}</option>)}
        </select>
        <select className={`${s.tbSelect} ${s.tbSelectMono}`} value={fontSize} disabled={isSigned} onChange={(e) => setFontSize(e.target.value)}>
          {['10px','11px','12px','13.5px','14px','16px'].map((sz) => <option key={sz}>{sz}</option>)}
        </select>
        <div className={s.toolbarSep}/>
        <div className={s.toolbarGroup}>
          <button className={`${s.tbBtn} ${isBold ? s.tbActive : ''} ${isSigned ? s.tbDisabled : ''}`} onMouseDown={(e) => { e.preventDefault(); applyFormat('bold'); }}><Bold size={13}/></button>
          <button className={`${s.tbBtn} ${isItalic ? s.tbActive : ''} ${isSigned ? s.tbDisabled : ''}`} onMouseDown={(e) => { e.preventDefault(); applyFormat('italic'); }}><Italic size={13}/></button>
          <button className={`${s.tbBtn} ${isUnderline ? s.tbActive : ''} ${isSigned ? s.tbDisabled : ''}`} onMouseDown={(e) => { e.preventDefault(); applyFormat('underline'); }}><Underline size={13}/></button>
        </div>
        <div className={s.toolbarSep}/>
        {/* Display mode toggle */}
        <div className={s.displayToggleGroup}>
          {(['organ', 'findings'] as const).map((m) => (
            <button key={m}
              className={`${s.displayToggle} ${displayMode === m ? s.active : ''}`}
              onClick={() => setDisplayMode(m)}>
              {m === 'organ' ? 'Organ-Based' : 'Findings-Only'}
            </button>
          ))}
        </div>
        <div className={s.toolbarSep}/>
        {/* Save draft button */}
        {!isSigned && (
          <button className={`${s.tbBtn}`} onClick={saveDraft} disabled={isSaving} title="Save Draft (Ctrl+S)">
            {isSaving ? <span style={{ width:13, height:13, border:'2px solid var(--border)', borderTopColor:'var(--accent)', borderRadius:'50%', display:'inline-block', animation:'spin 0.6s linear infinite' }}/> : <Save size={13}/>}
          </button>
        )}
        {/* Save status */}
        {lastSavedAt && (
          <span style={{ fontSize:9, color:'var(--text-muted)', fontFamily:'monospace', marginLeft:'auto' }}>
            {savedReportId ? `#${savedReportId} · ` : ''}saved {lastSavedAt.toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <div className={`${s.feedback} ${
          feedback.type === 'success' ? s.feedbackSuccess :
          feedback.type === 'error'   ? s.feedbackError   : s.feedbackInfo}`}>
          {feedback.type === 'success' ? <CheckCircle size={13}/> : feedback.type === 'error' ? <AlertCircle size={13}/> : <FileText size={13}/>}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Nodes */}
      <div className={s.body}>
        <div className={s.nodesList}>
          {nodes.map((node, index) => {
            const isFinding = !['technique','impression'].includes(node.name.toLowerCase());
            const isAbnormal = !node.isNormal;
            const isCommandActive = activeCommandId === node.id;
            const isEditing = editingNodeId === node.id || isCommandActive;

            return (
              <div key={node.id} id={`report-node-${node.id}`}
                draggable={!isSigned}
                onDragStart={(e) => { if (!isSigned) { setDraggedIndex(index); e.dataTransfer.effectAllowed = 'move'; } }}
                onDragOver={(e) => { if (!isSigned) { e.preventDefault(); if (draggedIndex !== null && draggedIndex !== index) setDragOverIndex(index); } }}
                onDragEnd={() => { setDraggedIndex(null); setDragOverIndex(null); }}
                onDrop={(e) => handleDrop(e, index)}
                className={[
                  s.node,
                  isAbnormal ? s.nodeAbnormal : '',
                  draggedIndex === index ? s.nodeDragging : '',
                  dragOverIndex === index && draggedIndex !== null && draggedIndex !== index ? s.nodeDragOver : '',
                ].filter(Boolean).join(' ')}
              >
                {/* Drag handle */}
                {!isSigned && <div className={s.dragHandle}><GripVertical size={13}/></div>}

                {/* Header row */}
                {!isFinding ? (
                  <div className={s.structHeader}>
                    <div className={s.structHeaderLeft}>
                      <h3 className={s.sectionTitle}>{node.name.toUpperCase()}</h3>
                      {isAbnormal && <span className={s.badgeAbnormal}>abnormal</span>}
                    </div>
                    {!isSigned && (
                      <div className={s.nodeActions}>
                        <button className={`${s.actionBtn} ${isCommandActive ? s.actionBtnActive : ''}`}
                          onClick={() => { setActiveCommandId(isCommandActive ? null : node.id); setCurrentCommand(''); }}><Command size={11}/></button>
                        <button className={`${s.actionBtn} ${s.actionBtnDanger}`} onClick={() => deleteNode(node.id, node.name)}><Trash2 size={11}/></button>
                      </div>
                    )}
                  </div>
                ) : (
                  !isSigned && (
                    <div className={s.findingActions}>
                      <span className={s.findingName}>{node.name}</span>
                      <button className={`${s.actionBtn} ${s.actionBtnSm} ${isCommandActive ? s.actionBtnActive : ''}`}
                        onClick={() => { setActiveCommandId(isCommandActive ? null : node.id); setCurrentCommand(''); }}><Command size={10}/></button>
                      <button className={`${s.actionBtn} ${s.actionBtnSm} ${s.actionBtnDanger}`} onClick={() => deleteNode(node.id, node.name)}><Trash2 size={10}/></button>
                    </div>
                  )
                )}

                {/* Content */}
                {isFinding ? (
                  isEditing && !isSigned ? (
                    <RichEditor id={`editor-${node.id}`} value={node.text}
                      onChange={(v) => handleNodeChange(node.id, v)}
                      onBlur={() => setTimeout(() => setEditingNodeId(null), 200)}
                      onFocus={() => setEditingNodeId(node.id)}
                      style={reportStyle} placeholder={`Findings for ${node.name}...`}/>
                  ) : (
                    <div className={s.findingView} onClick={() => !isSigned && setEditingNodeId(node.id)}>
                      {getBullets(node).map((b, bi) => (
                        <div key={bi} className={s.bullet} style={reportStyle}>
                          <span className={s.bulletDot}>•</span>
                          <div>
                            {displayMode === 'organ'
                              ? <><strong className={s.bulletOrgan}>{node.name}:</strong><span className={s.bulletText} dangerouslySetInnerHTML={{ __html: '  ' + b.text }}/></>
                              : <span className={s.bulletText} dangerouslySetInnerHTML={{ __html: b.text }}/>
                            }
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <RichEditor id={`editor-${node.id}`} value={node.text}
                    onChange={(v) => handleNodeChange(node.id, v)}
                    disabled={isSigned}
                    onFocus={() => setEditingNodeId(node.id)}
                    style={{ ...reportStyle, marginTop: 4 }}
                    placeholder={`Write ${node.name}...`}/>
                )}

                {/* Inline command */}
                {isCommandActive && !isSigned && (
                  <div className={s.commandBox}>
                    <div className={s.commandLabel}><Command size={11}/> INLINE INSTRUCTION:</div>
                    <div className={s.commandRow}>
                      <input className={s.commandInput} value={currentCommand}
                        onChange={(e) => setCurrentCommand(e.target.value)}
                        placeholder="e.g. 'translate to Arabic', 'shorten to bullet', 'add 5mm detail'"
                        onKeyDown={(e) => { if (e.key==='Enter') triggerCommand(node.id); if (e.key==='Escape') setActiveCommandId(null); }}/>
                      <button className={s.commandRun}
                        onClick={() => triggerCommand(node.id)}
                        disabled={isCommandProcessing || !currentCommand.trim()}>
                        {isCommandProcessing ? '...' : 'Run'}
                      </button>
                    </div>
                    <p className={s.commandHint}>[Enter] dispatch · [Esc] cancel · Target: '{node.name}'</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add section */}
        {!isSigned && (
          <div className={s.addSection}>
            <input className={s.addInput}
              placeholder="Add custom finding section... (e.g. 'Adrenal Glands')"
              value={newSectionName} onChange={(e) => setNewSectionName(e.target.value)}
              onKeyDown={(e) => { if (e.key==='Enter') { e.preventDefault(); addCustomSection(); } }}/>
            <button className={s.addBtn} onClick={addCustomSection} disabled={!newSectionName.trim()}>
              <Plus size={13}/> Add
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className={s.footer}>
        {/* PACS progress */}
        {sendingPACS && (
          <div className={s.pacsBox}>
            <div className={s.pacsRow}>
              <span className={s.pacsLabel}>TRANSMITTING DICOM / HL7</span>
              <span className={pacsCompleted ? s.pacsPctOk : s.pacsPct}>{pacsProgress}%</span>
            </div>
            <div className={s.pacsBarBg}>
              <div className={`${s.pacsBarFill} ${pacsCompleted ? s.pacsBarFillOk : ''}`} style={{ width:`${pacsProgress}%` }}/>
            </div>
            <p className={s.pacsDetail}>
              {pacsCompleted
                ? <span className={s.pacsDetailOk}><Check size={11} className={s.pacsDetailOkIcon}/> {pacsDetails}</span>
                : pacsDetails}
            </p>
            {pacsCompleted && <button className={s.pacsClose} onClick={() => setSendingPACS(false)}>Close Logs</button>}
          </div>
        )}

        {!isSigned ? (
          <div className={s.footerRight}>
            <button className={s.btnSign} onClick={signAndSave} disabled={nodes.length === 0 || isSaving}>
              <CheckCircle size={14}/> Sign & Save
            </button>
          </div>
        ) : (
          <div className={s.signedBlock}>
            <div className={s.signedBadge}>
              <div className={s.signedBadgeLeft}>
                <Check size={13} className={s.signedCheck}/>
                <div>
                  <div className={s.signedName}>{user?.fullName || 'Radiologist'} signed</div>
                  <div className={s.signedId}>Key ID: RAD-PACS-707A</div>
                </div>
              </div>
              <button className={s.btnUnlock} onClick={() => { setIsSigned(false); setPacsCompleted(false); setPacsProgress(0); showFeedback('Report unlocked.','info'); }}>
                Unlock
              </button>
            </div>
            <div className={s.exportGrid}>
              {[
                { label: 'Copy Report', icon: <Copy size={13} className={s.exportIcon}/>, action: copyReport },
                { label: 'Download Docx', icon: <Download size={13} className={s.exportIcon}/>, action: downloadWord },
                { label: 'Send to PACS', icon: <Send size={13} className={s.exportIcon}/>, action: sendToPACS, disabled: sendingPACS && !pacsCompleted },
              ].map((btn) => (
                <button key={btn.label} className={s.exportBtn} onClick={btn.action} disabled={btn.disabled}>
                  {btn.icon}<span>{btn.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
