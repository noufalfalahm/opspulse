import { useEffect, useState, type FormEvent } from 'react';
import { BookmarkPlus, Check, Loader2, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { buildInstantRunbook, type IncidentAdvice } from '../../domain/incidentAdvisor';
import type { IncidentRecord } from '../../domain/incidentSchema';
import { incidentActivityRepository } from '../../infrastructure/incidentActivityRepository';
import { incidentAdvisorRepository } from '../../infrastructure/incidentAdvisorRepository';
import { AdvisorCommandList } from './AdvisorCommandList';

interface IncidentAdvisorSectionProps {
  incident: IncidentRecord;
  canMutate: boolean;
  actorName: string;
  onSavedToTimeline: () => void;
}

export const IncidentAdvisorSection = ({
  incident,
  canMutate,
  actorName,
  onSavedToTimeline,
}: IncidentAdvisorSectionProps) => {
  const [advice, setAdvice] = useState<IncidentAdvice>(() => buildInstantRunbook(incident));
  const [question, setQuestion] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setAdvice(buildInstantRunbook(incident));
    setQuestion('');
    setAiError(null);
    setSavedNotice(false);
  }, [incident]);

  const runAiAnalysis = async (followUp?: string) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAiError(null);
    try {
      const result = await incidentAdvisorRepository.analyzeWithAi(incident, followUp);
      if (!result.ok) {
        setAiError(result.error);
        return;
      }
      setAdvice(result.advice);
      if (followUp) setQuestion('');
    } catch {
      setAiError(
        'Edge Function incident-advisor belum tersedia atau tidak dapat dijangkau. Panduan Instant Runbook tetap aktif di bawah.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleQuestionSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    void runAiAnalysis(trimmed);
  };

  const handleSaveToTimeline = async () => {
    if (!canMutate || isSavingNote) return;
    setIsSavingNote(true);
    try {
      const label = advice.source === 'ai' ? 'Analisis AI (Read-Only)' : 'Panduan Runbook';
      const stepsSummary = advice.actionSteps
        .slice(0, 3)
        .map((step, i) => `${i + 1}. ${step}`)
        .join(' ');
      const note = `[${label}] ${advice.headline}: ${advice.explanation} Langkah: ${stepsSummary}`.slice(
        0,
        900,
      );
      await incidentActivityRepository.addNote(incident.id, actorName, note);
      setSavedNotice(true);
      onSavedToTimeline();
      window.setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <section
      className="space-y-3.5 rounded-[8px] border p-4"
      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck
              size={14}
              strokeWidth={1.75}
              className="text-[var(--accent-stroke)]"
              aria-hidden="true"
            />
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">
              Asisten Insiden & Solusi
            </h4>
            <span
              className="rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium"
              style={
                advice.source === 'ai'
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-stroke)',
                      color: 'var(--accent-stroke)',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {advice.source === 'ai' ? 'AI Gemini' : 'Instant Runbook'}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Mode aman (read-only) — hanya memberi diagnosis & panduan, tidak mengeksekusi server.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void runAiAnalysis()}
          disabled={isAnalyzing}
          className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--accent-stroke)',
            color: 'var(--accent-stroke)',
          }}
        >
          {isAnalyzing ? (
            <Loader2 size={12} strokeWidth={1.75} className="animate-spin" />
          ) : (
            <Sparkles size={12} strokeWidth={1.75} />
          )}
          {isAnalyzing ? 'Menganalisis...' : 'Analisis AI'}
        </button>
      </div>

      {aiError && (
        <div
          className="rounded-[6px] border px-3 py-2 text-[11px] leading-relaxed"
          style={{
            backgroundColor: 'var(--sem-warning-bg)',
            borderColor: 'var(--sem-warning-border)',
            color: 'var(--sem-warning-text)',
          }}
        >
          {aiError}
        </div>
      )}

      <div className="space-y-2 text-xs">
        <p className="font-semibold text-[var(--text-primary)]">{advice.headline}</p>
        <p className="leading-relaxed text-[var(--text-secondary)]">{advice.explanation}</p>
        <p className="text-[11px] text-[var(--text-muted)]">
          <strong className="font-medium text-[var(--text-secondary)]">Dampak:</strong>{' '}
          {advice.businessImpact}
        </p>
      </div>

      {advice.followUpAnswer && (
        <div
          className="rounded-[6px] border px-3 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-stroke)',
            color: 'var(--text-primary)',
          }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-stroke)]">
            Jawaban Asisten AI
          </p>
          <p className="mt-1 leading-relaxed">{advice.followUpAnswer}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 text-xs">
        <div>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">Kemungkinan penyebab</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-[var(--text-primary)]">
            {advice.rootCauses.map((cause, idx) => (
              <li key={idx}>{cause}</li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Langkah penanganan aman
          </p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-[var(--text-primary)]">
            {advice.actionSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      <AdvisorCommandList commands={advice.diagnosticCommands} />

      <form onSubmit={handleQuestionSubmit} className="flex gap-2 pt-1">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Tanya AI soal insiden ini (mis. cara cek container)..."
          aria-label="Tanya asisten AI mengenai insiden ini"
          className="min-h-[34px] flex-1 rounded-[6px] border px-2.5 py-1 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        />
        <button
          type="submit"
          disabled={!question.trim() || isAnalyzing}
          aria-label="Kirim pertanyaan ke Asisten AI"
          className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[6px] text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          {isAnalyzing ? (
            <Loader2 size={13} strokeWidth={1.75} className="animate-spin" />
          ) : (
            <Send size={13} strokeWidth={1.75} />
          )}
        </button>
      </form>

      {canMutate && (
        <div className="flex justify-end border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => void handleSaveToTimeline()}
            disabled={isSavingNote}
            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97] disabled:opacity-50"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            {savedNotice ? (
              <>
                <Check size={12} strokeWidth={2} className="text-[var(--sem-success-text)]" />
                Tersimpan ke Audit Trail
              </>
            ) : (
              <>
                <BookmarkPlus size={12} strokeWidth={1.75} />
                {isSavingNote ? 'Menyimpan...' : 'Simpan panduan ke catatan tim'}
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
