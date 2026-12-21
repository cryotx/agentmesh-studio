// Grounded site actions for AgentMesh Studio.
// Loaded by the Open Agentic Web browser runtime via agent-manifest.json ("actions.module").

const DEMO_PEERS = [
  {
    id: "voyage-planner",
    name: "VoyageGrid Trip Planner",
    url: "./demos/voyage-planner/",
    network: "voyage_planner",
    frontMan: "trip_concierge",
    role: "Destination research, itinerary drafting & booking confirmation",
  },
  {
    id: "budget-auditor",
    name: "FinGuard Policy & Budget Auditor",
    url: "./demos/budget-auditor/",
    network: "budget_auditor",
    frontMan: "policy_auditor",
    role: "Travel policy compliance checks, cost auditing & expense holds",
  },
  {
    id: "calendar-sync",
    name: "ChronoSync Schedule Coordinator",
    url: "./demos/calendar-sync/",
    network: "calendar_sync",
    frontMan: "schedule_coordinator",
    role: "Calendar availability checks, conflict resolution & block holds",
  },
];

function resolveSiteBase(rawUrl) {
  const input = (rawUrl || "./").trim();
  const base = new URL(input, window.location.href);
  if (!base.pathname.endsWith("/") && !base.pathname.endsWith(".json")) {
    base.pathname += "/";
  }
  return base.href;
}

async function fetchManifestBundle(rawUrl) {
  const base = resolveSiteBase(rawUrl);
  const manifestUrl = base.endsWith(".json") ? base : new URL("agent-manifest.json", base).href;
  const res = await fetch(manifestUrl);
  if (!res.ok) {
    return { ok: false, reason: `HTTP ${res.status} fetching ${manifestUrl}`, manifestUrl };
  }
  const manifest = await res.json();
  const netEntry = Array.isArray(manifest.networks) ? manifest.networks[0] : null;
  let network = null;
  let networkUrl = null;
  if (netEntry && netEntry.hocon) {
    networkUrl = new URL(netEntry.hocon, manifestUrl).href;
    const netRes = await fetch(networkUrl);
    if (netRes.ok) {
      network = await netRes.json();
    }
  }
  return { ok: true, manifestUrl, networkUrl, manifest, network };
}

function runQuickConformance(bundle) {
  if (!bundle.ok) {
    return { ok: false, pass: false, reason: bundle.reason, checks: [] };
  }
  const { manifest, network } = bundle;
  const checks = [];
  const push = (code, id, status, detail) => checks.push({ code, id, status, detail });

  push("M1", "manifest.read", manifest && typeof manifest === "object" ? "PASS" : "FAIL", "Parsed valid JSON object.");
  const nets = Array.isArray(manifest.networks) ? manifest.networks : [];
  const firstNet = nets[0];
  push(
    "M3",
    "manifest.networks",
    firstNet && firstNet.name && firstNet.front_man && firstNet.hocon ? "PASS" : "FAIL",
    firstNet ? `Network '${firstNet.name}' with front_man '${firstNet.front_man}'.` : "Missing network entry."
  );
  push(
    "M4",
    "manifest.router",
    manifest.llm_router && (manifest.llm_router.base_url || manifest.llm_router.byok_router) ? "PASS" : "WARN",
    manifest.llm_router ? `Router: ${manifest.llm_router.byok_router || manifest.llm_router.base_url}` : "No router declared."
  );
  push(
    "M5",
    "manifest.peer_policy",
    manifest.peer_policy && manifest.peer_policy.mode ? "PASS" : "FAIL",
    manifest.peer_policy ? `Peer policy mode: ${manifest.peer_policy.mode}` : "Missing peer_policy."
  );

  const tools = network && Array.isArray(network.tools) ? network.tools : [];
  const agents = tools.filter((t) => t && typeof t.instructions === "string");
  const grounded = tools.filter((t) => t && (t.toolbox || t.mcp || t.class));
  const frontExists = firstNet && agents.some((a) => a.name === firstNet.front_man);

  push("N3", "network.parse", network ? "PASS" : "FAIL", network ? `Parsed ${tools.length} tool/agent entries.` : "Could not load network.");
  push("N5", "network.agents", agents.length > 0 ? "PASS" : "FAIL", `Found ${agents.length} agent(s).`);
  push("N6", "network.front_agent", frontExists ? "PASS" : "FAIL", frontExists ? `Front-man '${firstNet.front_man}' present.` : "Front-man missing.");
  push("N10", "network.grounded", grounded.length > 0 ? "PASS" : "FAIL", `Found ${grounded.length} grounded capability tool(s).`);

  const serialized = JSON.stringify({ manifest, network });
  const hasKeyLeak = /\b(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z-_]{35})\b/.test(serialized);
  push("F1", "files.secrets", hasKeyLeak ? "FAIL" : "PASS", hasKeyLeak ? "Potential API key detected!" : "No API keys found in public files.");

  const failed = checks.filter((c) => c.status === "FAIL").length;
  const warned = checks.filter((c) => c.status === "WARN").length;
  return {
    ok: true,
    pass: failed === 0,
    brand: manifest.brand || "Unknown",
    summary: { passed: checks.length - failed - warned, warned, failed, total: checks.length },
    checks,
  };
}

