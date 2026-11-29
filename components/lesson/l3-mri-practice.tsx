"use client";

import { useEffect, useRef, useState } from "react";

const rooms = [
  {
    title: "Magnet room",
    items: [
      { id: "coil", name: "Head coil", clue: "Arch resting at the head end of the scanner table", explanation: "The head coil receives the MR signal. Use the coil specified by the study." },
      { id: "bulb", name: "Squeeze bulb", clue: "Teardrop-shaped handheld device with a thin hose beside the table", explanation: "The participant squeezes this bulb to alert the operator. Verify the alert before scanning." },
    ],
  },
  {
    title: "Control room",
    items: [
      { id: "intercom", name: "Operator intercom", clue: "Upright microphone and speaker base on the left side of the desk", explanation: "The intercom carries speech between the operator and the participant." },
      { id: "response", name: "Response interface", clue: "Wide box with a row of circular ports near the middle of the desk", explanation: "This interface carries participant button presses to the task computer. Confirm that the expected event is recorded by the task software." },
      { id: "trigger", name: "Scanner trigger input", clue: "Small box with a pulse-shaped trace on the right side of the desk", explanation: "This input carries scanner timing to the task computer. Test the timing path separately from participant responses." },
    ],
  },
] as const;

const challenges = [rooms[0].items[1], rooms[0].items[0], rooms[1].items[0], rooms[1].items[2], rooms[1].items[1]];

export function L3EquipmentPractice() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string>();
  const prompt = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  const challenge = challenges[index];
  const room = rooms.find((item) => item.items.some(({ id }) => id === challenge?.id));
  const correct = selected === challenge?.id;

  useEffect(() => {
    if (moved.current) prompt.current?.focus();
  }, [index]);

  useEffect(() => {
    if (correct) nextButton.current?.focus();
  }, [correct]);

  function goToCheck(next: number) {
    moved.current = true;
    setSelected(undefined);
    setIndex(next);
  }

  return (
    <section className="l3-activity l3-equipment" aria-label="Equipment identification practice">
      <h2>Find the equipment</h2>
      {challenge && room ? (
        <>
          <p>{room.title} · {index + 1} of {challenges.length} · Simulated layout</p>
          <h3 ref={prompt} tabIndex={-1}>Locate the {challenge.name.toLowerCase()}.</h3>
          <div className={`l3-room l3-room--${room === rooms[0] ? "magnet" : "control"}`} role="group" aria-label={`${room.title} illustration`}>
            <div className="l3-room-structure" aria-hidden="true" />
            {room.items.map((item) => (
              <button
                type="button"
                className={`l3-hotspot l3-hotspot--${item.id}`}
                key={item.id}
                aria-label={item.clue}
                aria-pressed={selected === item.id}
                disabled={correct}
                onClick={() => setSelected(item.id)}
              >
                <span aria-hidden="true" />
              </button>
            ))}
          </div>
          <details className="l3-transcript">
            <summary>Use equipment descriptions instead</summary>
            <div className="l3-practice-buttons">
              {room.items.map((item) => (
                <button key={item.id} className="button button--outline" type="button" disabled={correct} onClick={() => setSelected(item.id)}>{item.clue}</button>
              ))}
            </div>
          </details>
          {selected && (
            <div className="l3-feedback" role="status">
              <strong>{correct ? challenge.name : "Try another piece of equipment"}</strong>
              <p>{correct ? challenge.explanation : "Look again at the device shape and its position in the room."}</p>
            </div>
          )}
          {correct && (
            <button ref={nextButton} className="button button--acid" type="button" onClick={() => goToCheck(index + 1)}>
              {index + 1 === challenges.length ? "Finish equipment check" : "Next equipment check"}
            </button>
          )}
        </>
      ) : (
        <>
          <h3 ref={prompt} tabIndex={-1}>Equipment check complete</h3>
          <p>You identified all five devices. The walkthrough below explains each system’s role.</p>
          <button className="button button--outline" type="button" onClick={() => goToCheck(0)}>Restart equipment check</button>
        </>
      )}
    </section>
  );
}

