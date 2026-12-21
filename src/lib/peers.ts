import type { CrossSiteStep, DemoPeer } from "../types/spec";
import { inspectSiteUrl } from "./conformance";

export const SITE_PRESETS = [
  { label: "This Site (AgentMesh Studio)", url: "./", tag: "Self" },
  { label: "VoyageGrid Trip Planner", url: "./demos/voyage-planner/", tag: "Peer 1" },
  { label: "FinGuard Budget Auditor", url: "./demos/budget-auditor/", tag: "Peer 2" },
  { label: "ChronoSync Calendar", url: "./demos/calendar-sync/", tag: "Peer 3" },
];

export const DEMO_PEERS: DemoPeer[] = [
  {
    id: "voyage-planner",
    name: "VoyageGrid Trip Planner",
    shortName: "VoyageGrid",
    url: "./demos/voyage-planner/",
    color: "#0ea5e9",
    role: "Destination quotes & itinerary drafting",
    network: "voyage_planner",
    frontMan: "trip_concierge",
  },
  {
    id: "budget-auditor",
    name: "FinGuard Policy & Budget Auditor",
    shortName: "FinGuard",
    url: "./demos/budget-auditor/",
    color: "#10b981",
    role: "Corporate policy caps & expense holds",
    network: "budget_auditor",
    frontMan: "policy_auditor",
  },
  {
    id: "calendar-sync",
    name: "ChronoSync Schedule Coordinator",
    shortName: "ChronoSync",
    url: "./demos/calendar-sync/",
    color: "#8b5cf6",
    role: "Conflict resolution & travel blocks",
    network: "calendar_sync",
    frontMan: "schedule_coordinator",
  },
];

export interface SandboxScenario {
  id: string;
  title: string;
  prompt: string;
  destination: string;
  dates: string;
  budgetCapUsd: number;
  estimatedCostUsd: number;
  flightUsd: number;
  hotelUsd: number;
  perDiemUsd: number;
  bookingRef: string;
  holdCode: string;
  calendarSlot: string;
}

export const SANDBOX_SCENARIOS: SandboxScenario[] = [
  {
    id: "lisbon-summit",
    title: "Lisbon Tech Summit (3 Days · $1,800 Cap)",
    prompt:
      "Plan a 3-day Lisbon Tech Summit trip in Feb 2027, verify it fits our $1,800 corporate travel cap, and reserve a conflict-free calendar window.",
    destination: "Lisbon, Portugal",
    dates: "2027-02-15 → 2027-02-17",
    budgetCapUsd: 1800,
    estimatedCostUsd: 1660,
    flightUsd: 780,
    hotelUsd: 640,
    perDiemUsd: 240,
    bookingRef: "VG-LIS-9042",
    holdCode: "FG-HOLD-3318",
    calendarSlot: "Mon Feb 15 – Wed Feb 17, 2027 (0 conflicts)",
  },
  {
    id: "tokyo-devconf",
    title: "Tokyo AI DevConf (4 Days · $2,600 Cap)",
    prompt:
      "Coordinate a 4-day Tokyo AI DevConf trip in Mar 2027 under a $2,600 budget, check hotel tier compliance, and block out travel days.",
    destination: "Tokyo, Japan",
    dates: "2027-03-08 → 2027-03-11",
    budgetCapUsd: 2600,
    estimatedCostUsd: 2420,
    flightUsd: 1180,
    hotelUsd: 920,
    perDiemUsd: 320,
    bookingRef: "VG-TYO-4419",
    holdCode: "FG-HOLD-7721",
    calendarSlot: "Mon Mar 8 – Thu Mar 11, 2027 (0 conflicts)",
  },
];

function nowStamp() {
  return new Date().toLocaleTimeString("en-US", { hour12: false });
}

