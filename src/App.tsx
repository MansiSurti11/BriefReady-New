import { useRef, useState } from 'react';
import { analyse, applyReplyReconciliation, reconcileReply } from './engine';
import type { Candidate } from './engine/extract';
import { TBC } from './engine/generateBrief';
import { DEFAULT_LLM_CONFIG, suggestPointsWithLlm } from './llm/adapter';
import type {
  Analysis,
  BriefField,
  ChecklistItem,
  LlmConfig,
  ProjectProfile,
  Question,
  ReplyReconciliationPreview,
} from './types/point';
import { formatAll, formatMarkdown } from './utils/formatText';
import { BriefEditor } from './components/BriefEditor';
import { ChecklistEditor } from './components/ChecklistEditor';
import { ClientReplyPanel } from './components/ClientReplyPanel';
import { CopyButton } from './components/CopyButton';
import { LlmAdapterPanel } from './components/LlmAdapterPanel';
import { OriginalTextView } from './components/OriginalTextView';
import { ProfileSelector } from './components/ProfileSelector';
import { QuestionList } from './components/QuestionList';
import { ReadinessBar } from './components/ReadinessBar';
import { RequestInput } from './components/RequestInput';
import { ReviewPanel } from './components/ReviewPanel';

export default function App() {
  const [text, setText] = useState('');
  // Ignore late AI responses so an older request can never overwrite newer work.
  const aiRequestId = useRef(0);
  const [profile, setProfile] = useState<ProjectProfile>('auto');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [editing, setEditing] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [brief, setBrief] = useState<BriefField[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);

  const [llmConfig, setLlmConfig] = useState<LlmConfig>(DEFAULT_LLM_CONFIG);
  const [llmCandidates, setLlmCandidates] = useState<Candidate[]>([]);
  const [llmBusy, setLlmBusy] = useState(false);
  const [llmStatus, setLlmStatus] = useState<string | null>(null);
  const [llmError, setLlmError] = useState<string | null>(null);

  const [replyPreview, setReplyPreview] = useState<ReplyReconciliationPreview | null>(null);
  const [appliedReplies, setAppliedReplies] = useState<string[]>([]);

  function applyAnalysis(a: Analysis) {
    setAnalysis(a);
    setBrief(a.brief);
    setChecklist(a.checklist);
    setQuestions(a.questions);
    setSelectedId(null);
  }

  async function enhanceWithLlm(rawRequest: string, targetProfile: ProjectProfile, requestId: number) {
    setLlmBusy(true);
    setLlmError(null);
    setLlmStatus(null);
    try {
      const res = await suggestPointsWithLlm(rawRequest, llmConfig);
      if (requestId !== aiRequestId.current) return;
      setLlmCandidates(res.candidates);
      const enhanced = analyse(rawRequest, {
        profile: targetProfile,
        extraCandidates: res.candidates,
      });
      applyAnalysis(enhanced);
      const keptAi = enhanced.points.filter((p) => p.source === 'llm').length;
      const droppedNote =
        res.droppedCount > 0
          ? ` (${res.droppedCount} unquoted ${res.droppedCount === 1 ? 'claim' : 'claims'} dropped by quote validator)`
          : '';
      setLlmStatus(
        keptAi > 0
          ? `Added ${keptAi} quote-verified AI ${keptAi === 1 ? 'point' : 'points'}${droppedNote}.`
          : `AI check finished: no new quote-verified points beyond rules${droppedNote}.`,
      );
    } catch (err) {
      if (requestId === aiRequestId.current) {
        setLlmError(err instanceof Error ? err.message : 'AI extraction failed. Rules output is intact.');
      }
    } finally {
      if (requestId === aiRequestId.current) setLlmBusy(false);
    }
  }

  function run(t: string, nextProfile: ProjectProfile = profile) {
    const requestId = ++aiRequestId.current;
    setLlmBusy(false);
    const a = analyse(t, { profile: nextProfile });
    applyAnalysis(a);
    setLlmCandidates([]);
    setLlmStatus(null);
    setLlmError(null);
    setReplyPreview(null);
    setAppliedReplies([]);
    setEditing(false);

    if (
      t.trim().length > 0 &&
      llmConfig.enabled &&
      (llmConfig.provider === 'openai' || llmConfig.provider === 'server' || llmConfig.apiKey.trim().length > 0)
    ) {
      void enhanceWithLlm(t, nextProfile, requestId);
    }
  }

  function handleProfileChange(nextProfile: ProjectProfile) {
    ++aiRequestId.current;
    setLlmBusy(false);
    setProfile(nextProfile);
    if (!analysis) return;
    const updated = analyse(analysis.rawRequest, {
      profile: nextProfile,
      extraCandidates: llmCandidates,
    });
    applyAnalysis(updated);
    setReplyPreview(null);
    setAppliedReplies([]);
  }

  function clearAll() {
    ++aiRequestId.current;
    setLlmBusy(false);
    setText('');
    setAnalysis(null);
    setBrief([]);
    setChecklist([]);
    setQuestions([]);
    setSelectedId(null);
    setLlmCandidates([]);
    setLlmStatus(null);
    setLlmError(null);
    setReplyPreview(null);
    setAppliedReplies([]);
    setEditing(true);
  }

  function handlePreviewReply(replyText: string) {
    const preview = reconcileReply(replyText, brief, checklist, questions);
    setReplyPreview(preview);
  }

  function handleApplyReply() {
    if (!replyPreview) return;
    const next = applyReplyReconciliation(replyPreview, brief, checklist, questions);
    setBrief(next.brief);
    setChecklist(next.checklist);
    setQuestions(next.questions);
    setAppliedReplies((prev) => [...prev, replyPreview.replyText]);
    setReplyPreview(null);
  }

  const hasResult = analysis !== null && analysis.points.length > 0;
  const exportSnapshot: Analysis | null = analysis
    ? { ...analysis, brief, checklist, questions }
    : null;

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="34" height="34" fill="none">
              <rect x="2" y="2" width="32" height="32" rx="8" fill="#0f2926" />
              <path d="M10 12h16M10 18h11M10 24h7" stroke="#f6f4ef" strokeWidth="2.3" strokeLinecap="round" />
              <circle cx="25" cy="24" r="3.4" fill="#14b8a6" />
            </svg>
          </div>
          <div>
            <h1>BriefReady</h1>
            <p>Turn messy client requests into clear, decision-ready project briefs.</p>
          </div>
        </div>

        <div className="team-badge" aria-label="CodeCatalysts">
          <svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
            <rect x="1.5" y="1.5" width="25" height="25" rx="6" fill="#0f766e" />
            <path
              d="M11.5 9.5L7.5 14l4 4.5M16.5 9.5l4 4.5-4 4.5M15 8l-2 12"
              stroke="#ffffff"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="team-name">CodeCatalysts</span>
        </div>
      </header>

      <section className="hero no-print" aria-label="BriefReady introduction">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="hero-kicker-dot" /> AI-POWERED PROJECT CLARITY</span>
          <h2>From vague ideas to <span>brilliant briefs.</span></h2>
          <p>Understand what clients mean, surface what is missing, and move every project forward with confidence.</p>
        </div>
        <div className="hero-orbit" aria-hidden="true"><div className="orbit-core">✦</div><span className="orbit-chip orbit-chip-one">✧ Verified</span><span className="orbit-chip orbit-chip-two">AI assisted</span><span className="orbit-chip orbit-chip-three">Ready to build</span></div>
      </section>

      <main className="layout">
        <div className="left">
          {editing || !analysis ? (
            <RequestInput
              value={text}
              onChange={(value) => {
                ++aiRequestId.current;
                setLlmBusy(false);
                setText(value);
              }}
              onReview={() => run(text)}
              onClear={clearAll}
              onSample={(t) => {
                setText(t);
                run(t);
              }}
            />
          ) : (
            <>
              <OriginalTextView
                text={analysis.rawRequest}
                points={analysis.points}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onEdit={() => {
                  ++aiRequestId.current;
                  setLlmBusy(false);
                  setEditing(true);
                }}
              />
              <div className="actions no-print">
                <button type="button" className="btn quiet" onClick={clearAll}>
                  Start a new request
                </button>
              </div>
            </>
          )}

          <LlmAdapterPanel
            config={llmConfig}
            onChange={(next) => {
              ++aiRequestId.current;
              setLlmBusy(false);
              setLlmConfig(next);
              setLlmError(null);
            }}
            hasRequest={hasResult}
            busy={llmBusy}
            statusMessage={llmStatus}
            errorMessage={llmError}
            onRunEnhance={() => {
              if (analysis) {
                const requestId = ++aiRequestId.current;
                void enhanceWithLlm(analysis.rawRequest, profile, requestId);
              }
            }}
          />
        </div>

        <div className="right" aria-live="polite">
          {!hasResult ? (
            <div className="empty panel-card">
              <h2>Your brief will appear here</h2>
              <p className="muted empty-lede">
                Paste a message or pick a sample on the left.
              </p>
              <div className="specimen" aria-hidden="true">
                <div className="specimen-quote">
                  “Build a <mark className="unclear static">modern</mark>{' '}
                  <mark className="confirmed static">website</mark>{' '}
                  <mark className="unclear static">quickly</mark>.”
                </div>
                <div className="specimen-rows">
                  <div>
                    <span>Deliverable</span>
                    <strong className="inline-ok">website</strong>
                  </div>
                  <div>
                    <span>Pages &amp; Budget</span>
                    <strong className="inline-bad">To be confirmed</strong>
                  </div>
                  <div>
                    <span>Style &amp; Deadline</span>
                    <strong className="inline-warn">Unclear — ask client</strong>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="result-toolbar">
                <ProfileSelector
                  profile={profile}
                  resolvedProfile={analysis!.resolvedProfile}
                  onChange={handleProfileChange}
                />
                <div className="toolbar-bottom no-print">
                  <nav className="jump-nav" aria-label="Jump to section">
                    <a href="#h-review">Review</a>
                    <a href="#h-brief">Brief</a>
                    <a href="#h-check">Checklist</a>
                    <a href="#h-q">Questions</a>
                    <a href="#h-reply">Client reply</a>
                  </nav>
                  <div className="result-head">
                    <CopyButton
                      variant="primary"
                      label="Copy everything"
                      getText={() => formatAll(exportSnapshot!, appliedReplies)}
                    />
                    <CopyButton
                      label="Copy Markdown"
                      getText={() => formatMarkdown(exportSnapshot!, appliedReplies)}
                    />
                    <button
                      type="button"
                      className="btn quiet"
                      onClick={() => window.print()}
                    >
                      Print / Save PDF
                    </button>
                  </div>
                </div>
              </div>

              <ReadinessBar
                brief={brief}
                openQuestionsCount={questions.length}
              />

              <ReviewPanel points={analysis!.points} selectedId={selectedId} onSelect={setSelectedId} />

              <BriefEditor
                fields={brief}
                onChange={(key, value) =>
                  setBrief((b) =>
                    b.map((f) =>
                      f.key === key
                        ? { ...f, value, status: value.trim() === '' || value === TBC ? 'tbc' : 'confirmed' }
                        : f,
                    ),
                  )
                }
                onReset={() => {
                  setBrief(analysis!.brief);
                  setAppliedReplies([]);
                }}
              />

              <ChecklistEditor items={checklist} onChange={setChecklist} />

              <QuestionList questions={questions} onChange={setQuestions} />

              <ClientReplyPanel
                preview={replyPreview}
                appliedCount={appliedReplies.length}
                appliedReplies={appliedReplies}
                onPreview={handlePreviewReply}
                onApply={handleApplyReply}
                onClearPreview={() => setReplyPreview(null)}
              />
            </>
          )}
        </div>
      </main>

      <footer className="foot muted no-print">
        <span>BriefReady</span> · Built for clearer client conversations <span className="foot-sparkle">✦</span>
      </footer>
    </div>
  );
}
