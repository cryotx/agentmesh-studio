import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Search,
  RefreshCw,
  FileCode2,
  Network,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import type { InspectionResult } from "../types/spec";
import { SITE_PRESETS } from "../lib/peers";
import { evaluateConformance } from "../lib/conformance";
import { TopologyGraph } from "./TopologyGraph";

interface Props {
  result: InspectionResult | null;
  loading: boolean;
  onInspect: (url: string) => void;
  onCustomResult: (res: InspectionResult) => void;
}

export function SpecInspector({ result, loading, onInspect, onCustomResult }: Props) {
  const [urlInput, setUrlInput] = useState(result?.siteUrl || "./");
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteManifest, setPasteManifest] = useState("");
  const [pasteNetwork, setPasteNetwork] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    onInspect(urlInput.trim());
  };

  const handlePreset = (url: string) => {
    setUrlInput(url);
    onInspect(url);
  };

  const handleValidatePasted = () => {
    try {
      const m = JSON.parse(pasteManifest);
      const n = pasteNetwork.trim() ? JSON.parse(pasteNetwork) : null;
      const evaluated = evaluateConformance({
        siteUrl: "pasted://custom-site/",
        manifestUrl: "https://custom-site.example/agent-manifest.json",
        networkUrl: n ? "https://custom-site.example/network.json" : null,
        manifest: m,
        network: n,
        linksJson: null,
        nsdeployJson: null,
        corsManifest: "*",
        corsNetwork: "*",
      });
      onCustomResult(evaluated);
      setPasteError(null);
      setShowPasteModal(false);
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : "Invalid JSON");
    }
  };

  const agents = (result?.network?.tools || []).filter((t) => typeof t.instructions === "string");
  const grounded = (result?.network?.tools || []).filter((t) => Boolean(t.toolbox || t.mcp || t.class));

  return (
    <div>
      {/* URL Bar + Presets */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-body" style={{ padding: 16 }}>
          <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 260, position: "relative", display: "flex", alignItems: "center" }}>
              <Search size={15} color="#64748b" style={{ position: "absolute", left: 12 }} />
              <input
                className="input mono"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://your-agentic-site.example/ or ./demos/voyage-planner/"
                style={{ width: "100%", paddingLeft: 36 }}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
              {loading ? "Inspecting..." : "Inspect & Audit"}
            </button>
            <button type="button" className="btn" onClick={() => setShowPasteModal(true)}>
              <FileCode2 size={14} />
              Paste JSON
            </button>
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, color: "var(--text-dim)" }}>Quick presets:</span>
            {SITE_PRESETS.map((p) => (
              <button
                key={p.url}
                type="button"
                className="btn btn-sm"
                style={{
                  borderColor: result?.siteUrl === p.url ? "var(--accent)" : undefined,
                  background: result?.siteUrl === p.url ? "var(--accent-soft)" : undefined,
                }}
                onClick={() => handlePreset(p.url)}
              >
                <span style={{ fontSize: 10, color: "#60a5fa", fontWeight: 600 }}>{p.tag}</span>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      {result && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Stage-1 File Conformance</div>
            <div className="kpi-value">
              <span style={{ color: result.summary.overall === "PASS" ? "#34d399" : "#fb7185" }}>
                {result.summary.overall}
              </span>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-muted)" }}>
                {result.summary.passed}/{result.summary.total} checks
              </span>
            </div>
            <div className="kpi-sub">
              {result.summary.warned} warning(s) · {result.summary.failed} failure(s)
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">Agent Network</div>
            <div className="kpi-value">
              <span>{agents.length}</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-muted)" }}>agents</span>
            </div>
            <div className="kpi-sub mono">
              front_man: {result.manifest?.networks?.[0]?.front_man || "—"}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">Grounded Capabilities</div>
            <div className="kpi-value">
              <span>{grounded.length}</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-muted)" }}>tools</span>
            </div>
            <div className="kpi-sub">
              {result.manifest?.actions?.module ? `module: ${result.manifest.actions.module}` : "Toolbox / MCP"}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">Peer Policy &amp; Router</div>
            <div className="kpi-value" style={{ fontSize: 17 }}>
              <span className="mono">{result.manifest?.peer_policy?.mode || "unset"}</span>
            </div>
            <div className="kpi-sub" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {result.manifest?.llm_router?.byok_router || result.manifest?.llm_router?.base_url || "No router"}
            </div>
          </div>
        </div>
      )}

      {/* Main Split: Topology Graph + Conformance Checks */}
      {result && (
        <div className="split-grid">
          {/* Left: Topology + Raw JSON toggle */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Network size={16} color="#60a5fa" />
                Agent Network Topology — {result.manifest?.brand || result.siteUrl}
              </h2>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-sm" onClick={() => setShowRawJson((v) => !v)}>
                  <FileCode2 size={13} />
                  {showRawJson ? "Show Graph" : "Raw Manifest"}
                </button>
                <a className="btn btn-sm" href={result.manifestUrl} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                  <ExternalLink size={13} />
                  JSON
                </a>
              </div>
            </div>
            <div className="card-body">
              {showRawJson ? (
                <pre className="code-block" style={{ maxHeight: 480, overflowY: "auto" }}>
                  {JSON.stringify({ manifest: result.manifest, network: result.network }, null, 2)}
                </pre>
              ) : (
                <TopologyGraph manifest={result.manifest} network={result.network} />
              )}
            </div>
          </div>

          {/* Right: Stage-1 Conformance Checklist */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <ShieldCheck size={16} color="#34d399" />
                Stage-1 Conformance Audit
              </h2>
              <span className={`pill ${result.summary.overall === "PASS" ? "pass" : "fail"}`}>
                {result.summary.passed} PASS · {result.summary.failed} FAIL
              </span>
            </div>
            <div style={{ maxHeight: 540, overflowY: "auto" }}>
              {result.checks.map((c) => (
                <div
                  key={c.code}
                  style={{
                    padding: "10px 16px",
                    borderBottom: "1px solid var(--border)",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <div style={{ marginTop: 2 }}>
                    {c.status === "PASS" && <CheckCircle2 size={15} color="#34d399" />}
                    {c.status === "WARN" && <AlertTriangle size={15} color="#fbbf24" />}
                    {c.status === "FAIL" && <XCircle size={15} color="#fb7185" />}
                    {c.status === "INFO" && <Info size={15} color="#60a5fa" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 12.5 }}>
                        <code style={{ color: "#93c5fd", marginRight: 6 }}>{c.code}</code>
                        {c.title}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: "var(--text-dim)", flexShrink: 0 }}>
                        {c.spec}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2, wordBreak: "break-word" }}>
                      {c.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Paste Custom JSON Modal */}
      {showPasteModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: 20,
          }}
        >
          <div className="card" style={{ maxWidth: 680, width: "100%" }}>
            <div className="card-header">
              <h3 className="card-title">Paste Custom Manifest &amp; Network JSON</h3>
              <button className="btn btn-sm" onClick={() => setShowPasteModal(false)}>Close</button>
            </div>
            <div className="card-body" style={{ display: "grid", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                  agent-manifest.json
                </label>
                <textarea
                  className="input mono"
                  rows={6}
                  style={{ width: "100%" }}
                  placeholder='{"brand": "My Site", "networks": [...], "peer_policy": {"mode": "closed"}}'
                  value={pasteManifest}
                  onChange={(e) => setPasteManifest(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                  network.json (optional)
                </label>
                <textarea
                  className="input mono"
                  rows={6}
                  style={{ width: "100%" }}
                  placeholder='{"tools": [{"name": "assistant", "instructions": "...", "tools": [...]}]}'
                  value={pasteNetwork}
                  onChange={(e) => setPasteNetwork(e.target.value)}
                />
              </div>
              {pasteError && <div style={{ color: "#fb7185", fontSize: 12 }}>{pasteError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button className="btn" onClick={() => setShowPasteModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleValidatePasted}>Validate JSON</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
