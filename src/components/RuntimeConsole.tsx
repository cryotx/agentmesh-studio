import { useEffect, useRef, useState } from "react";
import { Terminal, Cpu, Zap, ShieldAlert, Play, CheckCircle2 } from "lucide-react";

interface DemoMessage {
  id: string;
  role: "user" | "agent";
  text: string;
  toolName?: string;
  toolResult?: unknown;
}

const ZERO_KEY_PROMPTS = [
  {
    label: "Audit This Site (Stage 1)",
    query: "Run Stage-1 conformance validation on AgentMesh Studio itself (./).",
    action: "validate_conformance",
    args: { siteUrl: "./" },
  },
  {
    label: "Inspect VoyageGrid Peer",
    query: "Inspect ./demos/voyage-planner/ manifest and list its agents and grounded tools.",
    action: "inspect_manifest",
    args: { siteUrl: "./demos/voyage-planner/" },
  },
  {
    label: "List Sandbox Peers",
    query: "Which standalone Open Agentic Websites are available in the sandbox?",
    action: "list_demo_peers",
    args: {},
  },
  {
    label: "Run 3-Site Trip Demo",
    query: "Run cross-site collaboration for Lisbon under $1,800.",
    action: "run_cross_site_demo",
    args: { destination: "Lisbon", budgetUsd: 1800 },
  },
  {
    label: "Reset Workspace (Irreversible)",
    query: "Reset the sandbox workspace state.",
    action: "reset_sandbox_state",
    args: { reason: "Zero-Key Demo confirmation test" },
    irreversible: true,
  },
];