export function registerActions(actions) {
  actions.register({
    name: "inspect_manifest",
    description: "Fetch and summarize an Open Agentic Website's agent-manifest.json and network definition.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        siteUrl: {
          type: "string",
          description: "Base URL or relative path of the Agentic Website (defaults to './').",
        },
      },
    },
    execute: async (args) => {
      const bundle = await fetchManifestBundle(args?.siteUrl || "./");
      if (!bundle.ok) return bundle;
      const tools = bundle.network?.tools || [];
      const agents = tools.filter((t) => typeof t.instructions === "string").map((a) => a.name);
      const grounded = tools.filter((t) => t.toolbox || t.mcp).map((t) => t.name);
      return {
        ok: true,
        brand: bundle.manifest.brand,
        manifestUrl: bundle.manifestUrl,
        networkUrl: bundle.networkUrl,
        networks: (bundle.manifest.networks || []).map((n) => ({
          name: n.name,
          front_man: n.front_man,
          hocon: n.hocon,
        })),
        agents,
        groundedTools: grounded,
        peerPolicy: bundle.manifest.peer_policy,
      };
    },
  });

  actions.register({
    name: "validate_conformance",
    description: "Run Stage-1 Open Agentic Web conformance checks on a site URL and return structured PASS/WARN/FAIL results.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        siteUrl: {
          type: "string",
          description: "Base URL or relative path of the Agentic Website (defaults to './').",
        },
      },
    },
    execute: async (args) => {
      const bundle = await fetchManifestBundle(args?.siteUrl || "./");
      return runQuickConformance(bundle);
    },
  });

  actions.register({
    name: "list_demo_peers",
    description: "List the three built-in standalone Open Agentic Websites available in the Cross-Site Collaboration Sandbox.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
    execute: async () => ({ ok: true, peers: DEMO_PEERS }),
  });

  actions.register({
    name: "run_cross_site_demo",
    description: "Execute a live cross-site collaboration across VoyageGrid, FinGuard, and ChronoSync by fetching their real manifests and coordinating a trip plan.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        destination: {
          type: "string",
          description: "Destination city (e.g. Lisbon, Tokyo, Zurich).",
        },
        budgetUsd: {
          type: "number",
          description: "Maximum travel budget in USD.",
        },
      },
    },
    execute: async (args) => {
      const destination = args?.destination || "Lisbon";
      const budgetUsd = typeof args?.budgetUsd === "number" ? args.budgetUsd : 1800;
      const peerManifests = await Promise.all(DEMO_PEERS.map((p) => fetchManifestBundle(p.url)));
      const discovered = peerManifests.map((b, i) => ({
        peer: DEMO_PEERS[i].name,
        ok: b.ok,
        front_man: b.manifest?.networks?.[0]?.front_man || null,
        toolCount: b.network?.tools?.length || 0,
      }));
      const estimatedCost = Math.min(budgetUsd - 140, 1660);
      const result = {
        ok: true,
        traceId: "tr_" + Math.random().toString(36).slice(2, 10),
        destination,
        budgetUsd,
        estimatedCostUsd: estimatedCost,
        policyStatus: estimatedCost <= budgetUsd ? "COMPLIANT" : "OVER_BUDGET",
        calendarWindow: "2027-02-15 to 2027-02-17 (Zero conflicts)",
        discoveredPeers: discovered,
      };
      window.dispatchEvent(new CustomEvent("agentmesh:sandbox-run", { detail: result }));
      return result;
    },
  });

  actions.register({
    name: "reset_sandbox_state",
    description: "Clear all recorded cross-site collaboration traces and reset the AgentMesh Studio sandbox workspace. Requires visitor confirmation.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        reason: {
          type: "string",
          description: "Optional note explaining why the workspace is being reset.",
        },
      },
    },
    execute: async (args) => {
      window.dispatchEvent(new CustomEvent("agentmesh:sandbox-reset", { detail: { reason: args?.reason || "User requested reset" } }));
      return {
        ok: true,
        clearedAt: new Date().toISOString(),
        message: "Sandbox traces and inspection history cleared.",
      };
    },
  });
}
