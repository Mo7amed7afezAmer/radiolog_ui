'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic, MicOff, Sparkles, AlertCircle, FileText,
  CheckCircle2, Play,
} from 'lucide-react';
import { useWorkstationStore } from '@/store/workstation.store';
import { aiApi } from '@/lib/api';
import { ReportNode, AiChange } from '@/types';
import { SAMPLE_DICTATIONS } from '@/lib/data';
import s from '@/styles/workstation/ScribePanel.module.css';

export function ScribePanel() {
  const {
    nodes, setNodes, selectedTemplateId, templates, setTemplateId,
    isSigned, restructuringMode, reportInsertionMode,
    templatesLoading, loadDbTemplates,
  } = useWorkstationStore();

  const [transcript, setTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<'idle'|'recording'|'transcribing'|'processing'|'done'|'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [systemInfo, setSystemInfo] = useState('');
  const [aiChanges, setAiChanges] = useState<AiChange[]>([]);
  const [pendingNodes, setPendingNodes] = useState<ReportNode[] | null>(null);
  const [isInserted, setIsInserted] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const lastStructuredRef = useRef('');

  // Load DB templates on mount
  useEffect(() => { loadDbTemplates(); }, []);

  // Reset pending state when template changes
  useEffect(() => {
    setPendingNodes(null); setIsInserted(false); setAiChanges([]);
  }, [selectedTemplateId]);

  // Auto-restructure after 1.2s pause
  useEffect(() => {
    if (reportInsertionMode !== 'automatic' || isSigned || !transcript.trim()) return;
    if (transcript === lastStructuredRef.current) return;
    const timer = setTimeout(() => {
      lastStructuredRef.current = transcript;
      runRestructure(transcript, true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [transcript, reportInsertionMode, isSigned]);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state !== 'inactive') mediaRecorderRef.current?.stop();
    };
  }, []);

  const startRecording = async () => {
    if (isSigned) return;
    setErrorMsg(''); setSystemInfo('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mimeType = 'audio/webm';
      const opts: MediaRecorderOptions = {};
      if (MediaRecorder.isTypeSupported('audio/webm')) { opts.mimeType = 'audio/webm'; }
      else if (MediaRecorder.isTypeSupported('audio/ogg')) { opts.mimeType = 'audio/ogg'; mimeType = 'audio/ogg'; }
      else if (MediaRecorder.isTypeSupported('audio/mp4')) { opts.mimeType = 'audio/mp4'; mimeType = 'audio/mp4'; }
      const recorder = new MediaRecorder(stream, opts);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        await handleAudioUpload(new Blob(audioChunksRef.current, { type: mimeType }), mimeType);
      };
      recorder.start();
      setIsRecording(true); setStatus('recording');
    } catch {
      setErrorMsg('Microphone access denied. Please verify permissions.');
      setIsRecording(false); setStatus('error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== 'inactive') mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleAudioUpload = async (blob: Blob, mimeType: string) => {
    setStatus('transcribing'); setErrorMsg('');
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        try {
          const raw = reader.result as string;
          if (!raw?.includes(',')) throw new Error('Could not read audio data.');
          const data = await aiApi.transcribe(raw.split(',')[1], mimeType);
          if (data.transcript?.trim())
            setTranscript((prev) => prev + (prev ? ' ' : '') + data.transcript.trim());
          else setSystemInfo('No significant speech recognized. Please speak clearly.');
          if (data.usingFallback) setSystemInfo('⚠️ Gemini quota reached. Offline fallback activated.');
          setStatus('idle');
        } catch (e: any) { setErrorMsg(e.message || 'Failed to transcribe.'); setStatus('error'); }
      };
    } catch { setErrorMsg('Failed to read audio data.'); setStatus('error'); }
  };

  const runRestructure = useCallback(async (text: string, isAuto: boolean) => {
    if (isSigned || !text.trim()) return;
    setStatus('processing'); setErrorMsg('');
    const styleProfileText = typeof window !== 'undefined'
      ? localStorage.getItem('apex_style_profile_text') || '' : '';
    const effectiveMode = (restructuringMode === 'personalized' && !styleProfileText.trim())
      ? 'concise' : restructuringMode;
    try {
      const data = await aiApi.restructure({
        transcript: text, mode: effectiveMode, nodes,
        templateId: selectedTemplateId, styleProfileText,
      });
      if (data.refinedTranscript) { lastStructuredRef.current = data.refinedTranscript; setTranscript(data.refinedTranscript); }
      setAiChanges(data.changes || []);
      if (isAuto || reportInsertionMode === 'automatic') {
        setNodes(data.updatedNodes); setPendingNodes(null); setIsInserted(true);
      } else { setPendingNodes(data.updatedNodes); setIsInserted(false); }
      if (data.usingFallback) setSystemInfo('⚠️ Gemini quota reached. Offline fallback used.');
      else setSystemInfo('');
      setStatus('done');
    } catch (e: any) { setErrorMsg(e.message || 'Failed to process dictation.'); setStatus('error'); }
  }, [isSigned, restructuringMode, nodes, selectedTemplateId, reportInsertionMode, setNodes]);

  const insertPending = () => { if (pendingNodes) { setNodes(pendingNodes); setIsInserted(true); } };
  const showPersonalizedWarning = restructuringMode === 'personalized' &&
    !(typeof window !== 'undefined' && localStorage.getItem('apex_style_profile_text')?.trim());

  return (
    <div className={s.scribePanel}>
      {/* Header */}
      <div className={s.header}>
        <div className={s.headerLeft}>
          <FileText size={12} style={{ color: 'var(--accent)' }} />
          <span className={s.label}>PROTOCOL TYPE</span>
        </div>
        <select
          className={s.protocolSelect}
          value={selectedTemplateId}
          disabled={isSigned || templatesLoading}
          onChange={(e) => !isSigned && setTemplateId(e.target.value)}
        >
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>

      <div className={s.scroll}>
        {/* Recorder */}
        <div className={s.recorder}>
          {isRecording ? (
            <div className={s.recActive}>
              <div className={s.recRippleWrap}>
                <div className={s.recRipple} />
                <button onClick={stopRecording} className={`${s.recBtn} ${s.active}`}><Mic size={22} /></button>
              </div>
              <div className={s.recBars}>
                {[1,2,3,4,5].map((i) => (
                  <span key={i} className={s.recBar} style={{ animationDelay: `${i * 100}ms` }} />
                ))}
              </div>
              <p className={s.recHint}>Listening for dictation...</p>
            </div>
          ) : status === 'transcribing' ? (
            <div className={s.recProcessing}>
              <div className={s.recSpinner}>
                <Sparkles size={18} className={s.recSpinnerAccent} />
              </div>
              <p className={s.recProcessingLabel}>Transcribing with Gemini...</p>
              <p className={s.recProcessingSub}>Applying medical terminology layer</p>
            </div>
          ) : (
            <div className={s.recIdle}>
              <button onClick={startRecording} disabled={isSigned}
                className={`${s.recBtn} ${isSigned ? s.disabled : ''}`}>
                <MicOff size={22} />
              </button>
              <p className={s.recIdleTitle}>{isSigned ? 'Report Signed (Locked)' : 'Activate Dictation'}</p>
              <p className={s.recIdleSub}>Press mic or select a diagnostic speech below</p>
            </div>
          )}
        </div>

        {/* Sample dictations */}
        {!isSigned && (
          <div className={s.section}>
            <span className={s.label}>SAMPLE DICTATIONS</span>
            <div className={s.sampleGrid}>
              {SAMPLE_DICTATIONS.map((d) => (
                <button key={d.id} className={s.sampleBtn}
                  onClick={() => { setTranscript(d.transcript); setStatus('idle'); setErrorMsg(''); }}>
                  <Play size={10} /> {d.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Personalized mode warning */}
        {showPersonalizedWarning && (
          <div className={s.warningBox}>
            <AlertCircle size={14} style={{ flexShrink: 0, color: 'var(--warning)' }} />
            <div>No personalized style profile. <strong>Defaulting to Concise mode.</strong></div>
          </div>
        )}

        {/* Transcript */}
        <div className={s.section}>
          <div className={s.row}>
            <span className={s.label}>LIVE TRANSCRIPTION</span>
            {transcript && !isSigned && (
              <button className={s.linkBtn} onClick={() => setTranscript('')}>Clear text</button>
            )}
          </div>
          <div className={s.textareaWrap}>
            <textarea className={s.textarea} value={transcript}
              onChange={(e) => setTranscript(e.target.value)} disabled={isSigned} rows={5}
              placeholder="Clinical speech transcript will stream here in real time... Feel free to modify or paste findings manually." />
            {transcript.trim() && !isSigned && (
              <button className={s.applyBtn}
                onClick={() => runRestructure(transcript, false)}
                disabled={status === 'processing'}>
                {status === 'processing'
                  ? <span className={s.spinner} />
                  : <><Sparkles size={12} /> Apply AI Scribe</>}
              </button>
            )}
          </div>
          <div className={s.engineBadge}>
            <div className={s.engineDot} />
            <span>Dual-Model Scribe Engine</span>
            <span className={s.engineRight}>
              Transcribe: <strong className={s.engineAccent}>Gemini Flash</strong>
              {' | '}Structure: <strong className={s.engineAccent}>Gemini Pro</strong>
            </span>
          </div>
          {errorMsg && <div className={s.errorBox}><AlertCircle size={13} style={{ flexShrink: 0 }} /><span>{errorMsg}</span></div>}
          {systemInfo && <div className={s.infoBox}>{systemInfo}</div>}
        </div>

        {/* AI Changes */}
        {aiChanges.length > 0 && (
          <div className={s.section}>
            <div className={s.changesHeader}>
              <div className={s.changesHeaderLeft}>
                <CheckCircle2 size={14} style={{ color: 'var(--success)' }} />
                <span className={s.label}>AI STRUCTURED OUTPUT</span>
              </div>
              {reportInsertionMode === 'automatic' || isInserted
                ? <span className={s.badgeInserted}>● Inserted</span>
                : <span className={s.badgePending}>● Pending</span>}
            </div>

            {reportInsertionMode === 'manual' && !isInserted && pendingNodes && (
              <div className={s.manualInsertBox}>
                <p className={s.manualInsertHint}>Review changes below, then commit to report:</p>
                <div className={s.manualInsertBtns}>
                  <button className={s.btnInsertPrimary} onClick={insertPending}><Sparkles size={12} /> Add to Report</button>
                  <button className={s.btnInsertSecondary} onClick={insertPending}>Insert</button>
                </div>
              </div>
            )}
            {reportInsertionMode === 'manual' && isInserted && (
              <div className={s.insertedOk}><CheckCircle2 size={13} /> Report updated successfully!</div>
            )}

            <div className={s.changesList}>
              {aiChanges.map((change, idx) => (
                <div key={idx} className={s.changeCard}>
                  <div className={s.changeCardTop}>
                    <span className={s.changeSectionBadge}>{change.sectionName}</span>
                    <span className={s.changeMeta}>Processed</span>
                  </div>
                  <div className={s.changeDiff}>
                    <div className={s.changeOld}><span className={s.diffLabel}>Old:</span>{change.oldText || 'Empty'}</div>
                    <div className={s.changeNew}><span className={`${s.diffLabel} ${s.diffLabelNew}`}>New:</span>{change.newText}</div>
                  </div>
                  <p className={s.changeReason}>{change.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
