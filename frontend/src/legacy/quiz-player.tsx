"use client";

import { useMemo, useState, useTransition } from "react";
import type { PlayableQuiz, Question } from "@/lib/quiz/schema";
import { checkAnswer, checkSentence, isAnswered, isScored, scoreQuiz, type Answer, type Answers } from "@/lib/quiz/scoring";
import { sanitizeInline } from "@/lib/sanitize";
import { submitAttemptAction } from "@/server/quiz-actions";

/*
 * Quiz player rendered with the markup and class names of the original
 * naglasci.unipu.hr quiz (quiz-card, option-pill, segment-row, lamp modal…),
 * driven by the admin-editable question model.
 */

const html = (s: string) => ({ __html: sanitizeInline(s) });

function play(src: string) {
  new Audio(src).play().catch(() => {});
}

/** Listen button exactly as styled inline in the original quiz. */
function AudioButton({ src, children }: { src: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => play(src)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        width: "100%",
        padding: "12px 20px",
        borderRadius: "12px",
        border: "2px solid #09949b",
        background: "#e0f2f1",
        color: "#0f172a",
        fontSize: "1rem",
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      <span>🔊</span>
      <span>{children}</span>
    </button>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <span className="opt-mark" style={{ position: "absolute", right: "12px" }}>
      {ok ? "✓" : "✗"}
    </span>
  );
}

type Props = { quiz: PlayableQuiz; returnUrl: string; userName?: string; preview?: boolean };

