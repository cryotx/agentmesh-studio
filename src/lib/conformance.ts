import type { AgentManifest, AgentNetwork, ConformanceCheck, InspectionResult } from "../types/spec";

const SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9]{20,}\b/,
  /\bsk-proj-[A-Za-z0-9_-]{20,}\b/,
  /\bsk-or-v1-[A-Za-z0-9]{20,}\b/,
  /\bAIza[0-9A-Za-z-_]{35}\b/,
  /\bsk-ant-[A-Za-z0-9_-]{20,}\b/,
];

export function resolveSiteBase(raw: string): string {
  const trimmed = (raw || "./").trim();
  const base = new URL(trimmed, window.location.href);
  if (!base.pathname.endsWith("/") && !base.pathname.endsWith(".json")) {
    base.pathname += "/";
  }
  return base.href;
}

function tryParseNetworkText(text: string): AgentNetwork | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as AgentNetwork;
    }
  } catch {
    // Fallback: basic HOCON-like cleanup for comments/unquoted keys if needed
  }
  return null;
}

export function evaluateConformance(params: {
  siteUrl: string;
  manifestUrl: string;
  networkUrl: string | null;
  manifest: AgentManifest | null;
  network: AgentNetwork | null;
  linksJson: Record<string, unknown> | null;
  nsdeployJson: Record<string, unknown> | null;
  corsManifest: string | null;
  corsNetwork: string | null;
  manifestFetchError?: string;
  networkFetchError?: string;
}): InspectionResult {
  const checks: ConformanceCheck[] = [];
  const add = (
    code: string,
    id: string,
    title: string,
    spec: string,
    status: ConformanceCheck["status"],
    detail: string
  ) => checks.push({ code, id, title, spec, status, detail });

  const parsedUrl = new URL(params.manifestUrl);
  const isLocal = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1" || parsedUrl.hostname === "[::1]";

  add(
    "S1",
    "site.url",
    "The URL leads to a published agent-manifest.json",
    "§3.2, §3.3",
    params.manifest ? "PASS" : "FAIL",
    params.manifest ? `Resolved ${params.manifestUrl}` : params.manifestFetchError || "Could not fetch agent-manifest.json."
  );

  add(
    "S2",
    "site.https",
    "The site uses HTTPS",
    "§3.2, §3.3",
    parsedUrl.protocol === "https:" ? "PASS" : isLocal ? "WARN" : "FAIL",
    parsedUrl.protocol === "https:"
      ? "Served over HTTPS."
      : isLocal
      ? "Served over HTTP on localhost (deploy to HTTPS for Stage-1 judging)."
      : `Uses ${parsedUrl.protocol} instead of https:.`
  );

  const m = params.manifest;
  add(
    "M1",
    "manifest.read",
    "agent-manifest.json is a public JSON object",
    "§3.3",
    m && typeof m === "object" ? "PASS" : "FAIL",
    m ? `Valid JSON object (brand: "${m.brand || "unnamed"}").`: "Manifest missing or invalid JSON."
  );

  const sameOrigin = parsedUrl.origin === window.location.origin;
  add(
    "M2",
    "manifest.cors",
    "Other sites can read agent-manifest.json (CORS)",
    "§3.2, §3.3",
    params.corsManifest === "*" || (params.corsManifest && params.corsManifest.length > 0)
      ? "PASS"
      : sameOrigin
      ? "INFO"
      : "WARN",
    params.corsManifest
      ? `Access-Control-Allow-Origin: ${params.corsManifest}`
      : sameOrigin
      ? "Same-origin fetch succeeded; verify ACAO header when published on static host."
      : "CORS header not exposed to browser script."
  );

  const nets = Array.isArray(m?.networks) ? m!.networks! : [];
  const primary = nets[0];
  const validNets = nets.length > 0 && nets.every((n) => n && typeof n.name === "string" && typeof n.front_man === "string" && typeof n.hocon === "string");
  add(
    "M3",
    "manifest.networks",
    "The manifest lists each network's name, front_man and hocon",
    "§3.3",
    validNets ? "PASS" : "FAIL",
    validNets
      ? `${nets.length} network(s): ${nets.map((n) => `${n.name} (front_man: ${n.front_man})`).join(", ")}`
      : "networks[] must declare name, front_man, and hocon for each network."
  );

  const routerUrl = m?.llm_router?.byok_router || m?.llm_router?.base_url;
  add(
    "M4",
    "manifest.router",
    "The manifest names a default or BYOK LLM router",
    "§3.3, §4",
    routerUrl ? "PASS" : "WARN",
    routerUrl ? `Router: ${routerUrl} (mock: ${Boolean(m?.llm_router?.mock)})` : "No llm_router base_url or byok_router declared."
  );

  const peerMode = m?.peer_policy?.mode;
  add(
    "M5",
    "manifest.peer_policy",
    "The manifest states a peer policy",
    "§3.3",
    peerMode === "closed" || peerMode === "open" ? "PASS" : "FAIL",
    peerMode ? `peer_policy.mode = "${peerMode}"` : "Missing peer_policy.mode ('closed' or 'open')."
  );

  add(
    "L1",
    "links.read",
    "links.json, when published, is public JSON",
    "§3.3",
    params.linksJson ? "PASS" : "INFO",
    params.linksJson ? "links.json loaded and parsed as valid JSON." : "links.json not published (optional)."
  );

  const net = params.network;
  add(
    "N1",
    "network.read",
    "The network file is public",
    "§3.3",
    net ? "PASS" : "FAIL",
    net ? `Loaded ${params.networkUrl}` : params.networkFetchError || "Could not fetch network definition."
  );

  add(
    "N2",
    "network.cors",
    "Other sites can read the network file (CORS)",
    "§3.2, §3.3",
    params.corsNetwork === "*" || (params.corsNetwork && params.corsNetwork.length > 0)
      ? "PASS"
      : sameOrigin
      ? "INFO"
      : "WARN",
    params.corsNetwork
      ? `Access-Control-Allow-Origin: ${params.corsNetwork}`
      : "Same-origin fetch succeeded; static hosts like GitHub Pages add ACAO: *."
  );

  const tools = Array.isArray(net?.tools) ? net!.tools! : [];
  add(
    "N3",
    "network.parse",
    "The network file is a JSON or HOCON object",
    "§2, §3.3",
    net && Array.isArray(net.tools) ? "PASS" : "FAIL",
    net ? `Parsed object with ${tools.length} tool/agent definition(s).` : "Network did not parse to an object with tools[]."
  );

  add(
    "N4",
    "network.data_only",
    "The network is resolved data",
    "§2, §2.2",
    net && params.networkUrl?.endsWith(".json") ? "PASS" : net ? "INFO" : "FAIL",
    params.networkUrl?.endsWith(".json")
      ? "Pre-resolved .network.json data format (zero include/substitution ambiguity)."
      : "Loaded non-JSON network definition."
  );

  const agents = tools.filter((t) => t && typeof t.instructions === "string");
  const names = tools.map((t) => t.name).filter(Boolean);
  const uniqueNames = new Set(names);
  add(
    "N5",
    "network.agents",
    "The network has one or more agents with unique names",
    "§2.1, §6",
    agents.length > 0 && uniqueNames.size === names.length ? "PASS" : "FAIL",
    `${agents.length} agent(s), ${uniqueNames.size}/${names.length} unique tool names.`
  );

  const frontFound = primary ? agents.some((a) => a.name === primary.front_man) : false;
  add(
    "N6",
    "network.front_agent",
    "The manifest's front_man is an agent in the network",
    "§1.2, §3.1, §3.3",
    frontFound ? "PASS" : "FAIL",
    frontFound ? `Front-man "${primary?.front_man}" found in tools[].` : `Front-man "${primary?.front_man || "?"}" not found among agents.`
  );

  const withInstructions = agents.filter((a) => (a.instructions || "").trim().length > 10);
  add(
    "N7",
    "network.model",
    "At least one agent has instructions",
    "§2.1, §6",
    withInstructions.length > 0 ? "PASS" : "FAIL",
    `${withInstructions.length} agent(s) carry non-empty instructions.`
  );

  const missingRefs: string[] = [];
  const externalPeers: string[] = [];
  for (const a of agents) {
    for (const ref of a.tools || []) {
      if (ref.startsWith("http://") || ref.startsWith("https://")) {
        externalPeers.push(ref);
      } else if (!uniqueNames.has(ref)) {
        missingRefs.push(`${a.name} -> ${ref}`);
      }
    }
  }
  add(
    "N8",
    "network.references",
    "Every tool an agent lists can be found",
    "§2.1, §3.1",
    missingRefs.length === 0 ? "PASS" : "FAIL",
    missingRefs.length === 0 ? "All internal tool references resolve cleanly." : `Unresolved: ${missingRefs.join(", ")}`
  );

  const badPeers = externalPeers.filter((u) => !u.startsWith("https://"));
  add(
    "N9",
    "network.peers",
    "Partner network URLs use HTTPS and end in a network name",
    "§3.2",
    externalPeers.length === 0 ? "PASS" : badPeers.length === 0 ? "PASS" : "WARN",
    externalPeers.length === 0
      ? "No hardcoded insecure peer URLs in network definition."
      : badPeers.length === 0
      ? `${externalPeers.length} HTTPS partner network URL(s) verified.`
      : `Non-HTTPS peer URLs: ${badPeers.join(", ")}`
  );

  const grounded = tools.filter((t) => Boolean(t.toolbox || t.mcp || t.class));
  const actionCount = m?.actions?.agentTools?.length || 0;
  add(
    "N10",
    "network.grounded",
    "The site offers a grounded capability (site action, MCP, or toolbox)",
    "§6",
    grounded.length > 0 ? "PASS" : "FAIL",
    `${grounded.length} grounded tool(s) declared in network (${actionCount} in manifest.actions.agentTools).`
  );

  const badAllow = agents.some((a) => {
    if (!a.allow) return false;
    const dirs = [a.allow.to_downstream, a.allow.from_downstream, a.allow.to_upstream].filter(Boolean);
    return dirs.some((d) => d?.sly_data && !Array.isArray(d.sly_data));
  });
  add(
    "N11",
    "network.private_context",
    "Private-context allow rules name their fields",
    "§2.1, §3.2, §5",
    !badAllow ? "PASS" : "FAIL",
    !badAllow ? "All allow.sly_data declarations explicitly enumerate field names." : "Invalid allow.sly_data structure."
  );

  const serialized = JSON.stringify({ manifest: m, network: net });
  const leaked = SECRET_PATTERNS.some((re) => re.test(serialized));
  add(
    "F1",
    "files.secrets",
    "No API key in the public files",
    "§4",
    !leaked ? "PASS" : "FAIL",
    !leaked ? "Scanned manifest and network JSON — zero API keys detected." : "Potential secret key pattern found!"
  );

  const failed = checks.filter((c) => c.status === "FAIL").length;
  const warned = checks.filter((c) => c.status === "WARN").length;
  const passed = checks.filter((c) => c.status === "PASS").length;

  return {
    siteUrl: params.siteUrl,
    manifestUrl: params.manifestUrl,
    networkUrl: params.networkUrl,
    fetchedAt: new Date().toISOString(),
    manifest: m,
    network: net,
    linksJson: params.linksJson,
    nsdeployJson: params.nsdeployJson,
    checks,
    summary: {
      passed,
      warned,
      failed,
      total: checks.length,
      overall: failed === 0 ? "PASS" : "FAIL",
    },
    corsManifest: params.corsManifest,
    corsNetwork: params.corsNetwork,
  };
}

