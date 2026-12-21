export interface NetworkEntry {
  name: string;
  front_man: string;
  hocon: string;
  description?: string;
  tags?: string[];
  sample_queries?: string[];
}

export interface AgentManifest {
  brand?: string;
  networks?: NetworkEntry[];
  llm_router?: {
    base_url?: string;
    mock?: boolean;
    byok_router?: string;
  };
  allowed_peers?: string[];
  peer_policy?: {
    mode?: string;
    deny_origins?: string[];
    note?: string;
  };
  agent_mcp?: {
    protocol?: string;
    network?: string;
    front_man?: string;
    available?: boolean;
    reason?: string;
  };
  linking?: {
    protocol?: string;
    exports?: Array<{ network: string; front_man: string; aliases?: string[]; url?: string }>;
    imports?: unknown[];
    link_updates?: { mode?: string };
  };
  deployment?: Record<string, unknown>;
  actions?: {
    version?: number;
    module?: string;
    bridge?: string;
    agentTools?: string[];
  };
  [key: string]: unknown;
}

export interface AgentToolDef {
  name: string;
  instructions?: string;
  toolbox?: string;
  class?: string;
  mcp?: unknown;
  function?: {
    description?: string;
    parameters?: Record<string, unknown>;
  };
  allow?: {
    to_downstream?: { sly_data?: string[] };
    from_downstream?: { sly_data?: string[] };
    to_upstream?: { sly_data?: string[] };
  };
  tools?: string[];
}

export interface AgentNetwork {
  metadata?: {
    description?: string;
    sample_queries?: string[];
  };
  llm_config?: {
    model_name?: string;
  };
  max_steps?: number;
  link_labels?: Record<string, string>;
  tools?: AgentToolDef[];
  [key: string]: unknown;
}

export type CheckStatus = "PASS" | "WARN" | "FAIL" | "INFO";

export interface ConformanceCheck {
  code: string;
  id: string;
  title: string;
  spec: string;
  status: CheckStatus;
  detail: string;
}

export interface InspectionResult {
  siteUrl: string;
  manifestUrl: string;
  networkUrl: string | null;
  fetchedAt: string;
  manifest: AgentManifest | null;
  network: AgentNetwork | null;
  linksJson: Record<string, unknown> | null;
  nsdeployJson: Record<string, unknown> | null;
  checks: ConformanceCheck[];
  summary: {
    passed: number;
    warned: number;
    failed: number;
    total: number;
    overall: "PASS" | "FAIL";
  };
  corsManifest: string | null;
  corsNetwork: string | null;
}

export interface DemoPeer {
  id: string;
  name: string;
  shortName: string;
  url: string;
  color: string;
  role: string;
  network: string;
  frontMan: string;
}

export type ProtocolEventType =
  | "MANIFEST_FETCH"
  | "NETWORK_RESOLVE"
  | "CONSENT_PROMPT"
  | "CONSENT_GRANTED"
  | "AGENT_DELEGATE"
  | "TOOL_CALL"
  | "SLY_DATA_HANDOFF"
  | "CONSENT_IRREVERSIBLE"
  | "WORKFLOW_COMPLETE";

export interface CrossSiteStep {
  id: string;
  timestamp: string;
  type: ProtocolEventType;
  from: string;
  to: string;
  title: string;
  summary: string;
  latencyMs: number;
  payload: Record<string, unknown>;
}