export async function buildCrossSiteSteps(scenario: SandboxScenario): Promise<CrossSiteStep[]> {
  // Real HTTP fetch of all 3 standalone peer sites' agent-manifest.json and .network.json!
  const t0 = performance.now();
  const [voyage, finguard, chrono] = await Promise.all(DEMO_PEERS.map((p) => inspectSiteUrl(p.url)));
  const fetchMs = Math.max(12, Math.round(performance.now() - t0));

  return [
    {
      id: "step-1",
      timestamp: nowStamp(),
      type: "MANIFEST_FETCH",
      from: "agentmesh_studio",
      to: "voyage-planner",
      title: "Discover Peer Manifests (./demos/*/agent-manifest.json)",
      summary: `Fetched 3 live static peer manifests & Neuro SAN networks (${voyage.summary.passed + finguard.summary.passed + chrono.summary.passed} Stage-1 checks passed).`,
      latencyMs: fetchMs,
      payload: {
        protocol: "nsdeploy-link/v1",
        discovered: [
          { peer: voyage.manifest?.brand, network: voyage.manifest?.networks?.[0]?.name, front_man: voyage.manifest?.networks?.[0]?.front_man, status: voyage.summary.overall },
          { peer: finguard.manifest?.brand, network: finguard.manifest?.networks?.[0]?.name, front_man: finguard.manifest?.networks?.[0]?.front_man, status: finguard.summary.overall },
          { peer: chrono.manifest?.brand, network: chrono.manifest?.networks?.[0]?.name, front_man: chrono.manifest?.networks?.[0]?.front_man, status: chrono.summary.overall },
        ],
      },
    },
    {
      id: "step-2",
      timestamp: nowStamp(),
      type: "CONSENT_GRANTED",
      from: "visitor",
      to: "agentmesh_studio",
      title: "Origin Consent Approved (§3.2 / §4)",
      summary: "Visitor approved cross-site contact with VoyageGrid, FinGuard, and ChronoSync; API key stays strictly on caller LLM router.",
      latencyMs: 18,
      payload: {
        consentScope: ["voyage_planner", "budget_auditor", "calendar_sync"],
        keyIsolation: "CALLER_ROUTER_ONLY",
        piiRedacted: true,
      },
    },
    {
      id: "step-3",
      timestamp: nowStamp(),
      type: "AGENT_DELEGATE",
      from: "agentmesh_studio",
      to: "calendar-sync",
      title: "ChronoSync: Find Conflict-Free Window",
      summary: `schedule_coordinator → website_find_optimal_window returned ${scenario.calendarSlot}.`,
      latencyMs: 64,
      payload: {
        targetNetwork: "calendar_sync",
        agent: "schedule_coordinator",
        tool: "website_find_optimal_window",
        result: {
          ok: true,
          window: scenario.dates,
          conflicts: 0,
          recommendation: scenario.calendarSlot,
        },
      },
    },
    {
      id: "step-4",
      timestamp: nowStamp(),
      type: "SLY_DATA_HANDOFF",
      from: "calendar-sync",
      to: "voyage-planner",
      title: "sly_data Handoff → VoyageGrid Itinerary Draft",
      summary: `Passed private context { date_window: "${scenario.dates}" } to trip_concierge → website_draft_itinerary ($${scenario.estimatedCostUsd}).`,
      latencyMs: 92,
      payload: {
        sly_data: { date_window: scenario.dates, budget_cap_usd: scenario.budgetCapUsd },
        targetNetwork: "voyage_planner",
        agent: "trip_concierge",
        subAgent: "itinerary_builder",
        tool: "website_draft_itinerary",
        quote: {
          destination: scenario.destination,
          flightUsd: scenario.flightUsd,
          hotelUsd: scenario.hotelUsd,
          perDiemUsd: scenario.perDiemUsd,
          totalUsd: scenario.estimatedCostUsd,
        },
      },
    },
    {
      id: "step-5",
      timestamp: nowStamp(),
      type: "TOOL_CALL",
      from: "voyage-planner",
      to: "budget-auditor",
      title: "FinGuard: Corporate Travel Policy Audit",
      summary: `policy_auditor → website_audit_trip_budget: COMPLIANT ($${scenario.estimatedCostUsd} ≤ $${scenario.budgetCapUsd} cap, $${scenario.budgetCapUsd - scenario.estimatedCostUsd} headroom).`,
      latencyMs: 71,
      payload: {
        targetNetwork: "budget_auditor",
        agent: "policy_auditor",
        tool: "website_audit_trip_budget",
        result: {
          ok: true,
          policyStatus: "COMPLIANT",
          capUsd: scenario.budgetCapUsd,
          quotedUsd: scenario.estimatedCostUsd,
          headroomUsd: scenario.budgetCapUsd - scenario.estimatedCostUsd,
          hotelTierCheck: "PASS",
        },
      },
    },
    {
      id: "step-6",
      timestamp: nowStamp(),
      type: "CONSENT_IRREVERSIBLE",
      from: "agentmesh_studio",
      to: "visitor",
      title: "Irreversible Actions Gated (§3.1)",
      summary: `Prepared confirmation bundle for confirm_itinerary (${scenario.bookingRef}), approve_expense_hold (${scenario.holdCode}), and reserve_calendar_block.`,
      latencyMs: 25,
      payload: {
        gatedActions: [
          { site: "VoyageGrid", action: "confirm_itinerary", effect: "irreversible", ref: scenario.bookingRef },
          { site: "FinGuard", action: "approve_expense_hold", effect: "irreversible", ref: scenario.holdCode },
          { site: "ChronoSync", action: "reserve_calendar_block", effect: "irreversible", window: scenario.dates },
        ],
        status: "AWAITING_VISITOR_CONFIRMATION",
      },
    },
  ];
}
