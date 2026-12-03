"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { L3Activities, L3Question } from "@/lib/content/l3-mri-activities";
import { arrangeAnswers, parseRefresher, parseRefresherDraft, readRefresher, refresherDraftKey, refresherKey, subscribeRefresher, writeRefresher, writeRefresherDraft, type L3RefresherResult, type RefresherDraft } from "@/lib/progress/l3-refresher";
import { readVideoPosition, saveVideoPosition } from "@/lib/progress/video-position";
import { L3EquipmentPractice, L3HandoffSimulation } from "./l3-mri-practice";

function Decision({
  question,
  nextLabel,
  onNext,
  focusQuestion = false,
}: {
  question: L3Question;
  nextLabel: string;
  onNext: (correct: boolean) => void;
  focusQuestion?: boolean;
}) {
  const id = useId();
  const legend = useRef<HTMLLegendElement>(null);
  const [selected, setSelected] = useState("");
  const [checked, setChecked] = useState(false);
  const correct = selected === question.answerId;
  const answer = question.options.find((option) => option.id === question.answerId);
  const selectedOption = question.options.find((option) => option.id === selected);

  useEffect(() => {
    if (focusQuestion) legend.current?.focus();
  }, [focusQuestion]);

  return (
    <div className="l3-decision">
      <fieldset disabled={checked}>
        <legend tabIndex={-1} ref={legend}>{question.prompt}</legend>
        {question.options.map((option) => (
          <label key={option.id} className="l3-option">
            <input type="radio" name={id} checked={selected === option.id} onChange={() => setSelected(option.id)} />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      {checked && (
        <div className="l3-feedback" role="status">
          <strong>{correct ? "Correct" : "Review this answer"}</strong>
          {!correct && selectedOption?.explanation && <p>{selectedOption.explanation}</p>}
          {!correct && <p><b>Best answer</b> {answer?.text}</p>}
          <p>{question.explanation}</p>
        </div>
      )}
      {checked
        ? <button className="button button--acid" type="button" onClick={() => onNext(correct)}>{nextLabel}</button>
        : <button className="button button--acid" type="button" disabled={!selected} onClick={() => setChecked(true)}>Check answer</button>}
    </div>
  );
}

export function L3InteractiveVideo({ video, checkpoint, practice, positionId }: Pick<L3Activities, "video" | "checkpoint" | "practice"> & { positionId?: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const status = useRef<"pending" | "open" | "passed">("pending");
  const [open, setOpen] = useState(false);
  const [requested, setRequested] = useState(false);
  const [focusCheckpoint, setFocusCheckpoint] = useState(false);
  const [passed, setPassed] = useState(false);
  const [failed, setFailed] = useState(false);

  function openCheckpoint(manual: boolean) {
    if (status.current !== "pending") return;
    status.current = "open";
    const media = player.current;
    if (media) {
      media.pause();
      if (media.readyState >= HTMLMediaElement.HAVE_METADATA) media.currentTime = video.checkpointSeconds;
      if (document.fullscreenElement === media) void document.exitFullscreen().catch(() => {});
    }
    setRequested(manual);
    setFocusCheckpoint(manual || document.activeElement === media);
    setOpen(true);
  }

  function checkTime() {
    if (status.current === "pending" && (player.current?.currentTime ?? 0) >= video.checkpointSeconds) {
      openCheckpoint(false);
    }
    if (player.current && !player.current.ended) {
      saveVideoPosition(positionId, player.current.currentTime, status.current === "passed");
    }
  }

  function continueVideo() {
    status.current = "passed";
    setOpen(false);
    setPassed(true);
    const media = player.current;
    if (!media || failed) return;
    if (media.readyState >= HTMLMediaElement.HAVE_METADATA && media.currentTime < video.checkpointSeconds) {
      media.currentTime = video.checkpointSeconds;
    }
    saveVideoPosition(positionId, media.currentTime, true);
    media.focus();
    void media.play().catch(() => {});
  }

  function replayBeforeDecision() {
    const media = player.current;
    status.current = "pending";
    setOpen(false);
    setPassed(false);
    saveVideoPosition(positionId, 0, false);
    if (media) {
      if (media.readyState >= HTMLMediaElement.HAVE_METADATA) media.currentTime = 0;
      media.focus();
      void media.play().catch(() => {});
    }
  }

  return (
    <>
    {practice === "equipment" && <L3EquipmentPractice />}
    <section className="l3-activity" aria-label="Interactive video">
      <h2>{video.title}</h2>
      <p>The walkthrough pauses for a decision. You can use the transcript and open the decision directly.</p>
      <video
        ref={player}
        className="l3-video"
        aria-label={video.title}
        controls
        controlsList="nofullscreen"
        disablePictureInPicture
        disableRemotePlayback
        playsInline
        preload="metadata"
        src={video.src}
        poster={video.poster}
        onLoadedMetadata={() => {
          const media = player.current;
          if (!media) return;
          if (status.current === "open") {
            media.currentTime = video.checkpointSeconds;
            return;
          }
          const saved = positionId ? readVideoPosition(positionId) : undefined;
          if (!saved) return;
          if (saved.checkpointPassed) {
            status.current = "passed";
            setPassed(true);
          }
          const limit = saved.checkpointPassed ? media.duration : video.checkpointSeconds;
          media.currentTime = Math.min(saved.seconds, limit);
        }}
        onTimeUpdate={checkTime}
        onSeeked={checkTime}
        onEnded={() => saveVideoPosition(positionId, 0, false)}
        onPlay={() => { if (status.current === "open") player.current?.pause(); }}
        onError={() => setFailed(true)}
      >
        <track kind="captions" src={video.captions} srcLang="en" label="English" />
      </video>
      <span className="sr-only" role="status">{open && !requested ? "Video paused for a decision" : ""}</span>
      {failed && <p role="status">The video couldn’t load. You can still use the transcript and answer the decision.</p>}
      {open ? (
        <div className="l3-checkpoint">
          <h3>{requested ? "Video decision" : "Video paused for a decision"}</h3>
          {practice === "handoff"
            ? <L3HandoffSimulation onFinish={continueVideo} focusOnOpen={focusCheckpoint} finishLabel={failed ? "Finish decision" : "Continue video"} />
            : <Decision question={checkpoint} nextLabel={failed ? "Finish decision" : "Continue video"} onNext={continueVideo} focusQuestion={focusCheckpoint} />}
          {!failed && <button type="button" className="l3-text-button" onClick={replayBeforeDecision}>Replay from the start</button>}
        </div>
      ) : !passed && (
        <button className="l3-text-button" type="button" onClick={() => openCheckpoint(true)}>Open video decision</button>
      )}
      <details className="l3-transcript">
        <summary>View video transcript</summary>
        {video.transcript.map(({ title, narration }) => <p key={title}><strong>{title}</strong> {narration}</p>)}
      </details>
    </section>
    </>
  );
}

export function L3Refresher({ questions, lessonId }: { questions: L3Question[]; lessonId: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [attempt, setAttempt] = useState<RefresherDraft | null>(null);
  const [draftUnavailable, setDraftUnavailable] = useState(false);
  const [unsaved, setUnsaved] = useState<L3RefresherResult | null>(null);
  const key = refresherKey(lessonId);
  const getSnapshot = useCallback(() => readRefresher(key), [key]);
  const stored = useSyncExternalStore(subscribeRefresher, getSnapshot, () => null);
  const saved = unsaved ?? parseRefresher(stored);
  const draftKey = refresherDraftKey(lessonId);
  const getDraftSnapshot = useCallback(() => readRefresher(draftKey), [draftKey]);
  const storedDraft = useSyncExternalStore(subscribeRefresher, getDraftSnapshot, () => null);
  const draft = showDraft(storedDraft);
  const index = attempt?.results.length ?? 0;
  const currentQuestion = questions.find(({ id }) => id === attempt?.questionIds[index]);
  const question = attempt && currentQuestion ? arrangeAnswers(currentQuestion, attempt.orderSeed) : undefined;

  function showDraft(raw: string | null) {
    if (unsaved) return null;
    const parsed = parseRefresherDraft(raw, questions.map(({ id }) => id));
    return parsed && (!saved?.updatedAt || Date.parse(parsed.updatedAt) >= Date.parse(saved.updatedAt)) ? parsed : null;
  }
  const missed = questions.filter((item) => saved?.missedIds.includes(item.id));
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (showResults) heading.current?.focus();
  }, [showResults]);

  function keepAttempt(next: RefresherDraft) {
    setAttempt(next);
    setDraftUnavailable(!writeRefresherDraft(lessonId, next));
  }

  function start(mode: RefresherDraft["mode"]) {
    const pool = mode === "missed" ? missed : questions;
    setShowResults(false);
    keepAttempt({
      mode,
      questionIds: pool.map(({ id }) => id),
      results: [],
      orderSeed: saved?.attempts ?? 0,
      updatedAt: new Date().toISOString(),
    });
  }

  function answer(correct: boolean) {
    if (!attempt) return;
    const results = [...attempt.results, correct];
    if (results.length < attempt.questionIds.length) {
      keepAttempt({ ...attempt, results, updatedAt: new Date().toISOString() });
      return;
    }

    const score = results.filter(Boolean).length;
    const latest = unsaved ?? parseRefresher(readRefresher(key)) ?? saved;
    const answeredIds = new Set(attempt.questionIds);
    const missedInAttempt = attempt.questionIds.filter((_, position) => !results[position]);
    // A partial retry only updates questions it included. Another tab may have recorded new misses.
    const otherMisses = attempt.mode === "missed" ? (latest?.missedIds ?? []).filter((id) => !answeredIds.has(id)) : [];
    const result = {
      attempts: (latest?.attempts ?? 0) + 1,
      fullScore: attempt.mode === "full" ? score : latest?.fullScore ?? null,
      missedIds: [...otherMisses, ...missedInAttempt],
      lastScore: score,
      lastTotal: results.length,
      updatedAt: new Date().toISOString(),
    };
    setUnsaved(writeRefresher(lessonId, result) ? null : result);
    setAttempt(null);
    setShowResults(true);
  }

  return (
    <section className="l3-activity l3-refresher" aria-label="Section refresher">
      <h2 ref={heading} tabIndex={-1}>{showResults ? "Refresher results" : "Section refresher"}</h2>
      {attempt && question ? (
        <>
          <p className="l3-question-count">Question {index + 1} of {attempt.questionIds.length}</p>
          {draftUnavailable && <p role="status">Browser storage is unavailable. Your place can only be kept while this lesson is open.</p>}
          <progress aria-label="Questions answered" value={index} max={attempt.questionIds.length} />
          <Decision
            key={question.id}
            question={question}
            nextLabel={index + 1 === attempt.questionIds.length ? "See results" : "Next question"}
            onNext={answer}
            focusQuestion
          />
        </>
      ) : (
        <>
          {draft ? (
            <>
              <p>Question {draft.results.length + 1} of {draft.questionIds.length} is ready to resume.</p>
              <button className="button button--acid" type="button" onClick={() => {
                setShowResults(false);
                setAttempt(draft);
              }}>Resume refresher</button>
            </>
          ) : saved ? (
            <>
              <p><strong>{saved.lastScore} of {saved.lastTotal} correct</strong> on your latest attempt.</p>
              {saved.lastTotal !== questions.length && saved.fullScore !== null && <p>Last full refresher: {saved.fullScore} of {questions.length} correct.</p>}
              {unsaved && <p>Browser storage is unavailable. Results can only be kept while this lesson is open.</p>}
              {missed.length > 0 && (
                <details className="l3-transcript" open={showResults}>
                  <summary>Review missed questions ({missed.length})</summary>
                  <ol>
                    {missed.map((item) => <li key={item.id}><strong>{item.prompt}</strong><p>{item.explanation}</p></li>)}
                  </ol>
                </details>
              )}
              <div className="l3-practice-buttons">
                {missed.length > 0 && <button className="button button--acid" type="button" onClick={() => start("missed")}>Retry missed questions</button>}
                <button className="button button--outline" type="button" onClick={() => start("full")}>Retry full refresher</button>
              </div>
            </>
          ) : (
            <>
              <p>{questions.length} questions. Check each answer as you go, then review any missed questions.</p>
              <button className="button button--acid" type="button" onClick={() => start("full")}>Start refresher</button>
            </>
          )}
        </>
      )}
    </section>
  );
}
