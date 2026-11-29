import { AbsoluteFill, Audio, Composition, Series, interpolate, registerRoot, staticFile, useCurrentFrame } from "remotion";
import { mono, sans } from "./components/visuals";

const ink = "#102823";
const mint = "#bde9d7";
const green = "#14745b";
const paper = "#f4f6f0";

type Scene = {
  title: string;
  visual: string;
  items: [string, string][];
  frames: number;
  audio: string;
};

type Walkthrough = { title: string; scenes: Scene[] };

function ScannerDiagram() {
  return (
    <div aria-hidden style={{ height: 248, width: 395, position: "relative", alignSelf: "center", overflow: "hidden", background: "#dce8e2", borderRadius: 14 }}>
      <div style={{ position: "absolute", width: 211, height: 209, top: 19, left: 24, background: "#fcfdfb", border: "3px solid #8ca9a0", borderRadius: "45% 45% 24% 24%" }} />
      <div style={{ position: "absolute", width: 121, height: 121, top: 51, left: 72, borderRadius: "50%", background: "#24443e", border: "13px solid #adc4ba", boxShadow: "inset -12px 0 #345b51" }} />
      <div style={{ position: "absolute", width: 238, height: 24, left: 107, top: 145, transform: "skewX(-22deg)", borderRadius: 7, border: "2px solid #54756b", background: "#7c9c90" }} />
      <div style={{ position: "absolute", width: 106, height: 45, left: 218, top: 169, borderRadius: "0 0 14px 14px", background: "#fcfdfb", border: "2px solid #8ca9a0" }} />
      <div style={{ position: "absolute", width: 32, height: 30, left: 124, top: 125, borderRadius: "50% 50% 0 0", border: "6px solid #cfebdd", borderBottom: 0 }} />
      <div style={{ position: "absolute", width: 350, height: 2, left: 22, top: 230, background: "#a5bcb2" }} />
    </div>
  );
}

