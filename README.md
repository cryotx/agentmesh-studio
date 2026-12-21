# AgentMesh Studio

![Open Agentic Web Stage-1](https://img.shields.io/badge/Open_Agentic_Web-Stage_1_PASS-10b981?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-3b82f6?style=flat-square)

**Open Agentic Web Inspector, Stage-1 Conformance Validator & Cross-Site Multi-Agent Collaboration Sandbox**

- **Live Agentic Website**: https://cryotx.github.io/agentmesh-studio/
- **Agent Manifest**: https://cryotx.github.io/agentmesh-studio/agent-manifest.json
- **Repository**: https://github.com/cryotx/agentmesh-studio

Built for the **Open Agentic Web Challenge** (Cognizant AI Labs · MIT NANDA · Mozilla.ai).

## What It Is
AgentMesh Studio is both:
1. A **100% Stage-1 conformant Open Agentic Website** — publishing `agent-manifest.json`, `agentmesh_studio.network.json`, `site-actions.js`, `.well-known/nsdeploy.json`, `links.json`, and the official Cognizant browser `runtime/`, passing `conformance/check_site.mjs` (all file checks + Chrome page checks `P1/P3/P4/P5/P6`), **AND**
2. A **reusable open-source developer studio** for the entire Open Agentic Web community.

## Core Features
- **Spec Inspector & Topology Visualizer**: Inspect any Open Agentic Website URL (or paste custom manifest/network JSON), run 20 Stage-1 conformance checks (`S1–S2`, `M1–M5`, `L1`, `N1–N12`, `F1`), and explore an interactive 3-tier SVG Neuro SAN agent network topology graph.
- **Cross-Site Multi-Agent Collaboration Sandbox**: Ships 3 standalone, spec-conforming demo peer sites under `demos/` (`VoyageGrid Trip Planner`, `FinGuard Policy & Budget Auditor`, and `ChronoSync Schedule Coordinator`) with 1-click live cross-site orchestration, §3.2 origin consent gating, `sly_data` private context handoffs, §3.1 irreversible action confirmation, and a live Protocol Trace Inspector.
- **Dual-Mode In-Browser Runtime Console**:
  - **Official Cognizant Browser Runtime (BYOK)**: Supports Otari, OpenRouter, OpenAI, Gemini, Anthropic, and custom OpenAI-compatible routers with strict key isolation.
  - **Zero-Key Instant Demo Runner**: Executes real grounded `site-actions.js` tools locally in under 3 seconds with zero API key required.
- **Community Starter Kit & Compliance Badge Generator**: Generate ready-to-deploy `agent-manifest.json`, `.network.json`, `site-actions.js`, `.well-known/nsdeploy.json`, and a Stage-1 Compliance Badge for any site.

## Quick Start
```bash
npm install
npm run dev      # local dev server
npm run build    # static production bundle in dist/
```

## License
MIT