export function RuntimeConsole() {
  const bootedRef = useRef(false);
  const [runtimeStatus, setRuntimeStatus] = useState("Booting official Open Agentic Web browser runtime...");
  const [demoMessages, setDemoMessages] = useState<DemoMessage[]>([
    {
      id: "welcome",
      role: "agent",
      text: "Zero-Key Instant Demo Mode is ready. Click any prompt below to execute AgentMesh Studio's real grounded site-actions.js tools locally without needing an API key.",
    },
  ]);
  const [pendingIrreversible, setPendingIrreversible] = useState<{
    action: string;
    args: Record<string, unknown>;
    query: string;
  } | null>(null);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;

    const bootOfficialRuntime = async () => {
      try {
        const siteBase = new URL("./", window.location.href).href;
        const runtimeUrl = new URL("runtime/index.js", siteBase).href;
        const dynamicImport = new Function("u", "return import(u)") as (u: string) => Promise<{
          boot: (selector: string, opts: { originUrl: string; sandboxWorkerUrl: string }) => Promise<{ engine: unknown }>;
        }>;
        const { boot } = await dynamicImport(runtimeUrl);
        await boot("#agent-app", {
          originUrl: siteBase,
          sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
        });
        setRuntimeStatus("Official Cognizant browser runtime mounted · BYOK ready (Otari / OpenRouter / OpenAI / Custom).");
      } catch (err) {
        setRuntimeStatus(`Runtime notice: ${err instanceof Error ? err.message : String(err)}`);
      }
    };

    void bootOfficialRuntime();
  }, []);

  const invokeGroundedAction = async (actionName: string, args: Record<string, unknown>, query: string) => {
    const userMsg: DemoMessage = { id: "u_" + Date.now(), role: "user", text: query };
    setDemoMessages((prev) => [...prev, userMsg]);

    try {
      const siteBase = new URL("./", window.location.href).href;
      const actionsUrl = new URL("site-actions.js", siteBase).href;
      const dynamicImport = new Function("u", "return import(u)") as (u: string) => Promise<{
        registerActions: (reg: { register: (def: { name: string; execute: (a: Record<string, unknown>) => Promise<unknown> }) => void }) => void;
      }>;
      const mod = await dynamicImport(actionsUrl);
      const registry = new Map<string, { execute: (a: Record<string, unknown>) => Promise<unknown> }>();
      mod.registerActions({
        register(def) {
          registry.set(def.name, def);
        },
      });
      const target = registry.get(actionName);
      if (!target) throw new Error(`Action "${actionName}" not registered`);
      const res = await target.execute(args);
      setDemoMessages((prev) => [
        ...prev,
        {
          id: "a_" + Date.now(),
          role: "agent",
          text: `Executed grounded site action website_${actionName} via ./site-actions.js.`,
          toolName: `website_${actionName}`,
          toolResult: res,
        },
      ]);
    } catch (err) {
      setDemoMessages((prev) => [
        ...prev,
        {
          id: "e_" + Date.now(),
          role: "agent",
          text: `Error executing ${actionName}: ${err instanceof Error ? err.message : String(err)}`,
        },
      ]);
    }
  };

  const handlePromptClick = (p: (typeof ZERO_KEY_PROMPTS)[number]) => {
    if (p.irreversible) {
      setPendingIrreversible({ action: p.action, args: p.args, query: p.query });
      return;
    }
    void invokeGroundedAction(p.action, p.args, p.query);
  };

  return (
    <div className="split-grid">
      {/* Left: Official Cognizant Browser Runtime (BYOK) */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Cpu size={16} color="#60a5fa" />
            Official Browser Runtime (BYOK Live LLM)
          </h2>
          <span className="pill pass">Spec Compliant</span>
        </div>
        <div className="card-body">
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 12 }}>
            {runtimeStatus}
          </div>
          <div id="agent-app" style={{ minHeight: 360 }}>
            <div data-ns-slot="header"></div>
            <div style={{ marginBottom: 12 }}>
              <div data-ns-slot="agents"></div>
              <details open style={{ marginTop: 10, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                <summary style={{ cursor: "pointer", fontSize: 12.5, fontWeight: 600, color: "#93c5fd" }}>
                  AI Model &amp; BYOK Router Settings
                </summary>
                <div data-ns-slot="settings" style={{ marginTop: 10 }}></div>
              </details>
            </div>
            <div data-ns-slot="chat"></div>
          </div>
        </div>
      </div>

      {/* Right: Zero-Key Instant Demo Runner */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Zap size={16} color="#34d399" />
            Zero-Key Instant Demo Runner
          </h2>
          <span className="pill info">No API Key Needed</span>
        </div>
        <div className="card-body">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
            {ZERO_KEY_PROMPTS.map((p) => (
              <button
                key={p.action}
                type="button"
                className="btn btn-sm"
                style={{ borderColor: p.irreversible ? "rgba(245,158,11,0.45)" : undefined }}
                onClick={() => handlePromptClick(p)}
              >
                <Play size={11} color={p.irreversible ? "#fbbf24" : "#34d399"} />
                {p.label}
              </button>
            ))}
          </div>

          <div
            style={{
              background: "var(--bg)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: 12,
              maxHeight: 460,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              overflowX: "hidden",
            }}
          >
            {demoMessages.map((m) => (
              <div
                key={m.id}
                style={{
                  background: m.role === "user" ? "var(--accent-soft)" : "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "10px 12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: m.role === "user" ? "#60a5fa" : "#34d399", display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Terminal size={12} />
                    {m.role === "user" ? "VISITOR" : "AGENTMESH RUNTIME"}
                  </span>
                  {m.toolName && (
                    <span className="mono" style={{ fontSize: 11, color: "#fbbf24" }}>{m.toolName}</span>
                  )}
                </div>
                <div style={{ fontSize: 12.5 }}>{m.text}</div>
                {m.toolResult !== undefined && (
                  <pre className="code-block" style={{ marginTop: 8, fontSize: 11, maxHeight: 220, overflowY: "auto" }}>
                    {JSON.stringify(m.toolResult, null, 2)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Irreversible Action Confirmation Modal (§3.1) */}
      {pendingIrreversible && (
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
          <div className="card" style={{ maxWidth: 460, width: "100%", borderColor: "rgba(245,158,11,0.5)" }}>
            <div className="card-header">
              <h3 className="card-title">
                <ShieldAlert size={16} color="#fbbf24" />
                Confirm Irreversible Action (§3.1)
              </h3>
            </div>
            <div className="card-body">
              <p style={{ margin: "0 0 10px", fontSize: 13 }}>
                Action <code style={{ color: "#fbbf24" }}>website_{pendingIrreversible.action}</code> is marked <strong>irreversible</strong>.
                Do you want to clear sandbox traces and reset workspace state?
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                <button className="btn" onClick={() => setPendingIrreversible(null)}>Keep State</button>
                <button
                  className="btn btn-emerald"
                  onClick={() => {
                    const req = pendingIrreversible;
                    setPendingIrreversible(null);
                    void invokeGroundedAction(req.action, req.args, req.query);
                  }}
                >
                  <CheckCircle2 size={14} />
                  Confirm Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
