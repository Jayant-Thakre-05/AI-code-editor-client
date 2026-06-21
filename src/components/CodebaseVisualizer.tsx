// client/src/components/CodebaseVisualizer.tsx

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { CodebaseGraph, GraphNode, GraphEdge } from "../services/codebaseAnalyzer";
import type { CodebaseStatus } from "../hooks/useCodebaseAnalyzer";

// ── node colours by type ────────────────────────────────────────────────────
const NODE_COLORS: Record<GraphNode["type"], { bg: string; border: string; text: string }> = {
  function: { bg: "#667eea", border: "#4c5fd5", text: "#fff" },
  variable: { bg: "#00c853", border: "#00a040", text: "#fff" },
  class:    { bg: "#f093fb", border: "#d070d8", text: "#fff" },
  import:   { bg: "#f59e0b", border: "#d97706", text: "#fff" },
};

const EDGE_COLORS: Record<GraphEdge["label"], string> = {
  calls:   "#667eea",
  reads:   "#00c853",
  writes:  "#ef4444",
  imports: "#f59e0b",
  returns: "#a855f7",
};

// ── layout: simple force-directed positions ─────────────────────────────────
interface PositionedNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function initPositions(nodes: GraphNode[], width: number, height: number): PositionedNode[] {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.35;

  return nodes.map((n, i) => {
    const angle = (2 * Math.PI * i) / nodes.length;
    return {
      ...n,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
      vx: 0,
      vy: 0,
    };
  });
}

function runForce(nodes: PositionedNode[], edges: GraphEdge[], width: number, height: number): PositionedNode[] {
  const k = 120;
  const updated = nodes.map((n) => ({ ...n }));

  // repulsion
  for (let i = 0; i < updated.length; i++) {
    for (let j = i + 1; j < updated.length; j++) {
      const dx = updated[j].x - updated[i].x;
      const dy = updated[j].y - updated[i].y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = (k * k) / dist;
      updated[i].vx -= (force * dx) / dist;
      updated[i].vy -= (force * dy) / dist;
      updated[j].vx += (force * dx) / dist;
      updated[j].vy += (force * dy) / dist;
    }
  }

  // attraction along edges
  edges.forEach((e) => {
    const src = updated.find((n) => n.id === e.from);
    const tgt = updated.find((n) => n.id === e.to);
    if (!src || !tgt) return;
    const dx = tgt.x - src.x;
    const dy = tgt.y - src.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const force = (dist * dist) / k;
    src.vx += (force * dx) / dist;
    src.vy += (force * dy) / dist;
    tgt.vx -= (force * dx) / dist;
    tgt.vy -= (force * dy) / dist;
  });

  // apply + clamp to canvas bounds
  const pad = 60;
  return updated.map((n) => ({
    ...n,
    x: Math.max(pad, Math.min(width - pad, n.x + n.vx * 0.3)),
    y: Math.max(pad, Math.min(height - pad, n.y + n.vy * 0.3)),
    vx: n.vx * 0.5,
    vy: n.vy * 0.5,
  }));
}

// ── canvas renderer ─────────────────────────────────────────────────────────
interface CanvasGraphProps {
  graph: CodebaseGraph;
}

