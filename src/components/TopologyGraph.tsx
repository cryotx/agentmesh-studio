import { useMemo, useState } from "react";
import { Bot, Cpu, Globe, Wrench, Shield } from "lucide-react";
import type { AgentManifest, AgentNetwork, AgentToolDef } from "../types/spec";

interface Props {
  manifest: AgentManifest | null;
  network: AgentNetwork | null;
}

interface GraphNode {
  id: string;
  label: string;
  kind: "front" | "agent" | "tool" | "peer";
  x: number;
  y: number;
  def?: AgentToolDef;
}

interface GraphEdge {
  from: string;
  to: string;
  kind: "delegate" | "tool" | "peer";
}

export function TopologyGraph({ manifest, network }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { nodes, edges, width, height } = useMemo(() => {
    const tools = network?.tools || [];
    const frontName = manifest?.networks?.[0]?.front_man;

    const frontNodes: AgentToolDef[] = [];
    const subAgents: AgentToolDef[] = [];
    const groundedTools: AgentToolDef[] = [];
    const peerUrls = new Set<string>();

    for (const t of tools) {
      if (t.name === frontName) {
        frontNodes.push(t);
      } else if (typeof t.instructions === "string") {
        subAgents.push(t);
      } else {
        groundedTools.push(t);
      }
      for (const ref of t.tools || []) {
        if (ref.startsWith("http://") || ref.startsWith("https://")) {
          peerUrls.add(ref);
        }
      }
    }

    const W = 760;
    const H = 370;
    const outNodes: GraphNode[] = [];
    const outEdges: GraphEdge[] = [];

    const placeRow = (items: Array<{ id: string; label: string; kind: GraphNode["kind"]; def?: AgentToolDef }>, y: number) => {
      const count = items.length;
      if (count === 0) return;
      const pad = 74;
      const usable = W - pad * 2;
      const step = count === 1 ? 0 : usable / (count - 1);
      items.forEach((item, i) => {
        const x = count === 1 ? W / 2 : pad + step * i;
        outNodes.push({ ...item, x, y });
      });
    };

    placeRow(
      frontNodes.map((a) => ({ id: a.name, label: a.name, kind: "front", def: a })),
      56
    );

    const midRow = [
      ...subAgents.map((a) => ({ id: a.name, label: a.name, kind: "agent" as const, def: a })),
      ...Array.from(peerUrls).map((u) => ({
        id: u,
        label: network?.link_labels?.[u] || u.split("/").pop() || u,
        kind: "peer" as const,
      })),
    ];
    placeRow(midRow, 178);

    const bottomRow = groundedTools.slice(0, 7).map((t) => ({
      id: t.name,
      label: t.name.replace(/^website_/, ""),
      kind: "tool" as const,
      def: t,
    }));
    placeRow(bottomRow, 304);

    const nodeSet = new Set(outNodes.map((n) => n.id));
    for (const t of tools) {
      if (!nodeSet.has(t.name)) continue;
      for (const ref of t.tools || []) {
        if (!nodeSet.has(ref)) continue;
        const target = outNodes.find((n) => n.id === ref);
        outEdges.push({
          from: t.name,
          to: ref,
          kind: target?.kind === "peer" ? "peer" : target?.kind === "tool" ? "tool" : "delegate",
        });
      }
    }

    return { nodes: outNodes, edges: outEdges, width: W, height: H };
  }, [manifest, network]);

  const selected = nodes.find((n) => n.id === selectedId) || nodes[0] || null;

  if (!network || nodes.length === 0) {
    return (
      <div style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
        Load an Agentic Website to visualize its Neuro SAN agent topology.
      </div>
    );
  }

  const nodeColor = (kind: GraphNode["kind"]) => {
    if (kind === "front") return { fill: "#1d4ed8", stroke: "#60a5fa", badge: "FRONT-MAN" };
    if (kind === "agent") return { fill: "#5b21b6", stroke: "#a78bfa", badge: "SUB-AGENT" };
    if (kind === "peer") return { fill: "#0e7490", stroke: "#22d3ee", badge: "EXTERNAL PEER" };
    return { fill: "#065f46", stroke: "#34d399", badge: "GROUNDED TOOL" };
  };

  return (
    <div>
      <div
        style={{
          background: "radial-gradient(circle at 50% 0%, rgba(37,99,235,0.12), transparent 65%), #050914",
          border: "1px solid var(--border)",
          borderRadius: 10,
          overflow: "hidden",
        }}
      >
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
          <defs>
            <marker id="arrow-delegate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#60a5fa" />
            </marker>
            <marker id="arrow-tool" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
            </marker>
            <marker id="arrow-peer" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
            </marker>
          </defs>

          {/* Subtle tier labels */}
          <text x="14" y="22" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">TIER 1 · FRONT-MAN</text>
          <text x="14" y="144" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">TIER 2 · SPECIALIST AGENTS / PEERS</text>
          <text x="14" y="268" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">TIER 3 · GROUNDED SITE ACTIONS</text>

          {/* Edges */}
          {edges.map((e, idx) => {
            const from = nodes.find((n) => n.id === e.from);
            const to = nodes.find((n) => n.id === e.to);
            if (!from || !to) return null;
            const y1 = from.y + 22;
            const y2 = to.y - 24;
            const midY = (y1 + y2) / 2;
            const path = `M ${from.x} ${y1} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${y2}`;
            const color = e.kind === "peer" ? "#22d3ee" : e.kind === "tool" ? "#34d399" : "#60a5fa";
            const isHighlighted = selected && (selected.id === e.from || selected.id === e.to);
            return (
              <path
                key={idx}
                d={path}
                fill="none"
                stroke={color}
                strokeWidth={isHighlighted ? 2.2 : 1.3}
                strokeOpacity={isHighlighted ? 0.95 : 0.4}
                markerEnd={`url(#arrow-${e.kind})`}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((n) => {
            const style = nodeColor(n.kind);
            const isSelected = selected?.id === n.id;
            const boxW = n.kind === "tool" ? 124 : 168;
            const boxH = 42;
            return (
              <g
                key={n.id}
                transform={`translate(${n.x - boxW / 2}, ${n.y - boxH / 2})`}
                onClick={() => setSelectedId(n.id)}
                style={{ cursor: "pointer" }}
              >
                <rect
                  width={boxW}
                  height={boxH}
                  rx="9"
                  fill={isSelected ? style.fill : "#0f172a"}
                  stroke={style.stroke}
                  strokeWidth={isSelected ? 2.2 : 1.2}
                />
                <text
                  x={boxW / 2}
                  y="16"
                  textAnchor="middle"
                  fill={style.stroke}
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {style.badge}
                </text>
                <text
                  x={boxW / 2}
                  y="32"
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {n.label.length > 20 ? n.label.slice(0, 18) + "…" : n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      {selected && (
        <div
          style={{
            marginTop: 14,
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: 10,
            padding: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {selected.kind === "front" && <Bot size={16} color="#60a5fa" />}
              {selected.kind === "agent" && <Cpu size={16} color="#a78bfa" />}
              {selected.kind === "tool" && <Wrench size={16} color="#34d399" />}
              {selected.kind === "peer" && <Globe size={16} color="#22d3ee" />}
              <span className="mono" style={{ fontWeight: 600, fontSize: 13 }}>{selected.id}</span>
            </div>
            <span className="pill info">{nodeColor(selected.kind).badge}</span>
          </div>

          {selected.def?.function?.description && (
            <p style={{ margin: "0 0 8px", color: "var(--text-muted)", fontSize: 12.5 }}>
              {selected.def.function.description}
            </p>
          )}

          {selected.def?.instructions && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4, textTransform: "uppercase" }}>
                Agent Instructions
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "#cbd5e1",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: "8px 10px",
                  maxHeight: 96,
                  overflowY: "auto",
                }}
              >
                {selected.def.instructions}
              </div>
            </div>
          )}

          {selected.def?.allow && (
            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Shield size={13} color="#fbbf24" />
              <span style={{ fontSize: 11.5, color: "#fbbf24" }}>sly_data boundaries:</span>
              {[
                ...(selected.def.allow.to_downstream?.sly_data || []),
                ...(selected.def.allow.from_downstream?.sly_data || []),
              ].map((field, i) => (
                <code key={i} style={{ fontSize: 11, background: "var(--amber-soft)", color: "#fcd34d", padding: "1px 6px", borderRadius: 4 }}>
                  {field}
                </code>
              ))}
            </div>
          )}

          {selected.def?.toolbox && (
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Grounded runtime binding: <code style={{ color: "#34d399" }}>{selected.def.toolbox}</code>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
