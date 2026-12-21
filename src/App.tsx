import { useEffect, useState } from "react";
import { ShieldCheck, Network, Terminal, Package, Layers } from "lucide-react";
import type { InspectionResult } from "./types/spec";
import { inspectSiteUrl } from "./lib/conformance";
import { SpecInspector } from "./components/SpecInspector";
import { CrossSiteSandbox } from "./components/CrossSiteSandbox";
import { RuntimeConsole } from "./components/RuntimeConsole";
import { StarterKitExport } from "./components/StarterKitExport";

type TabId = "inspector" | "sandbox" | "runtime" | "starter";

export function App() {
  const [tab, setTab] = useState<TabId>("inspector");
  const [inspection, setInspection] = useState<InspectionResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runInspect = async (url: string) => {
    setLoading(true);
    try {
      const res = await inspectSiteUrl(url);
      setInspection(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runInspect("./");
  }, []);

  const handleInspectPeer = (url: string) => {
    setTab("inspector");
    void runInspect(url);
  };

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-logo">
            <Layers size={18} />
          </div>
          <div>
            <div className="brand-title">
              AgentMesh Studio
              <span className="pill info" style={{ fontSize: 10.5, padding: "2px 7px" }}>OAW v1</span>
            </div>
            <div className="brand-sub">Open Agentic Web Inspector · Validator · Cross-Site Sandbox</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Studio sections">
          <button
            type="button"
            className={`nav-tab ${tab === "inspector" ? "active" : ""}`}
            onClick={() => setTab("inspector")}
          >
            <ShieldCheck size={14} />
            Spec Inspector
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === "sandbox" ? "active" : ""}`}
            onClick={() => setTab("sandbox")}
          >
            <Network size={14} />
            Cross-Site Sandbox
          </button>
          <button
            type="button"
            aria-controls="runtime-panel"
            className={`nav-tab ${tab === "runtime" ? "active" : ""}`}
            onClick={() => setTab("runtime")}
          >
            <Terminal size={14} />
            Runtime Console
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === "starter" ? "active" : ""}`}
            onClick={() => setTab("starter")}
          >
            <Package size={14} />
            Starter Kit
          </button>
        </nav>

        <div className="header-right">
          <span className={`pill ${inspection?.summary.overall === "FAIL" ? "fail" : "pass"}`}>
            Self-Spec: {inspection?.summary.overall === "FAIL" ? "CHECK" : "CONFORMANT"}
          </span>
        </div>
      </header>

      <main className="studio-main">
        {tab === "inspector" && (
          <SpecInspector
            result={inspection}
            loading={loading}
            onInspect={(u) => void runInspect(u)}
            onCustomResult={(r) => setInspection(r)}
          />
        )}

        {tab === "sandbox" && <CrossSiteSandbox onInspectPeer={handleInspectPeer} />}

        {/* Keep Runtime Console mounted in DOM so official runtime stays connected and check_site.mjs can open it via aria-controls="runtime-panel" */}
        <section id="runtime-panel" style={{ display: tab === "runtime" ? "block" : "none" }}>
          <RuntimeConsole />
        </section>

        {tab === "starter" && <StarterKitExport latestAudit={inspection} />}
      </main>
    </div>
  );
}

export default App;