const evidence = {
  early: {
    console: "Acquisition started. Images are being collected.",
    task: "Scanner trigger not recorded. Task onset not recorded. The task is waiting for a trigger.",
  },
  aligned: {
    console: "Acquisition started after the L2 confirmed readiness. Images are being collected.",
    task: "Scanner trigger received. Task onset recorded. The task is running.",
  },
};

export function L3HandoffSimulation({ onFinish, finishLabel, focusOnOpen = false }: {
  onFinish: () => void;
  finishLabel: string;
  focusOnOpen?: boolean;
}) {
  const [phase, setPhase] = useState<"instructions" | "ready" | "early" | "aligned">("instructions");
  const [consoleRead, setConsoleRead] = useState(false);
  const [logRead, setLogRead] = useState(false);
  const [diagnosis, setDiagnosis] = useState<"correct" | "incorrect">();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const outcome = phase === "early" || phase === "aligned" ? evidence[phase] : undefined;

  useEffect(() => {
    if (moved.current || focusOnOpen) heading.current?.focus();
  }, [phase, focusOnOpen]);

  function changePhase(next: typeof phase) {
    moved.current = true;
    setPhase(next);
  }

  function restart() {
    setConsoleRead(false);
    setLogRead(false);
    setDiagnosis(undefined);
    changePhase("instructions");
  }

  return (
    <div className="l3-handoff">
      <h4 ref={heading} tabIndex={-1}>{phase === "early" ? "Investigate the run" : phase === "aligned" ? "Verify the handoff" : "Run the scanner and task handoff"}</h4>
      <div className="l3-stations">
        <section aria-label="Simulated acquisition console">
          <strong>L3 acquisition console</strong>
          <p>{outcome ? "Acquiring images" : "Ready to continue"}</p>
        </section>
        <section aria-label="Simulated L2 task screen">
          <strong>L2 task screen</strong>
          <p>{phase === "instructions" ? "Participant instructions" : phase === "ready" ? "Remember to keep your head still · L2 confirms ready" : phase === "early" ? "Waiting for trigger" : "Task running"}</p>
        </section>
      </div>
      {!outcome ? (
        <div className="l3-practice-buttons">
          <button className="button button--acid" type="button" onClick={() => changePhase(phase === "ready" ? "aligned" : "early")}>Start simulated acquisition</button>
          {phase === "instructions" && <button className="button button--outline" type="button" onClick={() => changePhase("ready")}>Wait for the L2 ready cue</button>}
        </div>
      ) : (
        <>
          <div className="l3-practice-buttons">
            <button className="button button--outline" type="button" aria-expanded={consoleRead} onClick={() => setConsoleRead(!consoleRead)}>Inspect acquisition log</button>
            <button className="button button--outline" type="button" aria-expanded={logRead} onClick={() => setLogRead(!logRead)}>Inspect task log</button>
          </div>
          <div className="l3-handoff-logs" aria-live="polite">
            {consoleRead && <p><strong>Acquisition log</strong> {outcome.console}</p>}
            {logRead && <p><strong>Task log</strong> {outcome.task}</p>}
          </div>
          {consoleRead && logRead && phase === "early" && (
            <>
              <p>What do these two records support?</p>
              <div className="l3-practice-buttons">
                <button className="button button--outline" type="button" onClick={() => setDiagnosis("incorrect")}>The task ran because images were acquired</button>
                <button className="button button--outline" type="button" onClick={() => setDiagnosis("correct")}>Images were acquired, but task onset is unverified</button>
              </div>
            </>
          )}
          {diagnosis && (
            <div className="l3-feedback" role="status">
              <p>{diagnosis === "correct" ? "The scanner started while the task was still showing instructions. In this simulation the task missed the timing pulse. Preserve the original run status and confirm readiness before trying again." : "The console confirms image acquisition. Check the task log separately for evidence of a trigger and task onset."}</p>
            </div>
          )}
          {phase === "early" && diagnosis === "correct" && <button className="button button--acid" type="button" onClick={restart}>Retry the handoff</button>}
          {phase === "aligned" && consoleRead && logRead && (
            <>
              <div className="l3-feedback" role="status"><p>The console confirms acquisition and the task log confirms both the trigger and task onset.</p></div>
              <button className="button button--acid" type="button" onClick={onFinish}>{finishLabel}</button>
            </>
          )}
        </>
      )}
    </div>
  );
}
