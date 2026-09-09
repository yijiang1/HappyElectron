import React, { useState, useRef, useEffect, useCallback } from "react";

// ============================================================
// CROSS SECTION — an Angry-Birds-style scattering game.
// Set beam energy + impact parameter, fire one electron,
// watch a live integration of the Coulomb deflection, and
// (in later levels) Bethe-like 1/v² energy loss in the
// electron cloud. Land on the target detector to win.
// World scale: 1 px = 1 pm. Angles exaggerated vs a real
// STEM for playability.
// ============================================================

const W = 960, H = 540;
const CX = 480, CY = 270;          // scene center (atom centroid)
const RING_R = 236;                // detector ring radius (visual + marker)
const A_CONST = 8000;              // Coulomb strength (tuned for gameplay)
const SOFT2 = 16;                  // softening (px²) to tame the singularity
const V0 = 300;                    // px/s at 100 keV
const LOSS_C = 0.35;               // inelastic loss coefficient
const ABSORB_EV = 60;              // total loss at which the electron is stopped
const DT = 0.002;                  // substep (s)
const SUBSTEPS = 9;                // substeps per frame

// Electron cloud: shell-peaked density (outer electrons do the
// inelastic work), rho(r) = exp(-((r-70)/40)^2), drawn to ~150 px.
const cloudRho = (r) => Math.exp(-(((r - 70) / 40) ** 2));

const LEVELS = [
  {
    name: "1 · Graze",
    brief: "Send the electron nearly straight through the gold atom and into the bright-field cone.",
    goalText: "Exit angle under 8°",
    atoms: [{ x: CX, y: CY, Z: 79, cloud: false }],
    arc: [0, 8], lossWin: null, par: 2,
    check: (th) => th < 8,
    winNote: "A distant pass barely feels the nucleus — most electrons in a real microscope do exactly this.",
  },
  {
    name: "2 · The annulus",
    brief: "Hit the high-angle ring. You'll need to pass closer to the nucleus — or slow the beam down.",
    goalText: "Exit angle 25–65°",
    atoms: [{ x: CX, y: CY, Z: 79, cloud: false }],
    arc: [25, 65], lossWin: null, par: 3,
    check: (th) => th >= 25 && th <= 65,
    winNote: "Deflection grows as you shrink the impact parameter or the energy — that trade-off is Rutherford's formula.",
  },
  {
    name: "3 · Tissue paper",
    brief: "1911: Rutherford saw electrons' cousins bounce nearly straight back. Recreate the shot that revealed the nucleus.",
    goalText: "Exit angle over 120°",
    atoms: [{ x: CX, y: CY, Z: 79, cloud: false }],
    arc: [120, 180], lossWin: null, par: 4,
    check: (th) => th > 120,
    winNote: "Only a near-direct hit on a tiny, concentrated charge can turn a particle around. That rare event is how the nucleus was discovered.",
  },
  {
    name: "4 · Two atoms",
    brief: "A column of two gold atoms. Thread a path that lands in the dark-field window.",
    goalText: "Exit angle 12–30°",
    atoms: [
      { x: CX, y: CY - 80, Z: 79, cloud: false },
      { x: CX, y: CY + 80, Z: 79, cloud: false },
    ],
    arc: [12, 30], lossWin: null, par: 4,
    check: (th) => th >= 12 && th <= 30,
    winNote: "On the exact midline the two pulls cancel — real crystals channel electrons along columns this way.",
  },
  {
    name: "5 · The toll road",
    brief: "The atom now wears its electron cloud. Skim it: lose some energy to the cloud, but stay on-axis for the spectrometer.",
    goalText: "Exit under 6° AND lose 15–35 eV",
    atoms: [{ x: CX, y: CY, Z: 79, cloud: true }],
    arc: [0, 6], lossWin: [15, 35], par: 4,
    check: (th, loss) => th < 6 && loss >= 15 && loss <= 35,
    winNote: "Inelastic scattering: small deflection, real energy cost. The spectrometer reads that cost — it's a chemical fingerprint.",
  },
  {
    name: "6 · Clean ricochet",
    brief: "Hit the high-angle ring almost without paying the cloud. Hint: fast electrons spend less time in the toll zone.",
    goalText: "Exit 25–65° AND lose under 10 eV",
    atoms: [{ x: CX, y: CY, Z: 79, cloud: true }],
    arc: [25, 65], lossWin: [0, 10], par: 5,
    check: (th, loss) => th >= 25 && th <= 65 && loss < 10,
    winNote: "Elastic scattering: violent deflection off the nucleus, energy intact. Loss per path shrinks like 1/v² — speed buys purity.",
  },
];

