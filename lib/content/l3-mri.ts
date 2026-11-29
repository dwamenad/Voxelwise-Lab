import type { Course, LessonBlock } from "@/lib/types";

const tubricResources = "https://liberalarts.temple.edu/tubric/researcher-resources";

function decision(
  id: string,
  question: string,
  options: { text: string; isCorrect?: true; explanation: string }[],
): Extract<LessonBlock, { type: "quiz" }> {
  return {
    type: "quiz",
    id,
    question,
    options: options.map(({ text, isCorrect, explanation }, index) => ({
      id: `${id}-${index + 1}`,
      text,
      isCorrect: isCorrect === true,
      explanation,
    })),
  };
}

export const l3MriCourse: Course = {
  id: "l3-mri",
  slug: "l3-mri-certification-prep",
  catalogNumber: "07",
  title: "L3 MRI Certification Prep",
  shortTitle: "L3 MRI Prep",
  description: "Practice a TUBRIC research MRI session from room setup to archive verification. Watch seven illustrated walkthroughs with decision pauses, then review each lesson with a 20-question refresher.",
  difficulty: "Advanced",
  status: "available",
  duration: "60 min",
  prerequisites: ["Familiarity with TUBRIC Level 2 safety training and subject screening."],
  objectives: [
    "Explain what the L3 operator checks before admitting a participant and starting a scan.",
    "Review coverage in three planes and coordinate a functional run with the L2 task operator.",
    "Recognize when to pause, escalate, or document a deviation.",
    "Verify that the exam reached the approved archive before closing out.",
  ],
  requirements: ["A web browser"],
  neurodeskRequired: false,
  accent: "teal",
  sourceLabs: ["Smith Lab training notes", "Temple University Brain Research & Imaging Center"],
  sourceNote: "This independent practice tutorial accompanies TUBRIC’s supervised training and Level 3 competency test. Use current TUBRIC protocols in the scanner suite. TUBRIC trainer review of the local equipment, wording, scenarios, and competency scope is pending.",
  resources: [
    { id: "l3-facilities", title: "TUBRIC MRI Facilities and Equipment", description: "Temple’s inventory of scanners, coils, stimulus and response hardware, and optional research equipment.", format: "Website", href: "https://liberalarts.temple.edu/tubric/facilities", available: true },
    { id: "l3-prisma-reference", title: "Siemens MAGNETOM Prisma Operator Guide", description: "Manufacturer reference for the table, coil connections, squeeze bulb, and intercom. Follow the instructions for the installed system and software.", format: "PDF", href: "https://content.doclib.siemens-healthineers.com/rest/v1/view?document-id=209063", available: true },
    { id: "l3-stimulus-reference", title: "Stanford Research MRI Timing and Response Examples", description: "Examples of trigger reception, response devices, and stimulus computers in a research MRI suite. Wiring and configuration vary by site.", format: "Website", href: "https://med.stanford.edu/lucasmri/fmri-updates.html", available: true },
    { id: "l3-safety-portal", title: "TUBRIC Researcher Resources", description: "Current access, screening, safety and reporting resources for TUBRIC users.", format: "Website", href: tubricResources, available: true },
    { id: "l3-training-policy", title: "TUBRIC Safety Training and Certification", description: "TUBRIC’s training requirements and competency test for Level 3 scanner operators.", format: "Policy", href: "https://drive.google.com/file/d/1x4Gt40Nebl2Z_yr0mNIEctpT331Kea8K/view?usp=sharing", available: true },
    { id: "l3-emergency-policy", title: "TUBRIC Emergency Procedures", description: "Local procedures for medical and hardware emergencies in the MRI suite.", format: "Policy", href: "https://drive.google.com/file/d/1KJBgf1pAxHhjicyQOx4-GlHuAb0fdmkZ/view?usp=sharing", available: true },
  ],
  modules: [
    {
      id: "l3-preparation",
      number: 1,
      title: "Before the scan",
      lessons: [
        {
          id: "l3-suite-setup",
          slug: "prepare-the-suite",
          number: "1.1",
          title: "Prepare the suite and control room",
          description: "Get the room, study record, and task equipment ready before the participant arrives.",
          durationMinutes: 8,
          objectives: ["Distinguish a working response input from a working scanner trigger.", "Match the mock exam to the intended study and visit."],
          blocks: [
            { type: "text", body: "You are the L3 operator for a mock Smith Lab visit. The L2 is at the task computer. In your room walk-through, account for clean linens and covers, the study’s head coil, approved padding and hearing protection, the display, and the participant communication equipment." },
            { type: "text", body: "In the control room, reconcile the study code, visit, accession, operator, and counterbalance order with the approved study record. Ask the L2 to verify display, response input, and scanner-trigger input separately. The input indicators can help localize a problem, but the task log shows what the software actually recorded." },
            { type: "expected-output", title: "Mock equipment check", output: "Study visit    MATCHED\nTask display   VISIBLE\nResponse input RECEIVED\nScanner trigger UNVERIFIED", explanation: "The response button and the scanner trigger are separate signals, even when the same task computer receives both." },
            decision("l3-trigger-preflight", "The response test passed. What remains before you can call the task ready?", [
              { text: "Mark the trigger as verified because the input light flashed.", explanation: "The flash happened during a response test. It provides no evidence about scanner-trigger reception." },
              { text: "Have the L2 verify the trigger separately using the approved preflight.", isCorrect: true, explanation: "Check that the intended signal reaches the task software and appears in the appropriate test log." },
              { text: "Use the participant’s first button press as the scanner trigger.", explanation: "A button response and the scanner’s timing signal serve different purposes." },
            ]),
          ],
        },
        {
          id: "l3-participant-setup",
          slug: "prepare-the-participant",
          number: "1.2",
          title: "Prepare the participant",
          description: "Practice the room-entry decision and explain how a participant can communicate during the scan.",
          durationMinutes: 8,
          objectives: ["Resolve a screening concern before room entry.", "Check that the participant can signal and communicate before scanning."],
          blocks: [
            { type: "callout", variant: "warning", title: "Screening and room entry", body: "Use TUBRIC’s current subject and visitor screening process. Resolve discrepancies with authorized TUBRIC staff before admitting the participant. The screening form and physical screening are parts of the same local process." },
            decision("l3-screening-hold", "The participant passes physical screening but mentions an implant that hasn’t been evaluated. What do you do?", [
              { text: "Pause room entry and have authorized personnel resolve the implant concern.", isCorrect: true, explanation: "A physical screening result does not establish implant eligibility. The concern needs review under the site’s screening procedure." },
              { text: "Proceed because the physical screening result was clear.", explanation: "That result cannot settle a question about an implant." },
              { text: "Proceed if the participant recalls having an MRI before.", explanation: "A previous scan does not resolve the conditions for this session." },
            ]),
            { type: "text", body: "Once the participant is cleared, talk through the approved hearing protection, positioning, padding, head coil and mirror checks with your trainer. Confirm comfort and a full view of the task display. Explain and test the intercom and squeeze ball before scanning." },
            { type: "concept", title: "Practice the explanation", body: "“We can talk through the intercom and will check in between runs. If you want us to stop or need our attention during a run, squeeze the ball. Let’s test it together now.”" },
          ],
        },
      ],
    },
    {
      id: "l3-acquisition",
      number: 2,
      title: "Acquisition and closeout",
      lessons: [
        {
          id: "l3-scan-planning",
          slug: "plan-the-scan",
          number: "2.1",
          title: "Plan the scan",
          description: "Review a simulated prescription across sagittal, coronal, and axial views.",
          durationMinutes: 8,
          objectives: ["Explain why a centered sagittal view is insufficient.", "Identify prescription problems before moving on to dependent series."],
          blocks: [
            { type: "text", body: "In this mock Smith Lab protocol, the localizer and T1 come before the field map and functional runs. The planning views show the proposed coverage. Review all three planes against the study’s coverage requirements and verify that the intended prescription is applied before proceeding." },
            { type: "expected-output", title: "Mock prescription review", output: "Sagittal  Centered\nCoronal   Lower edge cut off\nAxial     Coverage visible", explanation: "This example summarizes what each view shows. The study calls for whole-brain coverage." },
            decision("l3-three-plane-check", "Would you accept the current prescription?", [
              { text: "Yes. The sagittal view looks centered.", explanation: "The coronal view already shows missing coverage." },
              { text: "Yes. The field map can restore any anatomy outside the prescription.", explanation: "The field map cannot recover anatomy that the acquisition leaves out." },
              { text: "Hold and resolve the coronal coverage issue, then review all three views again.", isCorrect: true, explanation: "Review the full prescription against the approved study geometry before applying it and starting dependent series." },
            ]),
            { type: "callout", variant: "quality-control", title: "Transferred settings still need review", body: "When the study protocol calls for reusing parameters on a later series, verify the destination, geometry, and applied settings. If a coverage problem is found after acquisition, review the affected series with the trainer before deciding what to repeat." },
          ],
        },
        {
          id: "l3-task-handoff",
          slug: "run-a-task-with-the-l2",
          number: "2.2",
          title: "Run a task with the L2",
          description: "Use the Smith Lab ready cue and check that the scanner and task stayed in sync.",
          durationMinutes: 8,
          objectives: ["Recognize the ready cue for this mock protocol.", "Distinguish scanner start, trigger reception, and task onset."],
          blocks: [
            { type: "expected-output", title: "Mock scanner and task displays", output: "L3 console  READY TO CONTINUE\nL2 display  PARTICIPANT INSTRUCTIONS\nTask log    WAITING FOR TRIGGER", explanation: "For this Smith Lab task, the L2 screen showing “remember to keep your head still” is the ready cue." },
            decision("l3-ready-cue", "The console is ready while the participant instructions are still on the L2 screen. What do you do?", [
              { text: "Press Continue because the console is ready.", explanation: "The scanner can be ready before the task is ready to receive its trigger." },
              { text: "Wait for the ready cue and confirm the handoff with the L2.", isCorrect: true, explanation: "Use the task-side cue for this protocol so the scanner and task start together." },
              { text: "Press Continue once the participant says they have finished reading.", explanation: "Finishing the instructions does not confirm the task has reached its trigger-ready state." },
            ]),
            { type: "text", body: "After the handoff, have the L2 check that the task started and that the trigger and responses are recorded as expected. If task onset is missing, pause progression and compare scanner and task evidence before marking the run usable or arranging a repeat." },
          ],
        },
        {
          id: "l3-interruptions",
          slug: "handle-interruptions",
          number: "2.3",
          title: "Handle interruptions and escalation",
          description: "Decide what needs a routine diagnostic check and what needs immediate escalation.",
          durationMinutes: 9,
          objectives: ["Prioritize a participant request to stop.", "Recognize when facility procedures take over from task troubleshooting."],
          blocks: [
            decision("l3-participant-stop", "Mid-run, the participant uses the squeeze ball and asks to get out. How do you respond?", [
              { text: "Let the task finish to preserve the run.", explanation: "The request to stop takes priority over collecting the remaining data." },
              { text: "Ask the L2 to restart the task first.", explanation: "A task restart does not respond to the participant’s request." },
              { text: "Stop the scan, communicate with the participant, and follow the site procedure for safely ending the session.", isCorrect: true, explanation: "Respond promptly to the participant and document the interrupted run after their needs have been addressed." },
            ]),
            { type: "troubleshooting", title: "Task waits even though the scanner has started", body: "Compare the L2 task state, trigger log, and approved trigger routing or mask settings with the expected setup. Confirm separately whether the display and responses work. Escalate an unknown equipment or console fault through the local procedure and document any repeat with the original run status." },
            { type: "callout", variant: "warning", title: "Emergency tabletop review", body: "Use TUBRIC Emergency Procedures from the course resources to rehearse with a trainer. Practice identifying the appropriate procedure for medical distress, smoke or fire, and a person trapped by a magnetic object. Review the site’s response roles, emergency controls, contact methods, and adverse-event reporting together." },
            decision("l3-medical-escalation", "A participant reports chest pain during a run. Which procedure applies?", [
              { text: "Follow TUBRIC’s medical emergency procedure and activate its emergency response.", isCorrect: true, explanation: "TUBRIC classifies chest pain during an MRI as a medical emergency. Use the site response procedure and coordinate with qualified responders." },
              { text: "Treat it as an equipment fault and inspect the console first.", explanation: "The participant’s symptoms need an emergency response. Scanner diagnostics can wait." },
              { text: "Finish the run, then raise it in the post-scan handoff.", explanation: "The symptoms require immediate attention during the session." },
            ]),
            { type: "text", body: "For an unexpected finding on an image, follow TUBRIC’s incidental-findings procedure and notify the designated study lead. During a simulation, practice what you would document and who receives it." },
          ],
        },
        {
          id: "l3-closeout",
          slug: "close-out-the-session",
          number: "2.4",
          title: "Close out the session",
          description: "Verify the archive job, document deviations, and reset the room.",
          durationMinutes: 8,
          objectives: ["Distinguish a submitted archive transfer from a verified transfer.", "Describe what to record and reset before handing over the suite."],
          blocks: [
            { type: "text", body: "When the mock study ends, select the intended exam and approved archive destination. Start the transfer early enough to check its outcome. Document skipped or repeated runs and any protocol deviations, then clean and return the equipment according to the site checklist." },
            { type: "expected-output", title: "Mock archive queue", output: "Exam         TRAINING-042\nDestination  STUDY ARCHIVE\nJob status   QUEUED", explanation: "The queue entry shows a submission. You still need completion and destination verification under the study’s procedure." },
            decision("l3-archive-verification", "Cleanup is done, but the job is still queued. What should the closeout record say?", [
              { text: "Archive pending. Verify delivery and use the study’s escalation process if the job stalls or fails.", isCorrect: true, explanation: "Record the actual state and check the correct exam reached the approved archive before treating delivery as complete." },
              { text: "Archive complete. The correct destination was selected.", explanation: "A selected destination does not establish delivery." },
              { text: "Archive failed. Immediately submit duplicate jobs.", explanation: "A queued job has not yet reported failure. Check status and follow the study’s retry procedure." },
            ]),
          ],
        },
        {
          id: "l3-mock-scan",
          slug: "mock-scan-walkthrough",
          number: "2.5",
          title: "Mock scan walkthrough",
          description: "Take a simulated exam from preflight to handoff and explain the evidence behind each decision.",
          durationMinutes: 11,
          objectives: ["Put the readiness, acquisition, task handoff, and archive decisions in order.", "Explain what evidence would let the session move forward at each checkpoint."],
          blocks: [
            { type: "text", body: "Work through TRAINING-042 with the L2. At each checkpoint, choose your action and explain it aloud before checking your answer." },
            decision("l3-mock-entry", "At preflight, the room is ready and the L2 confirms the task display. A screening item is unresolved. What happens next?", [
              { text: "Begin participant positioning while someone checks the item.", explanation: "Resolve the item before admitting the participant to the magnet room." },
              { text: "Hold room entry and resolve screening under the site procedure.", isCorrect: true, explanation: "Equipment readiness cannot clear a participant for room entry." },
              { text: "Run the localizer and investigate only if it looks unusual.", explanation: "Screening is a prerequisite for entering and scanning." },
            ]),
            decision("l3-mock-coverage", "Screening is complete. After the T1, the prescription looks good in two views but clips the required coverage in the third. The field map is next. What now?", [
              { text: "Resolve coverage and verify the applied prescription before proceeding.", isCorrect: true, explanation: "The third view shows a real gap. Verify all three views and the applicable settings before running dependent series." },
              { text: "Run the field map while adjusting coverage.", explanation: "You would start a dependent series before confirming the intended geometry." },
              { text: "Trust the two views with acceptable coverage.", explanation: "All three views matter for the approved whole-brain prescription in this example." },
            ]),
            decision("l3-mock-trigger", "You confirm the ready cue and start the run. The console shows acquisition, and the L2 reports no task onset. What do you record?", [
              { text: "A valid run, since the scanner acquired images.", explanation: "Acquisition alone cannot establish when or whether the task ran." },
              { text: "A completed task without responses.", explanation: "The evidence does not establish that the task started." },
              { text: "A run with unverified task onset. Pause progression and review the trigger and task logs with the L2.", isCorrect: true, explanation: "Keep the original run status and decide with the team what to repeat based on the evidence." },
            ]),
            decision("l3-mock-archive", "The study ends after an approved repeat. The archive job completed and the correct exam is visible at the approved destination. What belongs in the handoff?", [
              { text: "Verified delivery, the original and repeat run statuses, and any open issues.", isCorrect: true, explanation: "A useful handoff preserves both transfer verification and the acquisition history." },
              { text: "Only the repeat because its task log looks good.", explanation: "The original run and the reason for repeating it are part of the study record." },
              { text: "Only the archive job ID.", explanation: "The ID helps locate the job, but it leaves out delivery verification and the run deviation." },
            ]),
            { type: "summary", points: ["Resolve safety and readiness checks before entering or scanning.", "Verify coverage before dependent series and use task evidence to confirm synchronization.", "Close out with verified delivery and an accurate record of deviations."] },
          ],
        },
      ],
    },
  ],
};
