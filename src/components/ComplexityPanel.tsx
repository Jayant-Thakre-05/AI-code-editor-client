// client/src/components/ComplexityPanel.tsx

import React from "react";
import type { ComplexityResult } from "../services/complexityService";
import type { AnalysisStatus, HistoryEntry } from "../hooks/useComplexityAnalyzer";

// ── complexity helpers ──────────────────────────────────────────────────────
const ORDER = [
  "O(1)", "O(log n)", "O(n)", "O(n log n)",
  "O(n²)", "O(n³)", "O(2ⁿ)", "O(n!)",
];

function rank(n: string) {
  const i = ORDER.indexOf(n);
  return i === -1 ? 99 : i;
}

function grade(n: string): "good" | "ok" | "bad" {
  const r = rank(n);
  if (r <= 2) return "good";
  if (r <= 4) return "ok";
  return "bad";
}

function delta(before: string, after: string): "improved" | "degraded" | "unchanged" {
  const d = rank(after) - rank(before);
  return d < 0 ? "improved" : d > 0 ? "degraded" : "unchanged";
}

// ── styles ──────────────────────────────────────────────────────────────────
const BADGE_STYLE: Record<string, React.CSSProperties> = {
  good: { background: "#EAF3DE", color: "#27500A", border: "1px solid #C0DD97" },
  ok:   { background: "#FAEEDA", color: "#633806", border: "1px solid #FAC775" },
  bad:  { background: "#FCEBEB", color: "#791F1F", border: "1px solid #F7C1C1" },
  base: { background: "#f3f4f6", color: "#374151", border: "1px solid #d1d5db" },
};

const DELTA_STYLE = {
  improved:  { background: "#EAF3DE", color: "#27500A" },
  degraded:  { background: "#FCEBEB", color: "#791F1F" },
  unchanged: { background: "#f3f4f6", color: "#6b7280" },
};

const ARROW = { improved: "↓", degraded: "↑", unchanged: "=" };

// ── small reusable components ───────────────────────────────────────────────
function Badge({ value }: { value: string }) {
  const isMissing = !value || value === "—";
  const currentGrade = isMissing ? "base" : grade(value);
  const style: React.CSSProperties = {
    ...(BADGE_STYLE[currentGrade] ?? BADGE_STYLE.base),
    fontFamily:   "monospace",
    fontSize:     12,
    padding:      "2px 8px",
    borderRadius: 6,
    fontWeight:   600,
  };
  return <span style={style}>{value || "—"}</span>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 6 }}>
      <span style={{ fontSize: 12, color: "#6b7280" }}>{label}</span>
      <Badge value={value} />
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
      textTransform: "uppercase", color: "#9ca3af", marginBottom: 8,
    }}>
      {children}
    </p>
  );
}

// ── main panel ──────────────────────────────────────────────────────────────
interface Props {
  status:         AnalysisStatus;
  result:         ComplexityResult | null;
  previousResult: ComplexityResult | null;
  history:        HistoryEntry[];
  errorMessage:   string | null;
}

export function ComplexityPanel({
  status, result, previousResult, history, errorMessage,
}: Props) {

  const STATUS_COLOR = {
    idle:      "#9ca3af",
    analyzing: "#f59e0b",
    done:      "#10b981",
    error:     "#ef4444",
  };

  const STATUS_LABEL = {
    idle:      "Waiting for code…",
    analyzing: "Analyzing…",
    done:      "Analysis complete ✓",
    error:     "Error occurred",
  };

  return (
    <div style={{
      width: 300, fontFamily: "sans-serif",
      display: "flex", flexDirection: "column", gap: 12,
    }}>

      {/* ── status bar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{
          width: 8, height: 8, borderRadius: "50%",
          background: STATUS_COLOR[status], display: "inline-block",
          animation: status === "analyzing" ? "pulse 1s infinite" : "none",
        }} />
        <span style={{ fontSize: 11, color: "#6b7280" }}>
          {STATUS_LABEL[status]}
        </span>
      </div>

      {/* ── error box ── */}
      {errorMessage && (
        <div style={{
          fontSize: 11, color: "#ef4444",
          background: "#fef2f2", padding: "8px 12px",
          borderRadius: 8, border: "1px solid #fecaca",
        }}>
          ⚠ {errorMessage}
        </div>
      )}

      {/* ── complexity card ── */}
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden" }}>

        {/* time complexity */}
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #e5e7eb" }}>
          <SectionTitle>Time Complexity</SectionTitle>
          <Row label="Best case"  value={result?.tc_best  ?? "—"} />
          <Row label="Average"    value={result?.tc_avg   ?? "—"} />
          <Row label="Worst case" value={result?.tc_worst ?? "—"} />
        </div>

        {/* space complexity */}
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #e5e7eb" }}>
          <SectionTitle>Space Complexity</SectionTitle>
          <Row label="Auxiliary" value={result?.sc_aux   ?? "—"} />
          <Row label="Total"     value={result?.sc_total ?? "—"} />
        </div>

        {/* change delta */}
        <div style={{ padding: "12px 14px" }}>
          <SectionTitle>Change from last analysis</SectionTitle>
          {result && previousResult ? (
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {(
                [
                  ["Time (avg)", previousResult.tc_avg,   result.tc_avg],
                  ["Space",      previousResult.sc_total, result.sc_total],
                ] as [string, string, string][]
              ).map(([label, before, after]) => {
                const d = delta(before, after);
                return (
                  <span key={label} style={{
                    fontSize: 11, fontFamily: "monospace",
                    padding: "2px 7px", borderRadius: 4,
                    ...DELTA_STYLE[d],
                  }}>
                    {ARROW[d]} {label}: {before}→{after}
                  </span>
                );
              })}
            </div>
          ) : (
            <span style={{ fontSize: 11, color: "#9ca3af" }}>
              {result ? "First analysis" : "No analysis yet"}
            </span>
          )}
        </div>
      </div>

      {/* ── history strip ── */}
      <div>
        <SectionTitle>History</SectionTitle>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {history.length === 0 ? (
            <span style={{ fontSize: 11, color: "#9ca3af" }}>
              Analyses will appear here
            </span>
          ) : (
            history.map((h, i) => (
              <span key={i} style={{
                fontSize: 10, fontFamily: "monospace",
                padding: "2px 6px", borderRadius: 4,
                background: i === history.length - 1 ? "#e0f2fe" : "#f3f4f6",
                border: "1px solid #e5e7eb",
                color: i === history.length - 1 ? "#0369a1" : "#374151",
              }}>
                {h.tc_avg}/{h.sc_total}
              </span>
            ))
          )}
        </div>
      </div>

      {/* ── AI insight ── */}
      <div>
        <SectionTitle>AI Insight</SectionTitle>
        <div style={{
          background: "#f9fafb", border: "1px solid #e5e7eb",
          borderRadius: 8, padding: "10px 14px", minHeight: 70,
        }}>
          <p style={{ fontSize: 12, color: "#4b5563", lineHeight: 1.7, margin: 0 }}>
            {result?.insight ?? "Write some code and Gemini will explain the complexity, flag bottlenecks, and suggest improvements."}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
}