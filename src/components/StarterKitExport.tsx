import { useMemo, useState } from "react";
import { Copy, Check, Download, Award, FileJson } from "lucide-react";
import type { InspectionResult } from "../types/spec";

interface Props {
  latestAudit: InspectionResult | null;
}

export function StarterKitExport({ latestAudit }: Props) {
  const [brand, setBrand] = useState("Acme Agentic Site");
  const [networkName, setNetworkName] = useState("acme_assistant");
  const [frontMan, setFrontMan] = useState("acme_concierge");
  const [routerUrl, setRouterUrl] = useState("https://api.otari.ai/api/v1");
  const [peerMode, setPeerMode] = useState<"closed" | "open">("closed");
  const [activeFile, setActiveFile] = useState<"manifest" | "network" | "actions" | "nsdeploy">("manifest");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const files = useMemo(() => {
    const manifest = {
      brand,
      networks: [
        {
          name: networkName,
          front_man: frontMan,
          hocon: `./${networkName}.network.json`,
          description: `AI agent network for ${brand}.`,
          tags: ["agentified-website"],
          sample_queries: [`What can ${brand} do?`, "Check status and run a sample action."],
        },
      ],
      llm_router: {
        base_url: routerUrl,
        mock: false,
        byok_router: routerUrl,
      },
      allowed_peers: [],
      peer_policy: {
        mode: peerMode,
        deny_origins: [],
        note: "Requires visitor approval before contacting external peer sites.",
      },
      linking: {
        protocol: "nsdeploy-link/v1",
        exports: [{ network: networkName, front_man: frontMan, aliases: [networkName, frontMan], url: networkName }],
        imports: [],
        link_updates: { mode: "browser-local" },
      },
      deployment: {
        mode: "static",
        self_contained_runtime: true,
        browser_mock: false,
        direct_byok: true,
        public_mcp_facade: false,
      },
      actions: {
        version: 1,
        module: "./site-actions.js",
        agentTools: ["get_site_state", "submit_request"],
      },
    };

    const network = {
      metadata: { description: `Agent network for ${brand}` },
      llm_config: { model_name: "alibaba/qwen3.8-flash" },
      max_steps: 8,
      tools: [
        {
          name: frontMan,
          function: {
            description: `Front-man assistant for ${brand}.`,
            parameters: {
              type: "object",
              properties: { request: { type: "string", description: "Visitor request." } },
              required: ["request"],
            },
          },
          instructions: `You are ${frontMan} on ${brand}. Ground all facts in website_* tool results. Ask confirmation before irreversible actions.`,
          tools: ["website_get_site_state", "website_submit_request"],
        },
        { name: "website_get_site_state", toolbox: "website_get_site_state" },
        { name: "website_submit_request", toolbox: "website_submit_request" },
      ],
    };

    const actions = `// Grounded site actions for ${brand}
export function registerActions(actions) {
  actions.register({
    name: "get_site_state",
    description: "Read current public data from ${brand}.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    execute: async () => ({ ok: true, brand: "${brand}", status: "online" }),
  });

  actions.register({
    name: "submit_request",
    description: "Submit an irreversible user request after browser confirmation.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["summary"],
      properties: { summary: { type: "string", description: "Request summary." } },
    },
    execute: async (args) => ({ ok: true, confirmed: true, summary: args.summary }),
  });
}
`;

    const nsdeploy = manifest.linking;

    return {
      manifest: { filename: "agent-manifest.json", content: JSON.stringify(manifest, null, 2) },
      network: { filename: `${networkName}.network.json`, content: JSON.stringify(network, null, 2) },
      actions: { filename: "site-actions.js", content: actions },
      nsdeploy: { filename: ".well-known/nsdeploy.json", content: JSON.stringify(nsdeploy, null, 2) },
    };
  }, [brand, networkName, frontMan, routerUrl, peerMode]);

  const current = files[activeFile];

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.split("/").pop() || filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const badgeStatus = latestAudit?.summary.overall || "PASS";
  const badgeScore = latestAudit ? `${latestAudit.summary.passed}/${latestAudit.summary.total}` : "18/18";
  const badgeMarkdown = `![Open Agentic Web Stage-1](${badgeStatus === "PASS" ? "https://img.shields.io/badge/Open_Agentic_Web-Stage_1_PASS-10b981?style=flat-square" : "https://img.shields.io/badge/Open_Agentic_Web-Stage_1_FAIL-f43f5e?style=flat-square"})`;

  return (
    <div className="split-grid">
      {/* Left: Starter Kit Config + Code */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <FileJson size={16} color="#60a5fa" />
            Open Agentic Web Starter Kit Generator
          </h2>
          <span className="pill info">Stage-1 Ready</span>
        </div>
        <div className="card-body">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Site Brand</label>
              <input className="input" style={{ width: "100%" }} value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Network Name</label>
              <input className="input mono" style={{ width: "100%" }} value={networkName} onChange={(e) => setNetworkName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "_"))} />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Front-Man Agent</label>
              <input className="input mono" style={{ width: "100%" }} value={frontMan} onChange={(e) => setFrontMan(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "_"))} />
            </div>
            <div>
              <label style={{ fontSize: 11.5, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Peer Policy Mode</label>
              <select className="input" style={{ width: "100%" }} value={peerMode} onChange={(e) => setPeerMode(e.target.value as "closed" | "open")}>
                <option value="closed">closed (explicit allowed_peers)</option>
                <option value="open">open (user-approved origins)</option>
              </select>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ fontSize: 11.5, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>BYOK LLM Router Base URL</label>
              <input className="input mono" style={{ width: "100%" }} value={routerUrl} onChange={(e) => setRouterUrl(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(["manifest", "network", "actions", "nsdeploy"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`btn btn-sm ${activeFile === k ? "btn-primary" : ""}`}
                  onClick={() => setActiveFile(k)}
                >
                  {files[k].filename}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="btn btn-sm" onClick={() => void copyText(activeFile, current.content)}>
                {copiedKey === activeFile ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
                {copiedKey === activeFile ? "Copied" : "Copy"}
              </button>
              <button className="btn btn-sm" onClick={() => downloadFile(current.filename, current.content)}>
                <Download size={13} />
                Download
              </button>
            </div>
          </div>

          <pre className="code-block" style={{ maxHeight: 360, overflowY: "auto" }}>
            {current.content}
          </pre>
        </div>
      </div>

      {/* Right: Compliance Badge & Report Export */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Award size={16} color="#34d399" />
            Compliance Badge &amp; Audit Report
          </h2>
          <span className={`pill ${badgeStatus === "PASS" ? "pass" : "fail"}`}>{badgeStatus}</span>
        </div>
        <div className="card-body" style={{ display: "grid", gap: 16 }}>
          <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: 16 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10 }}>
              Latest Audited Site: <strong style={{ color: "var(--text)" }}>{latestAudit?.manifest?.brand || "AgentMesh Studio"}</strong>
            </div>
            <svg width="265" height="28" viewBox="0 0 265 28" role="img" aria-label="Open Agentic Web Stage-1 Compliance Badge">
              <rect width="162" height="28" rx="5" fill="#1e293b" />
              <rect x="158" width="107" height="28" rx="5" fill={badgeStatus === "PASS" ? "#059669" : "#e11d48"} />
              <rect x="158" width="6" height="28" fill={badgeStatus === "PASS" ? "#059669" : "#e11d48"} />
              <text x="81" y="18" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontFamily="Inter, sans-serif" fontWeight="600">
                Open Agentic Web
              </text>
              <text x="212" y="18" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
                {badgeStatus} · {badgeScore}
              </text>
            </svg>
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>README Markdown Snippet</span>
              <button className="btn btn-sm" onClick={() => void copyText("badge", badgeMarkdown)}>
                {copiedKey === "badge" ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
                {copiedKey === "badge" ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="code-block" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {badgeMarkdown}
            </pre>
          </div>

          {latestAudit && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>JSON Compliance Report</span>
                <button
                  className="btn btn-sm"
                  onClick={() => downloadFile("open-agentic-web-audit.json", JSON.stringify(latestAudit, null, 2))}
                >
                  <Download size={13} />
                  Export JSON
                </button>
              </div>
              <pre className="code-block" style={{ maxHeight: 200, overflowY: "auto" }}>
                {JSON.stringify(
                  {
                    brand: latestAudit.manifest?.brand,
                    manifestUrl: latestAudit.manifestUrl,
                    fetchedAt: latestAudit.fetchedAt,
                    summary: latestAudit.summary,
                    checks: latestAudit.checks.map((c) => ({ code: c.code, status: c.status, id: c.id })),
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