function ConsoleDiagram() {
  return (
    <div aria-hidden style={{ height: 250, width: 422, position: "relative", overflow: "hidden", background: "#dce8e2", borderRadius: 14, padding: 20 }}>
      <div style={{ height: 103, margin: "0 35px", border: "6px solid #839f93", borderRadius: 10, background: "#b4d2c7", display: "grid", placeItems: "start center" }}>
        <div style={{ width: 109, height: 71, marginTop: 8, border: "12px solid #e8f3ee", borderRadius: "40% 40% 23% 23%", background: "#547b70" }} />
      </div>
      <div style={{ position: "absolute", left: 35, right: 35, top: 85, display: "flex", gap: 22, alignItems: "end" }}>
        {["Scan", "Task"].map((label, index) => (
          <div key={label} style={{ flex: 1 }}>
            <div style={{ border: "7px solid #274a40", borderRadius: 8, height: 79, background: index === 0 ? "#315d4e" : "#16342c", color: mint, display: "grid", placeItems: "center", fontFamily: mono, fontWeight: 700, fontSize: 17 }}>{label}</div>
            <div style={{ width: 33, height: 14, margin: "auto", background: "#274a40", borderRadius: "0 0 5px 5px" }} />
            <div style={{ margin: "5px auto", width: 91, height: 9, borderRadius: 4, background: "#819f93" }} />
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 198, left: 14, right: 14, height: 8, background: "#719385", borderRadius: 4 }} />
      <div style={{ position: "absolute", top: 208, right: 34, width: 95, height: 21, borderRadius: 4, background: "#274a40", color: mint, textAlign: "center", fontFamily: mono, fontSize: 12 }}>●  ●  ○</div>
    </div>
  );
}

function PlanningPlanes({ items }: { items: Scene["items"] }) {
  return (
    <div style={{ display: "flex", gap: 16 }}>
      {items.map(([label, state], index) => {
        const clipped = state.includes("clipped");
        return (
          <div key={label} style={{ flex: 1, background: "#172e28", color: paper, borderRadius: 10, padding: 14 }}>
            <strong style={{ fontSize: 19 }}>{label}</strong>
            <div style={{ height: 148, position: "relative", display: "grid", placeItems: "center" }}>
              <div style={{ width: index === 0 ? 109 : 128, height: index === 2 ? 97 : 106, borderRadius: index === 0 ? "48% 54% 59% 43%" : "48% 48% 42% 42%", background: "repeating-radial-gradient(ellipse at 50% 45%, #80998f 0px, #81988f 7px, #6e867d 10px, #97aaa2 16px)", opacity: .8 }} />
              <div style={{ position: "absolute", top: 10, bottom: clipped ? 47 : 10, left: "18%", right: "18%", border: `2px solid ${clipped ? "#ffbf83" : "#a9eaca"}` }} />
            </div>
            <div style={{ color: clipped ? "#ffcf9f" : mint, fontSize: 16 }}>{state}</div>
          </div>
        );
      })}
    </div>
  );
}

function SceneVisual({ scene }: { scene: Scene }) {
  const frame = useCurrentFrame();
  const isFlow = scene.visual === "flow";
  const isSignals = scene.visual === "signals";
  const isRoom = scene.visual === "room";
  const isConsole = scene.visual === "control-room";
  if (scene.visual === "planes") return <PlanningPlanes items={scene.items} />;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: isRoom || isConsole ? 25 : 16 }}>
      {isRoom && <ScannerDiagram />}
      {isConsole && <ConsoleDiagram />}
      <div style={{ flex: 1, display: "grid", gap: 12, gridTemplateColumns: isSignals ? "1fr 1fr" : isFlow ? "repeat(3, 1fr)" : "1fr" }}>
        {scene.items.map(([label, detail], index) => {
          const enter = interpolate(frame, [index * 8, 10 + index * 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div key={label} style={{ opacity: enter, transform: `translateY(${(1 - enter) * 9}px)`, background: isSignals ? "#193c33" : "#ffffff", color: isSignals ? paper : ink, border: isSignals ? "1px solid #285749" : "1px solid #c9dcd1", minHeight: isFlow ? 133 : 48, borderRadius: 10, padding: isFlow ? 19 : "10px 15px" }}>
              <div style={{ fontSize: isFlow ? 22 : 19, fontWeight: 740, marginBottom: 3 }}>
                {isFlow && <span style={{ color: green, marginRight: 10, fontFamily: mono, fontSize: 14 }}>0{index + 1}</span>}
                {label}
              </div>
              <div style={{ fontSize: 16, lineHeight: 1.25, color: isSignals ? mint : "#416055" }}>{detail}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function L3Walkthrough({ title, scenes }: Walkthrough) {
  return (
    <AbsoluteFill style={{ background: paper, color: ink, fontFamily: sans }}>
      <Series>
        {scenes.map((scene, index) => (
          <Series.Sequence key={scene.title} durationInFrames={scene.frames}>
            <AbsoluteFill style={{ padding: "28px 40px 60px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: green, fontFamily: mono, fontSize: 13, fontWeight: 700, letterSpacing: 1 }}>
                <span>VOXELWISE LAB / MRI OPERATOR PRACTICE</span>
                <span>MOCK WORKFLOW</span>
              </div>
              <div style={{ marginTop: 24, fontSize: 16, color: green, fontWeight: 700 }}>{title}</div>
              <div style={{ fontSize: 43, fontWeight: 800, margin: "4px 0 22px", letterSpacing: -1.6, lineHeight: 1 }}>{scene.title}</div>
              <SceneVisual scene={scene} />
              <div style={{ position: "absolute", bottom: 53, left: 40, right: 40, display: "flex", gap: 5 }}>
                {scenes.map((item, step) => <div key={item.title} style={{ height: 4, flex: 1, background: step <= index ? green : "#d3ded5" }} />)}
              </div>
              <Audio src={staticFile(scene.audio)} />
            </AbsoluteFill>
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition
    id="L3MriWalkthrough"
    component={L3Walkthrough}
    defaultProps={{ title: "MRI operator practice", scenes: [] }}
    width={960}
    height={540}
    fps={20}
    durationInFrames={20}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(20, props.scenes.reduce((sum, scene) => sum + scene.frames, 0)) })}
  />
));