export function LegacyQuizPlayer({ quiz, returnUrl, userName, preview }: Props) {
  const steps = quiz.questions;
  const instant = quiz.instantFeedback;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [locked, setLocked] = useState<Record<string, boolean>>({});
  const [lockedOpts, setLockedOpts] = useState<Record<string, boolean>>({});
  const [lamp, setLamp] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [, startSaving] = useTransition();

  const current = steps[step];
  const totalScored = useMemo(() => steps.filter(isScored).length, [steps]);
  const liveCorrect = useMemo(
    () => steps.filter((q) => locked[q.id] && checkAnswer(q, answers[q.id]) === true).length,
    [steps, locked, answers],
  );

  const showLamp = (q: Question) => {
    if (q.explanation) setTimeout(() => setLamp(q.explanation), 350);
  };
  const lock = (q: Question) => setLocked((l) => ({ ...l, [q.id]: true }));
  const setAnswer = (q: Question, a: Answer) => setAnswers((prev) => ({ ...prev, [q.id]: a }));

  function goNext() {
    setLamp(null);
    if (!current) return;
    // Typed answers are checked on the first "Nastavak", like the row check of the original.
    if (instant && current.type === "text" && !locked[current.id]) {
      lock(current);
      showLamp(current);
      return;
    }
    if (current.type !== "intro" && current.type !== "listen") lock(current);
    if (step < steps.length - 1) setStep(step + 1);
    else finish();
  }

  function finish() {
    setFinished(true);
    window.scrollTo({ top: 0 });
    if (preview) return;
    startSaving(async () => {
      await submitAttemptAction(quiz.id, answers);
    });
  }

  if (!steps.length) {
    return (
      <div className="quiz-error">
        <p>Nema pitanja za ovaj kviz.</p>
      </div>
    );
  }

  if (finished) {
    const { score, max } = scoreQuiz(steps, answers);
    const percentage = max > 0 ? Math.round((score / max) * 100) : 0;
    return (
      <div className="quiz-page finished-screen">
        <div className="finished-card">
          <h1 className="finished-title">🎉 Čestitamo{userName ? `, ${userName}` : ""}!</h1>
          <p className="finished-text highlight">
            {max > 0 ? (
              <>
                Došli ste do kraja kviza. Točno ste riješili <strong>{score}</strong> od <strong>{max}</strong> zadataka.
              </>
            ) : (
              <>Došli ste do kraja kviza.</>
            )}
          </p>
          {max > 0 && (
            <div className="finished-score">
              <div className="finished-score-circle">
                <span className="finished-score-number">{score}</span>
                <span className="finished-score-total">/ {max}</span>
              </div>
              <p className="finished-score-label">Točno riješeno ({percentage}%)</p>
            </div>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/djevojcica_kviz.png"
            alt="Čestitamo"
            width={220}
            height={220}
            className="finished-image"
            style={{ transform: "translateX(-24px)" }}
          />
          <button className="return-home-btn" onClick={() => (window.location.href = returnUrl)}>
            Povratak
          </button>
        </div>
      </div>
    );
  }

  const q = current;
  const isLocked = !!locked[q.id];
  const answered = isAnswered(q, answers[q.id]);
  const isLast = step === steps.length - 1;

  return (
    <div className="quiz-page">
      <div className="quiz-content">
        <div className="quiz-top-bar">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>
          {instant && totalScored > 0 && (
            <div className="scoreboard">
              <span className="scoreboard-icon">🏆</span>
              <span className="scoreboard-value">
                {liveCorrect}
                <span className="scoreboard-total">/{totalScored}</span>
              </span>
            </div>
          )}
        </div>

        <div className="quiz-card">
          {q.type === "intro" ? (
            <>
              <h1 className="glavni-naslov">{q.title}</h1>
              {q.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={q.image} width={600} height={500} alt="intro" className="quiz-image" style={{ display: "block", margin: "0 auto", height: "auto" }} />
              )}
              {q.prompt && <p className="quiz-text" dangerouslySetInnerHTML={html(q.prompt)} />}
              {q.note && <div className="note-box" dangerouslySetInnerHTML={html(q.note)} />}
              {q.voices.length > 0 && <ListenList q={q} />}
            </>
          ) : (
            <>
              {q.title && <h2 dangerouslySetInnerHTML={html(q.title)} />}
              {q.prompt && <p className="question-text" dangerouslySetInnerHTML={html(q.prompt)} />}

              {q.type === "listen" ? (
                <ListenList q={q} />
              ) : (
                q.voices.length > 0 &&
                q.type !== "pairs" && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", margin: "20px 0" }}>
                    {q.voices.map((v, i) => (
                      <div key={i} style={{ flex: 1, minWidth: "160px" }}>
                        <AudioButton src={v.src}>{v.label || `Primjer ${i + 1}`}</AudioButton>
                      </div>
                    ))}
                  </div>
                )
              )}

              {q.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={q.image} width={600} height={400} alt="pitanje" className="quiz-image" style={{ display: "block", margin: "0 auto", height: "auto" }} />
              )}

              {q.type === "single" && (
                <div className="options-grid">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt;
                    const hasKey = !!q.correct;
                    const correctOpt = isLocked && hasKey && q.correct === opt;
                    const wrongSelected = isLocked && hasKey && selected && !correctOpt;
                    const active = selected && (!isLocked || !hasKey);
                    return (
                      <button
                        key={opt}
                        className={`option-pill ${active ? "active" : ""} ${correctOpt ? "correct" : ""} ${wrongSelected ? "wrong" : ""}`}
                        onClick={() => {
                          if (isLocked) return;
                          setAnswer(q, opt);
                          if (instant) {
                            lock(q);
                            showLamp(q);
                          }
                        }}
                        style={{ position: "relative" }}
                      >
                        <span style={{ paddingRight: "24px" }} dangerouslySetInnerHTML={html(opt)} />
                        {correctOpt && <Mark ok />}
                        {wrongSelected && <Mark ok={false} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "multi" && (
                <div className="options-grid">
                  {q.options.map((opt) => {
                    const chosen = (answers[q.id] as string[] | undefined) ?? [];
                    const selected = chosen.includes(opt);
                    const hasKey = q.correct.length > 0;
                    const optLocked = isLocked || !!lockedOpts[`${q.id}-${opt}`];
                    const isCor = q.correct.includes(opt);
                    const showCorrect = optLocked && hasKey && isCor && (selected || isLocked);
                    const showWrong = optLocked && hasKey && selected && !isCor;
                    const active = selected && !(optLocked && hasKey);
                    return (
                      <button
                        key={opt}
                        className={`option-pill ${active ? "active" : ""} ${showCorrect ? "correct" : ""} ${showWrong ? "wrong" : ""}`}
                        onClick={() => {
                          if (optLocked) return;
                          const next = selected ? chosen.filter((c) => c !== opt) : [...chosen, opt];
                          setAnswer(q, next);
                          if (instant) {
                            setLockedOpts((l) => ({ ...l, [`${q.id}-${opt}`]: true }));
                            const needed = hasKey ? q.correct.length : 1;
                            if (next.length >= needed) showLamp(q);
                          }
                        }}
                        style={{ position: "relative" }}
                      >
                        <span style={{ paddingRight: "24px" }} dangerouslySetInnerHTML={html(opt)} />
                        {showCorrect && <Mark ok />}
                        {showWrong && <Mark ok={false} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "pairs" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "20px" }}>
                  {q.pairs.map((p, pi) => {
                    const map = (answers[q.id] as Record<string, "a" | "b"> | undefined) ?? {};
                    const pairLocked = isLocked || !!lockedOpts[`${q.id}-pair${pi}`];
                    return (
                      <div key={pi} style={{ background: "#f9fbfc", border: "1px solid #e5e9ef", borderRadius: "12px", padding: "16px" }}>
                        {p.label && <div style={{ fontWeight: "bold", fontSize: "1.1rem", marginBottom: "12px" }}>{p.label}</div>}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "12px" }}>
                          {[p.a, p.b].map((src, i) => (
                            <div key={i} style={{ flex: 1, minWidth: "140px" }}>
                              <AudioButton src={src}>Primjer {i + 1}</AudioButton>
                            </div>
                          ))}
                        </div>
                        <div style={{ fontSize: "0.9rem", marginBottom: "8px" }}>Odaberite točan primjer:</div>
                        <div className="options-grid">
                          {(["a", "b"] as const).map((side, i) => {
                            const selected = map[pi] === side;
                            const showCorrect = pairLocked && instant && p.correct === side;
                            const showWrong = pairLocked && instant && selected && p.correct !== side;
                            return (
                              <button
                                key={side}
                                className={`option-pill ${selected && !(pairLocked && instant) ? "active" : ""} ${showCorrect ? "correct" : ""} ${showWrong ? "wrong" : ""}`}
                                onClick={() => {
                                  if (pairLocked) return;
                                  const next = { ...map, [pi]: side };
                                  setAnswer(q, next);
                                  if (instant) {
                                    setLockedOpts((l) => ({ ...l, [`${q.id}-pair${pi}`]: true }));
                                    if (Object.keys(next).length === q.pairs.length) showLamp(q);
                                  }
                                }}
                                style={{ position: "relative" }}
                              >
                                <span style={{ paddingRight: "24px" }}>Primjer {i + 1}</span>
                                {showCorrect && <Mark ok />}
                                {showWrong && <Mark ok={false} />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type === "text" &&
                q.sentences.map((s, si) => {
                  const rows = (answers[q.id] as string[][] | undefined) ?? [];
                  const row = rows[si] ?? [];
                  const hasKey = s.answers.some((a) => a.trim());
                  const reveal = isLocked && instant;
                  const rowCorrect = reveal && hasKey ? checkSentence(s.answers, row) : null;
                  return (
                    <div key={si} className="segment-row">
                      <p className="segment-prompt">{s.prompt}</p>
                      <div className="segment-inputs modern-segments">
                        {Array.from({ length: s.parts }).map((_, pi) => {
                          const val = row[pi] ?? "";
                          const expected = s.answers[pi]?.trim().toLowerCase();
                          const partOk = expected !== undefined && expected === val.trim().toLowerCase();
                          const cls = reveal && hasKey ? (partOk ? "correct" : "wrong") : val ? "active" : "";
                          return (
                            <div key={pi} className="segment-input-wrapper">
                              <input
                                type="text"
                                value={val}
                                disabled={isLocked}
                                aria-label={`${s.prompt} – ${pi + 1}`}
                                onChange={(e) => {
                                  const next = rows.map((r) => [...(r ?? [])]);
                                  while (next.length <= si) next.push([]);
                                  next[si][pi] = e.target.value;
                                  setAnswer(q, next);
                                }}
                                className={`segment-box ${cls}`}
                                placeholder="..."
                              />
                            </div>
                          );
                        })}
                      </div>
                      {rowCorrect !== null && (
                        <div style={{ marginTop: "8px", fontWeight: "bold", fontSize: "0.9rem", color: rowCorrect ? "#16a34a" : "#dc2626" }}>
                          {rowCorrect ? "✓ Točno" : `✗ Netočno – ${s.answers.filter(Boolean).join(" | ")}`}
                        </div>
                      )}
                    </div>
                  );
                })}
            </>
          )}

          <div className="nav-buttons">
            <button className="nav-btn nav-btn-back" disabled={step === 0} onClick={() => (setLamp(null), setStep(step - 1))}>
              ← Povratak
            </button>
            <button className="nav-btn nav-btn-next" onClick={goNext} disabled={!answered}>
              {isLast && !(instant && q.type === "text" && !isLocked) ? "Završi kviz ✓" : "Nastavak →"}
            </button>
          </div>
        </div>

        {lamp && (
          <div className="modal-overlay" onClick={() => setLamp(null)}>
            <div className="modal lamp-modal" onClick={(e) => e.stopPropagation()}>
              <div className="lamp-modal-icon">💡</div>
              <h3 className="lamp-modal-title">Objašnjenje</h3>
              <p dangerouslySetInnerHTML={html(lamp)} />
              <button className="lamp-modal-close" onClick={() => setLamp(null)}>
                Razumijem
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ListenList({ q }: { q: Question }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", marginTop: "20px" }}>
      {q.voices.map((v, i) => (
        <div key={i} style={{ width: "100%", maxWidth: "400px" }}>
          <AudioButton src={v.src}>{v.label || `Primjer ${i + 1}`}</AudioButton>
        </div>
      ))}
    </div>
  );
}