function CanvasGraph({ graph }: CanvasGraphProps) {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const nodesRef   = useRef<PositionedNode[]>([]);
  const rafRef     = useRef<number>(0);
  const tickRef    = useRef(0);
  const [hoveredNode, setHoveredNode] = useState<PositionedNode | null>(null);

  const W = 860;
  const H = 420;

  // init nodes on graph change
  useEffect(() => {
    nodesRef.current = initPositions(graph.nodes, W, H);
    tickRef.current  = 0;
  }, [graph]);

  // animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    function draw() {
      // run force layout for first 80 ticks
      if (tickRef.current < 80) {
        nodesRef.current = runForce(nodesRef.current, graph.edges, W, H);
        tickRef.current++;
      }

      ctx.clearRect(0, 0, W, H);

      // draw edges
      graph.edges.forEach((e) => {
        const src = nodesRef.current.find((n) => n.id === e.from);
        const tgt = nodesRef.current.find((n) => n.id === e.to);
        if (!src || !tgt) return;

        const color = EDGE_COLORS[e.label] ?? "#999";
        ctx.strokeStyle = color;
        ctx.lineWidth   = 1.5;
        ctx.setLineDash([]);

        // arrow
        const angle = Math.atan2(tgt.y - src.y, tgt.x - src.x);
        const nodeR = 28;
        const ex    = tgt.x - nodeR * Math.cos(angle);
        const ey    = tgt.y - nodeR * Math.sin(angle);

        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // arrowhead
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 10 * Math.cos(angle - 0.4), ey - 10 * Math.sin(angle - 0.4));
        ctx.lineTo(ex - 10 * Math.cos(angle + 0.4), ey - 10 * Math.sin(angle + 0.4));
        ctx.closePath();
        ctx.fill();

        // edge label
        const mx = (src.x + tgt.x) / 2;
        const my = (src.y + tgt.y) / 2;
        ctx.fillStyle    = "#666";
        ctx.font         = "10px sans-serif";
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(e.label, mx, my - 8);
      });

      // draw nodes
      nodesRef.current.forEach((n) => {
        const colors  = NODE_COLORS[n.type] ?? NODE_COLORS.variable;
        const isHover = hoveredNode?.id === n.id;
        const r       = isHover ? 34 : 28;

        // shadow
        ctx.shadowColor   = colors.bg + "66";
        ctx.shadowBlur    = isHover ? 20 : 10;

        // circle
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle   = colors.bg;
        ctx.fill();
        ctx.strokeStyle = colors.border;
        ctx.lineWidth   = 2;
        ctx.stroke();
        ctx.shadowBlur  = 0;

        // label
        ctx.fillStyle    = colors.text;
        ctx.font         = `${isHover ? 11 : 10}px sans-serif`;
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        const maxW = r * 1.6;
        let label  = n.label;
        if (ctx.measureText(label).width > maxW) {
          while (ctx.measureText(label + "…").width > maxW && label.length > 0) {
            label = label.slice(0, -1);
          }
          label += "…";
        }
        ctx.fillText(label, n.x, n.y);

        // type badge
        ctx.fillStyle    = "rgba(255,255,255,0.25)";
        ctx.font         = "8px sans-serif";
        ctx.textAlign    = "center";
        ctx.fillText(n.type, n.x, n.y + r + 10);
      });

      rafRef.current = requestAnimationFrame(draw);
    }

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [graph, hoveredNode]);

  // hover detection
  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top)  * scaleY;

    const hit = nodesRef.current.find((n) => {
      const dx = n.x - mx;
      const dy = n.y - my;
      return Math.sqrt(dx * dx + dy * dy) <= 32;
    });
    setHoveredNode(hit ?? null);
  };

  return (
    <div style={{ position: "relative" }}>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredNode(null)}
        style={{ width: "100%", borderRadius: 12, cursor: hoveredNode ? "pointer" : "default" }}
      />

      {/* tooltip */}
      {hoveredNode && (
        <div style={{
          position: "absolute", bottom: 12, left: 12,
          background: "rgba(0,0,0,0.8)", color: "#fff",
          padding: "8px 12px", borderRadius: 8, fontSize: 12,
          maxWidth: 260, pointerEvents: "none",
        }}>
          <strong>{hoveredNode.label}</strong>
          <span style={{ marginLeft: 6, opacity: 0.6 }}>{hoveredNode.type}</span>
          {hoveredNode.description && (
            <p style={{ margin: "4px 0 0", opacity: 0.85, lineHeight: 1.4 }}>
              {hoveredNode.description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── legend ──────────────────────────────────────────────────────────────────
function Legend() {
  const nodeTypes = Object.entries(NODE_COLORS) as [GraphNode["type"], typeof NODE_COLORS[GraphNode["type"]]][];
  const edgeTypes = Object.entries(EDGE_COLORS) as [GraphEdge["label"], string][];

  return (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 12, fontSize: 11 }}>
      <div>
        <p style={{ fontWeight: 700, color: "#9ca3af", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Nodes</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {nodeTypes.map(([type, c]) => (
            <span key={type} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: c.bg, display: "inline-block" }} />
              {type}
            </span>
          ))}
        </div>
      </div>
      <div>
        <p style={{ fontWeight: 700, color: "#9ca3af", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Edges</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {edgeTypes.map(([label, color]) => (
            <span key={label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 16, height: 2, background: color, display: "inline-block" }} />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── main export ─────────────────────────────────────────────────────────────
interface Props {
  status:  CodebaseStatus;
  graph:   CodebaseGraph | null;
  error:   string | null;
  onAnalyze: () => void;
}

export function CodebaseVisualizer({ status, graph, error, onAnalyze }: Props) {
  return (
    <div style={{
      marginTop: 20,
      background: "rgba(255,255,255,0.98)",
      border: "2px solid #667eea",
      borderRadius: 20,
      padding: 24,
      boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
      animation: "slideDown 0.35s ease",
    }}>
      <style>{`@keyframes slideDown { from { opacity:0; transform:translateY(-16px) } to { opacity:1; transform:translateY(0) } }`}</style>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{
          fontSize: "1.1rem", fontWeight: "bold", margin: 0,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>
          🔍 Codebase Visualizer
        </h3>

        <button
          onClick={onAnalyze}
          disabled={status === "analyzing"}
          style={{
            padding: "8px 20px", borderRadius: 50, border: "none",
            cursor: status === "analyzing" ? "not-allowed" : "pointer",
            fontWeight: "bold", fontSize: "0.85rem",
            background: status === "analyzing"
              ? "#ccc"
              : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            boxShadow: status === "analyzing" ? "none" : "0 4px 15px rgba(102,126,234,0.4)",
          }}
        >
          {status === "analyzing" ? "🔄 Analyzing..." : "⚡ Analyze Code"}
        </button>
      </div>

      {/* error */}
      {error && (
        <div style={{
          padding: "10px 14px", borderRadius: 8, fontSize: 12,
          background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444",
        }}>
          ⚠ {error}
        </div>
      )}

      {/* idle state */}
      {status === "idle" && !graph && (
        <div style={{
          height: 180, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 12,
          color: "#9ca3af", fontSize: 14,
        }}>
          <span style={{ fontSize: 40 }}>🗺️</span>
          <p style={{ margin: 0 }}>Click <strong>Analyze Code</strong> to generate the visual graph</p>
        </div>
      )}

      {/* analyzing */}
      {status === "analyzing" && (
        <div style={{
          height: 180, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 16, color: "#667eea",
        }}>
          <div style={{
            width: 40, height: 40, border: "3px solid #e5e7eb",
            borderTop: "3px solid #667eea", borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
          <p style={{ margin: 0, fontSize: 14 }}>AI is mapping your codebase…</p>
        </div>
      )}

      {/* graph */}
      {graph && status !== "analyzing" && (
        <>
          {/* summary */}
          <div style={{
            padding: "10px 14px", borderRadius: 10, marginBottom: 16,
            background: "linear-gradient(135deg, #f0f4ff 0%, #faf0ff 100%)",
            border: "1px solid #e0e7ff", fontSize: 13, color: "#4b5563", lineHeight: 1.6,
          }}>
            📝 {graph.summary}
          </div>

          {/* stats row */}
          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            {[
              { label: "Nodes", value: graph.nodes.length, color: "#667eea" },
              { label: "Edges", value: graph.edges.length, color: "#764ba2" },
              { label: "Functions", value: graph.nodes.filter(n => n.type === "function").length, color: "#00c853" },
              { label: "Variables", value: graph.nodes.filter(n => n.type === "variable").length, color: "#f59e0b" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{
                flex: 1, textAlign: "center", padding: "8px",
                background: "#f9fafb", borderRadius: 8, border: "1px solid #e5e7eb",
              }}>
                <div style={{ fontSize: 20, fontWeight: "bold", color }}>{value}</div>
                <div style={{ fontSize: 11, color: "#9ca3af" }}>{label}</div>
              </div>
            ))}
          </div>

          <CanvasGraph graph={graph} />
          <Legend />
        </>
      )}
    </div>
  );
}