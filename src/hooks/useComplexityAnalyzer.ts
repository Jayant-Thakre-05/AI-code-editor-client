// client/src/hooks/useComplexityAnalyzer.ts

import { useCallback, useEffect, useRef, useState } from "react";
import {
  analyzeComplexity,
  type ComplexityResult,
  type SupportedLanguage,
} from "../services/complexityService";

export type AnalysisStatus = "idle" | "analyzing" | "done" | "error";

export interface HistoryEntry {
  tc_avg: string;
  sc_total: string;
  time: string;
}

const DEBOUNCE_MS = 1500;   // wait 1.5s after user stops typing
const MIN_LENGTH  = 10;     // ignore tiny snippets

export function useComplexityAnalyzer(
  code: string,
  language: SupportedLanguage
) {
  const [status,         setStatus]         = useState<AnalysisStatus>("idle");
  const [result,         setResult]         = useState<ComplexityResult | null>(null);
  const [previousResult, setPreviousResult] = useState<ComplexityResult | null>(null);
  const [history,        setHistory]        = useState<HistoryEntry[]>([]);
  const [errorMessage,   setErrorMessage]   = useState<string | null>(null);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRunning     = useRef(false);

  const run = useCallback(
    async (codeToAnalyze: string) => {
      if (isRunning.current) return;
      isRunning.current = true;
      setStatus("analyzing");
      setErrorMessage(null);

      try {
        const fresh = await analyzeComplexity(codeToAnalyze, language);

        setResult((prev) => {
          setPreviousResult(prev);
          return fresh;
        });

        setHistory((prev) => {
          const entry: HistoryEntry = {
            tc_avg:   fresh.tc_avg,
            sc_total: fresh.sc_total,
            time:     new Date().toLocaleTimeString("en", {
              hour:   "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
          };
          const next = [...prev, entry];
          return next.length > 8 ? next.slice(-8) : next;
        });

        setStatus("done");
      } catch (e) {
        setStatus("error");
        setErrorMessage(e instanceof Error ? e.message : "Unknown error");
      } finally {
        isRunning.current = false;
      }
    },
    [language]
  );

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (code.trim().length < MIN_LENGTH) {
      setStatus("idle");
      return;
    }

    setStatus("analyzing");
    debounceTimer.current = setTimeout(() => run(code), DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [code, language, run]);

  return { status, result, previousResult, history, errorMessage };
}