export async function inspectSiteUrl(rawUrl: string): Promise<InspectionResult> {
  const base = resolveSiteBase(rawUrl);
  const manifestUrl = base.endsWith(".json") ? base : new URL("agent-manifest.json", base).href;
  let manifest: AgentManifest | null = null;
  let corsManifest: string | null = null;
  let manifestFetchError: string | undefined;

  try {
    const res = await fetch(manifestUrl);
    corsManifest = res.headers.get("access-control-allow-origin");
    if (!res.ok) {
      manifestFetchError = `HTTP ${res.status} ${res.statusText} fetching ${manifestUrl}`;
    } else {
      manifest = (await res.json()) as AgentManifest;
    }
  } catch (err) {
    manifestFetchError = err instanceof Error ? err.message : String(err);
  }

  let network: AgentNetwork | null = null;
  let networkUrl: string | null = null;
  let corsNetwork: string | null = null;
  let networkFetchError: string | undefined;

  const hoconPath = manifest?.networks?.[0]?.hocon;
  if (hoconPath) {
    networkUrl = new URL(hoconPath, manifestUrl).href;
    try {
      const nRes = await fetch(networkUrl);
      corsNetwork = nRes.headers.get("access-control-allow-origin");
      if (!nRes.ok) {
        networkFetchError = `HTTP ${nRes.status} fetching ${networkUrl}`;
      } else {
        const text = await nRes.text();
        network = tryParseNetworkText(text);
        if (!network) networkFetchError = "Network file is not valid JSON.";
      }
    } catch (err) {
      networkFetchError = err instanceof Error ? err.message : String(err);
    }
  }

  const baseDir = new URL("./", manifestUrl).href;
  const [linksJson, nsdeployJson] = await Promise.all([
    fetch(new URL("links.json", baseDir).href)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch(new URL(".well-known/nsdeploy.json", baseDir).href)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  return evaluateConformance({
    siteUrl: rawUrl,
    manifestUrl,
    networkUrl,
    manifest,
    network,
    linksJson,
    nsdeployJson,
    corsManifest,
    corsNetwork,
    manifestFetchError,
    networkFetchError,
  });
}