const DETECTOR_BANDS = [
  { a0: 0, a1: 10, label: "BF" },
  { a0: 10, a1: 25, label: "ADF" },
  { a0: 25, a1: 65, label: "HAADF" },
  { a0: 120, a1: 180, label: "BSD" },
];

const d2r = (d) => (d * Math.PI) / 180;

export default function CrossSection() {
  const [level, setLevel] = useState(0);
  const [energy, setEnergy] = useState(100);   // keV
  const [impact, setImpact] = useState(-60);   // pm (screen y-offset from axis)
  const [firing, setFiring] = useState(false);
  const [result, setResult] = useState(null);  // {theta, loss, hit, absorbed, band}
  const [attempts, setAttempts] = useState(Array(LEVELS.length).fill(0));
  const [won, setWon] = useState(Array(LEVELS.length).fill(false));

  const canvasRef = useRef(null);
  const simRef = useRef({ trail: [], prevTrails: [], marker: null });
  const rafRef = useRef(null);
  const liveRef = useRef({ energy, impact, level });
  liveRef.current = { energy, impact, level };

  const cfg = LEVELS[level];

  // ---------- drawing ----------
  const draw = useCallback((state) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    const { level: lv, impact: b } = liveRef.current;
    const L = LEVELS[lv];

    // chamber
    g.fillStyle = "#0A1017";
    g.fillRect(0, 0, W, H);
    // faint vacuum grid
    g.strokeStyle = "rgba(120,150,170,0.05)";
    g.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

    // optical axis
    g.setLineDash([2, 6]);
    g.strokeStyle = "rgba(160,190,210,0.18)";
    g.beginPath(); g.moveTo(0, CY); g.lineTo(W, CY); g.stroke();
    g.setLineDash([]);

    // detector ring bands
    for (const band of DETECTOR_BANDS) {
      const isTarget = band.a1 > L.arc[0] && band.a0 < L.arc[1] &&
        !(L.arc[0] === 0 && band.a0 >= 10); // rough: highlight handled below anyway
      g.strokeStyle = "rgba(90,115,130,0.35)";
      g.lineWidth = 10;
      for (const s of [1, -1]) {
        g.beginPath();
        g.arc(CX, CY, RING_R, s * d2r(band.a0), s * d2r(band.a1), s < 0);
        g.stroke();
      }
      // labels
      const mid = d2r((band.a0 + band.a1) / 2);
      g.fillStyle = "rgba(150,175,190,0.55)";
      g.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
      g.textAlign = "left";
      const lx = CX + (RING_R + 18) * Math.cos(mid);
      const ly = CY - (RING_R + 18) * Math.sin(mid);
      g.fillText(band.label, lx - 12, ly + 4);
    }
    // target arc (amber, both mirror halves)
    g.strokeStyle = "#FFD24D";
    g.shadowColor = "#FFD24D";
    g.shadowBlur = 12;
    g.lineWidth = 10;
    const [ta, tb] = L.arc;
    for (const s of [1, -1]) {
      g.beginPath();
      g.arc(CX, CY, RING_R, s * d2r(Math.max(ta, 0.5)), s * d2r(tb), s < 0);
      g.stroke();
      if (ta === 0) { // include the tip of the forward cone
        g.beginPath();
        g.arc(CX, CY, RING_R, -d2r(tb), d2r(tb), false);
        g.stroke();
        break;
      }
    }
    g.shadowBlur = 0;

    // atoms
    for (const a of L.atoms) {
      if (a.cloud) {
        const grad = g.createRadialGradient(a.x, a.y, 20, a.x, a.y, 150);
        grad.addColorStop(0, "rgba(60,110,170,0.05)");
        grad.addColorStop(0.45, "rgba(70,125,190,0.22)");
        grad.addColorStop(0.75, "rgba(60,110,170,0.10)");
        grad.addColorStop(1, "rgba(60,110,170,0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(a.x, a.y, 150, 0, Math.PI * 2); g.fill();
      }
      g.shadowColor = "#E8B84B"; g.shadowBlur = 14;
      g.fillStyle = "#E8B84B";
      g.beginPath(); g.arc(a.x, a.y, 6, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(232,184,75,0.4)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(a.x, a.y, 10, 0, Math.PI * 2); g.stroke();
    }

    // gun + aim guide
    const gy = CY + b;
    g.fillStyle = "#25313B";
    g.fillRect(6, gy - 12, 26, 24);
    g.fillStyle = "#7DF9C6";
    g.fillRect(28, gy - 3, 8, 6);
    g.setLineDash([4, 7]);
    g.strokeStyle = "rgba(125,249,198,0.25)";
    g.beginPath(); g.moveTo(36, gy); g.lineTo(W, gy); g.stroke();
    g.setLineDash([]);
    // impact-parameter bracket
    g.strokeStyle = "rgba(125,249,198,0.35)";
    g.beginPath(); g.moveTo(64, CY); g.lineTo(64, gy); g.stroke();
    g.fillStyle = "rgba(125,249,198,0.7)";
    g.font = "11px ui-monospace, Menlo, monospace";
    g.fillText(`b = ${Math.abs(b)} pm`, 70, (CY + gy) / 2 + 4);

    // ghost trails
    const sim = simRef.current;
    sim.prevTrails.forEach((t, i) => {
      const alpha = 0.10 + 0.08 * i;
      g.strokeStyle = `rgba(125,249,198,${alpha})`;
      g.lineWidth = 1.5;
      g.beginPath();
      t.forEach((p, j) => (j ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
    });

    // live trail
    if (sim.trail.length > 1) {
      g.strokeStyle = "rgba(125,249,198,0.9)";
      g.shadowColor = "#7DF9C6"; g.shadowBlur = 6;
      g.lineWidth = 2;
      g.beginPath();
      sim.trail.forEach((p, j) => (j ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
      g.shadowBlur = 0;
      // the electron itself
      const head = sim.trail[sim.trail.length - 1];
      const dim = Math.max(0.25, 1 - (state?.loss ?? 0) / ABSORB_EV);
      g.fillStyle = `rgba(207,255,240,${dim})`;
      g.shadowColor = "#CFFFF0"; g.shadowBlur = 16 * dim;
      g.beginPath(); g.arc(head.x, head.y, 5, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
    }

    // exit marker
    if (sim.marker) {
      g.fillStyle = sim.marker.hit ? "#FFD24D" : "#E06A50";
      g.shadowColor = g.fillStyle; g.shadowBlur = 10;
      g.beginPath(); g.arc(sim.marker.x, sim.marker.y, 6, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
    }
  }, []);

  // redraw on any UI change while idle
  useEffect(() => { if (!firing) draw(null); }, [energy, impact, level, result, firing, draw]);
  useEffect(() => { draw(null); }, [draw]);

  // ---------- simulation ----------
  const fire = () => {
    if (firing) return;
    const L = LEVELS[level];
    const sim = simRef.current;
    sim.marker = null;
    sim.trail = [];
    const speed = V0 * Math.sqrt(energy / 100);
    let px = 36, py = CY + impact;
    let vx = speed, vy = 0;
    let loss = 0, steps = 0, absorbed = false;

    setFiring(true);
    setResult(null);
    setAttempts((a) => a.map((n, i) => (i === level ? n + 1 : n)));

    const stepFrame = () => {
      for (let s = 0; s < SUBSTEPS; s++) {
        // forces
        let ax = 0, ay = 0;
        for (const at of L.atoms) {
          const dx = at.x - px, dy = at.y - py;
          const r2 = dx * dx + dy * dy + SOFT2;
          const r = Math.sqrt(r2);
          const f = (A_CONST * at.Z) / r2; // attractive
          ax += (f * dx) / r; ay += (f * dy) / r;
          // inelastic toll
          if (at.cloud) {
            const rr = Math.sqrt(dx * dx + dy * dy);
            if (rr < 160) {
              const v = Math.hypot(vx, vy);
              const ds = v * DT;
              loss += (LOSS_C * cloudRho(rr) * ds) / (energy / 100);
            }
          }
        }
        vx += ax * DT; vy += ay * DT;
        px += vx * DT; py += vy * DT;
        steps++;
        if (loss >= ABSORB_EV) { absorbed = true; break; }
        if (px < -30 || px > W + 30 || py < -30 || py > H + 30) break;
        if (steps > 60000) { absorbed = true; break; }
      }
      sim.trail.push({ x: px, y: py });
      draw({ loss });

      const out = px < -30 || px > W + 30 || py < -30 || py > H + 30;
      if (out || absorbed) {
        finish(absorbed, vx, vy, loss);
        return;
      }
      rafRef.current = requestAnimationFrame(stepFrame);
    };

    const finish = (abs, fvx, fvy, floss) => {
      const theta = Math.abs((Math.atan2(-fvy, fvx) * 180) / Math.PI);
      const lossR = Math.round(floss * 10) / 10;
      const hit = !abs && L.check(theta, lossR);
      const band = abs ? "absorbed" :
        DETECTOR_BANDS.find((b) => theta >= b.a0 && theta <= b.a1)?.label ?? "gap";
      // exit marker on the ring
      if (!abs) {
        const sgn = Math.atan2(-fvy, fvx) >= 0 ? 1 : -1;
        sim.marker = {
          x: CX + RING_R * Math.cos(d2r(theta)),
          y: CY - sgn * RING_R * Math.sin(d2r(theta)),
          hit,
        };
      }
      sim.prevTrails = [...sim.prevTrails.slice(-3), sim.trail.slice()];
      setResult({ theta: Math.round(theta * 10) / 10, loss: lossR, hit, absorbed: abs, band });
      if (hit) setWon((w) => w.map((v, i) => (i === level ? true : v)));
      setFiring(false);
      draw({ loss: floss });
    };

    rafRef.current = requestAnimationFrame(stepFrame);
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const selectLevel = (i) => {
    cancelAnimationFrame(rafRef.current);
    simRef.current = { trail: [], prevTrails: [], marker: null };
    setFiring(false);
    setResult(null);
    setLevel(i);
  };

  // ---------- UI ----------
  const putty = {
    background: "#D9D4C7",
    color: "#2A2A26",
    fontFamily: "'Avenir Next','Futura','Trebuchet MS',Verdana,sans-serif",
  };
  const engraved = { borderTop: "1px solid #f0ece1", borderBottom: "1px solid #b7b1a2" };

  return (
    <div style={{ ...putty, minHeight: "100vh", padding: "0 0 24px" }}>
      {/* header plate */}
      <div style={{ padding: "14px 22px 10px", display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
        <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: "0.02em" }}>Cross Section</div>
        <div style={{ fontSize: 12.5, opacity: 0.75 }}>
          one electron per shot · Coulomb deflection integrated live · cloud toll ∝ 1/v²
        </div>
      </div>

      {/* viewport */}
      <div style={{ margin: "0 14px", borderRadius: 10, overflow: "hidden", border: "3px solid #3b3f42", boxShadow: "inset 0 0 40px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.25)" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ width: "100%", display: "block", background: "#0A1017" }} />
      </div>

      {/* control panel */}
      <div style={{ margin: "14px 14px 0", display: "grid", gridTemplateColumns: "minmax(220px,1.1fr) minmax(240px,1.4fr) minmax(200px,1fr)", gap: 14 }}>
        {/* mission card */}
        <div style={{ ...engraved, padding: "12px 14px", background: "#E4DFD3", borderRadius: 8 }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
            {LEVELS.map((l, i) => (
              <button key={i} onClick={() => selectLevel(i)}
                style={{
                  width: 30, height: 30, borderRadius: 15, border: "1px solid #9a948566",
                  background: i === level ? "#2A2A26" : won[i] ? "#7DA87B" : "#cfc9ba",
                  color: i === level || won[i] ? "#F4F1E8" : "#2A2A26",
                  fontWeight: 700, cursor: "pointer", fontSize: 13,
                }}>
                {won[i] && i !== level ? "✓" : i + 1}
              </button>
            ))}
          </div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{cfg.name}</div>
          <div style={{ fontSize: 13, lineHeight: 1.45, margin: "4px 0 8px" }}>{cfg.brief}</div>
          <div style={{ fontSize: 12.5, padding: "6px 9px", background: "#FFF7DF", border: "1px solid #E5C96E", borderRadius: 6 }}>
            Goal: {cfg.goalText} · Par {cfg.par} shots
          </div>
        </div>

        {/* sliders */}
        <div style={{ ...engraved, padding: "12px 16px", background: "#E4DFD3", borderRadius: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600 }}>
            <span>Beam energy</span>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace" }}>{energy} keV</span>
          </div>
          <input type="range" min={20} max={300} step={5} value={energy}
            disabled={firing}
            onChange={(e) => setEnergy(+e.target.value)}
            style={{ width: "100%", accentColor: "#2A2A26" }} />
          <div style={{ fontSize: 11.5, opacity: 0.7, marginBottom: 10 }}>
            fast = stiff & hard to bend, pays less toll · slow = bends easily
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600 }}>
            <span>Impact parameter</span>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace" }}>{impact > 0 ? "+" : ""}{impact} pm</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button disabled={firing} onClick={() => setImpact((v) => Math.max(-150, v - 1))}
              style={{ border: "1px solid #9a9485", background: "#cfc9ba", borderRadius: 5, cursor: "pointer", padding: "2px 8px" }}>–</button>
            <input type="range" min={-150} max={150} step={1} value={impact}
              disabled={firing}
              onChange={(e) => setImpact(+e.target.value)}
              style={{ flex: 1, accentColor: "#2A2A26" }} />
            <button disabled={firing} onClick={() => setImpact((v) => Math.min(150, v + 1))}
              style={{ border: "1px solid #9a9485", background: "#cfc9ba", borderRadius: 5, cursor: "pointer", padding: "2px 8px" }}>+</button>
          </div>
          <div style={{ fontSize: 11.5, opacity: 0.7 }}>
            how far off-axis you aim (0 = dead center)
          </div>
        </div>

        {/* fire + readout */}
        <div style={{ ...engraved, padding: "12px 14px", background: "#E4DFD3", borderRadius: 8, display: "flex", flexDirection: "column", gap: 10 }}>
          <button onClick={fire} disabled={firing}
            style={{
              padding: "13px 0", borderRadius: 8, border: "2px solid #8d2f1d",
              background: firing ? "#a5573f" : "#C8452C", color: "#FFF3EC",
              fontSize: 16, fontWeight: 800, letterSpacing: "0.06em", cursor: firing ? "wait" : "pointer",
              boxShadow: firing ? "none" : "0 2px 0 #8d2f1d",
            }}>
            {firing ? "IN FLIGHT…" : "FIRE ELECTRON"}
          </button>
          <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13, background: "#1B2229", color: "#9FE8CB", borderRadius: 6, padding: "9px 11px", minHeight: 74, lineHeight: 1.6 }}>
            {result ? (
              result.absorbed ? (
                <>STOPPED IN SPECIMEN<br />energy loss maxed — try more keV<br />or a wider pass</>
              ) : (
                <>
                  angle&nbsp;&nbsp;{result.theta}°&nbsp;&nbsp;→ {result.band}<br />
                  loss&nbsp;&nbsp;&nbsp;{result.loss} eV<br />
                  {result.hit ? "◉ DETECTED — level clear" : "○ missed the target window"}
                </>
              )
            ) : (
              <>angle&nbsp;&nbsp;—<br />loss&nbsp;&nbsp;&nbsp;—<br />shots this level: {attempts[level]}</>
            )}
          </div>
          {result?.hit && (
            <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>
              {cfg.winNote}{" "}
              {level < LEVELS.length - 1 && (
                <button onClick={() => selectLevel(level + 1)}
                  style={{ marginLeft: 4, border: "1px solid #2A2A26", background: "#2A2A26", color: "#F4F1E8", borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontWeight: 700 }}>
                  Next level
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div style={{ margin: "10px 18px 0", fontSize: 11.5, opacity: 0.65, lineHeight: 1.5 }}>
        Under the hood: leapfrog integration of attractive Coulomb forces (softened at the core); the blue haze is a shell-peaked
        electron cloud where the beam bleeds energy at a Bethe-like rate ∝ density / v². Elastic shots keep their eV; inelastic shots pay.
        Scale 1 px = 1 pm; angles are exaggerated relative to a real STEM (where HAADF sits at ~50–200 mrad).
      </div>
    </div>
  );
}
