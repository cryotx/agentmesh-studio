import { useState } from "react";
import {
  Play,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Globe,
  ArrowRight,
  Lock,
  Sparkles,
} from "lucide-react";
import type { CrossSiteStep } from "../types/spec";
import { DEMO_PEERS, SANDBOX_SCENARIOS, buildCrossSiteSteps, type SandboxScenario } from "../lib/peers";

interface Props {
  onInspectPeer: (url: string) => void;
}

const NODE_POS: Record<string, { x: number; y: number; label: string; sub: string; color: string }> = {
  agentmesh_studio: { x: 360, y: 58, label: "AgentMesh Orchestrator", sub: "agentmesh_studio (caller)", color: "#3b82f6" },
  "calendar-sync": { x: 130, y: 215, label: "ChronoSync Calendar", sub: "./demos/calendar-sync/", color: "#8b5cf6" },
  "voyage-planner": { x: 360, y: 235, label: "VoyageGrid Planner", sub: "./demos/voyage-planner/", color: "#0ea5e9" },
  "budget-auditor": { x: 590, y: 215, label: "FinGuard Auditor", sub: "./demos/budget-auditor/", color: "#10b981" },
};

export function CrossSiteSandbox({ onInspectPeer }: Props) {
  const [scenario, setScenario] = useState<SandboxScenario>(SANDBOX_SCENARIOS[0]);
  const [steps, setSteps] = useState<CrossSiteStep[]>([]);
  const [running, setRunning] = useState(false);
  const [activeEdge, setActiveEdge] = useState<{ from: string; to: string } | null>(null);
  const [expandedStep, setExpandedStep] = useState<string | null>("step-4");
  const [requireConsentPrompt, setRequireConsentPrompt] = useState(false);
  const [pendingConsent, setPendingConsent] = useState(false);
  const [confirmedFinal, setConfirmedFinal] = useState(false);

  const executeWorkflow = async () => {
    setPendingConsent(false);
    setConfirmedFinal(false);
    setRunning(true);
    setSteps([]);
    const planned = await buildCrossSiteSteps(scenario);

    for (let i = 0; i < planned.length; i++) {
      const s = planned[i];
      if (NODE_POS[s.from] && NODE_POS[s.to]) {
        setActiveEdge({ from: s.from, to: s.to });
      }
      setSteps((prev) => [...prev, s]);
      setExpandedStep(s.id);
      await new Promise((r) => setTimeout(r, 320));
    }
    setActiveEdge(null);
    setRunning(false);
  };

  const handleRunClick = () => {
    if (requireConsentPrompt) {
      setPendingConsent(true);
    } else {
      void executeWorkflow();
    }
  };

  const handleReset = () => {
    setSteps([]);
    setActiveEdge(null);
    setConfirmedFinal(false);
    setPendingConsent(false);
  };

  const badgeColor = (type: CrossSiteStep["type"]) => {
    if (type === "MANIFEST_FETCH") return "info";
    if (type === "CONSENT_GRANTED" || type === "WORKFLOW_COMPLETE") return "pass";
    if (type === "SLY_DATA_HANDOFF" || type === "CONSENT_IRREVERSIBLE") return "warn";
    return "info";
  };

  return (
    <div>
      {/* Control Bar */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>SCENARIO:</span>
            <select
              className="input"
              value={scenario.id}
              onChange={(e) => {
                const found = SANDBOX_SCENARIOS.find((s) => s.id === e.target.value);
                if (found) {
                  setScenario(found);
                  handleReset();
                }
              }}
              style={{ minWidth: 280 }}
            >
              {SANDBOX_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-muted)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={requireConsentPrompt}
                onChange={(e) => setRequireConsentPrompt(e.target.checked)}
              />
              Interactive §3.2 Consent Gate
            </label>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button className="btn" onClick={handleReset} disabled={running}>
              <RotateCcw size={14} />
              Reset
            </button>
            <button className="btn btn-primary" onClick={handleRunClick} disabled={running}>
              <Play size={14} />
              {running ? "Orchestrating Peers..." : "Run Cross-Site Collaboration"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Animated Cross-Site Mesh + Protocol Trace */}
      <div className="split-grid">
        {/* Left: Live Cross-Site Mesh & Peer Cards */}
        <div style={{ display: "grid", gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Globe size={16} color="#22d3ee" />
                Live Cross-Site Multi-Agent Mesh
              </h2>
              <span className="pill info">3 Standalone Peer Sites</span>
            </div>
            <div className="card-body">
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 12 }}>
                <strong style={{ color: "var(--text)" }}>Goal:</strong> {scenario.prompt}
              </div>

              <div
                style={{
                  background: "radial-gradient(circle at 50% 25%, rgba(6,182,212,0.12), transparent 65%), #050914",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <svg viewBox="0 0 720 295" style={{ width: "100%", height: "auto", display: "block" }}>
                  <defs>
                    <marker id="mesh-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                    </marker>
                  </defs>

                  {/* Static mesh links */}
                  {[
                    ["agentmesh_studio", "calendar-sync"],
                    ["agentmesh_studio", "voyage-planner"],
                    ["agentmesh_studio", "budget-auditor"],
                    ["calendar-sync", "voyage-planner"],
                    ["voyage-planner", "budget-auditor"],
                  ].map(([a, b], idx) => {
                    const p1 = NODE_POS[a];
                    const p2 = NODE_POS[b];
                    const isActive = activeEdge && activeEdge.from === a && activeEdge.to === b;
                    const wasUsed = steps.some((s) => s.from === a && s.to === b);
                    return (
                      <line
                        key={idx}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={isActive ? "#38bdf8" : wasUsed ? "#34d399" : "#334155"}
                        strokeWidth={isActive ? 3 : wasUsed ? 2 : 1.3}
                        className={isActive ? "edge-animated" : undefined}
                        markerEnd={isActive || wasUsed ? "url(#mesh-arrow)" : undefined}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {Object.entries(NODE_POS).map(([id, n]) => {
                    const isLit = activeEdge && (activeEdge.from === id || activeEdge.to === id);
                    const boxW = id === "agentmesh_studio" ? 210 : 178;
                    const boxH = 50;
                    return (
                      <g key={id} transform={`translate(${n.x - boxW / 2}, ${n.y - boxH / 2})`}>
                        <rect
                          width={boxW}
                          height={boxH}
                          rx="10"
                          fill={isLit ? "#172554" : "#0f172a"}
                          stroke={isLit ? "#38bdf8" : n.color}
                          strokeWidth={isLit ? 2.4 : 1.4}
                        />
                        <text x={boxW / 2} y="21" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600">
                          {n.label}
                        </text>
                        <text x={boxW / 2} y="37" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                          {n.sub}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Peer Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 14 }}>
                {DEMO_PEERS.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      borderRadius: 9,
                      padding: 11,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />
                        <span style={{ fontWeight: 600, fontSize: 12.5 }}>{p.shortName}</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{p.role}</div>
                    </div>
                    <button className="btn btn-sm" onClick={() => onInspectPeer(p.url)} style={{ width: "100%" }}>
                      Inspect Spec <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Synthesized Irreversible Confirmation Card */}
          {steps.length === 6 && (
            <div className="card" style={{ borderColor: confirmedFinal ? "rgba(16,185,129,0.45)" : "rgba(245,158,11,0.45)" }}>
              <div className="card-header">
                <h3 className="card-title">
                  {confirmedFinal ? <CheckCircle2 size={16} color="#34d399" /> : <Lock size={16} color="#fbbf24" />}
                  {confirmedFinal ? "Cross-Site Actions Confirmed" : "Visitor Confirmation Required (§3.1 Irreversible Gate)"}
                </h3>
                <span className={`pill ${confirmedFinal ? "pass" : "warn"}`}>
                  {confirmedFinal ? "COMMITTED" : "AWAITING APPROVAL"}
                </span>
              </div>
              <div className="card-body">
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginBottom: 14 }}>
                  <div style={{ background: "var(--bg)", padding: 10, borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>VoyageGrid Itinerary</div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{scenario.destination}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: "#38bdf8" }}>{scenario.bookingRef}</div>
                  </div>
                  <div style={{ background: "var(--bg)", padding: 10, borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>FinGuard Audit</div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#34d399" }}>${scenario.estimatedCostUsd} / ${scenario.budgetCapUsd}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: "#34d399" }}>{scenario.holdCode}</div>
                  </div>
                  <div style={{ background: "var(--bg)", padding: 10, borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>ChronoSync Slot</div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{scenario.dates}</div>
                    <div style={{ fontSize: 11.5, color: "#a78bfa" }}>0 conflicts</div>
                  </div>
                </div>
                {!confirmedFinal && (
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <button className="btn" onClick={handleReset}>Decline</button>
                    <button className="btn btn-emerald" onClick={() => setConfirmedFinal(true)}>
                      <ShieldCheck size={14} />
                      Confirm All 3 Peer Actions
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Protocol Trace Inspector */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Sparkles size={16} color="#a78bfa" />
              Protocol Trace &amp; JSON Payloads
            </h2>
            <span className="pill">{steps.length} / 6 events</span>
          </div>
          <div style={{ maxHeight: 590, overflowY: "auto" }}>
            {steps.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
                Click <strong>Run Cross-Site Collaboration</strong> to watch AgentMesh discover all 3 live peer manifests, negotiate via <code>sly_data</code>, and gate irreversible actions.
              </div>
            ) : (
              steps.map((s) => {
                const open = expandedStep === s.id;
                return (
                  <div key={s.id} style={{ borderBottom: "1px solid var(--border)", padding: "12px 16px" }}>
                    <div
                      onClick={() => setExpandedStep(open ? null : s.id)}
                      style={{ cursor: "pointer", display: "flex", alignItems: "flex-start", gap: 8 }}
                    >
                      <div style={{ marginTop: 2, color: "var(--text-dim)" }}>
                        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 600, fontSize: 13 }}>{s.title}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span className={`pill ${badgeColor(s.type)}`} style={{ fontSize: 10.5, padding: "2px 7px" }}>
                              {s.type}
                            </span>
                            <span className="mono" style={{ fontSize: 11, color: "var(--text-dim)" }}>{s.latencyMs}ms</span>
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{s.summary}</div>
                      </div>
                    </div>
                    {open && (
                      <pre className="code-block" style={{ marginTop: 10, fontSize: 11.5 }}>
                        {JSON.stringify(s.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Optional Interactive Origin Consent Modal (§3.2) */}
      {pendingConsent && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: 20,
          }}
        >
          <div className="card" style={{ maxWidth: 520, width: "100%" }}>
            <div className="card-header">
              <h3 className="card-title">
                <ShieldCheck size={16} color="#fbbf24" />
                Cross-Site Origin Consent (§3.2)
              </h3>
            </div>
            <div className="card-body">
              <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--text-muted)" }}>
                <strong>AgentMesh Orchestrator</strong> wants to fetch manifests and invoke peer agent networks at:
              </p>
              <ul className="mono" style={{ fontSize: 12, color: "#93c5fd", margin: "0 0 14px", paddingLeft: 18 }}>
                {DEMO_PEERS.map((p) => (
                  <li key={p.id}>{p.url} ({p.network})</li>
                ))}
              </ul>
              <p style={{ margin: "0 0 16px", fontSize: 12, color: "#34d399" }}>
                Your LLM API key is never sent to peer sites; peers execute locally in your browser runtime.
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button className="btn" onClick={() => setPendingConsent(false)}>Deny</button>
                <button className="btn btn-primary" onClick={() => void executeWorkflow()}>Approve Contact</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
