// client/src/hooks/useCodebaseAnalyzer.ts

import { useCallback, useRef, useState } from "react";
import { analyzeCodebase, type CodebaseGraph } from "../services/codebaseAnalyzer";

export type CodebaseStatus = "idle" | "analyzing" | "done" | "error";

export function useCodebaseAnalyzer() {
  const [status, setStatus]   = useState<CodebaseStatus>("idle");
  const [graph, setGraph]     = useState<CodebaseGraph | null>(null);
  const [error, setError]     = useState<string | null>(null);
  const isRunning             = useRef(false);

  const analyze = useCallback(async (code: string, language: string) => {
    if (isRunning.current) return;
    if (code.trim().length < 10) return;

    isRunning.current = true;
    setStatus("analyzing");
    setError(null);

    try {
      const result = await analyzeCodebase(code, language);
      setGraph(result);
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
      setStatus("error");
    } finally {
      isRunning.current = false;
    }
  }, []);

  const reset = useCallback(() => {
    setGraph(null);
    setStatus("idle");
    setError(null);
  }, []);

  return { status, graph, error, analyze, reset };
}