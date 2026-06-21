// client/src/pages/Home.tsx

import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useCodebaseAnalyzer } from "../hooks/useCodebaseAnalyzer";
import { CodebaseVisualizer } from "../components/CodebaseVisualizer";
import CodeEditor from "../components/CodeEditor";
import DrawDialog from "../components/DrawDialog";
import InputPanel from "../components/input";
import OutputPanel from "../components/output";

import { api } from "../services/api";
import {
  languages,
  type Language,
} from "../data/lang";

import { templates } from "../data/temp";

// ── AI Complexity ──────────────────────────────────────
import { useComplexityAnalyzer } from "../hooks/useComplexityAnalyzer";
import { ComplexityPanel } from "../components/ComplexityPanel";
import type { SupportedLanguage } from "../services/complexityService";

const Home = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [language, setLanguage] =
    useState<Language>(
      () => {
        const saved = localStorage.getItem("selectedLanguage");
        return (saved as Language) || "javascript";
      }
    );

  const [code, setCode] =
    useState(
      () => {
        const saved = localStorage.getItem("selectedCode");
        return saved || templates.javascript;
      }
    );

  const [stdin, setStdin] =
    useState(
      () => {
        const saved = localStorage.getItem("stdin");
        return saved || "";
      }
    );

  const [output, setOutput]       = useState("");
  const [loading, setLoading]     = useState(false);
  const [drawOpen, setDrawOpen]   = useState(false);
  const [sketchPreview, setSketchPreview] = useState<string | null>(null);

  // ── Codebase Visualizer toggle ──
  const [visualizerOn, setVisualizerOn] = useState(false);

  // ── maps editor language keys to Groq-friendly names ──
  const languageMap: Record<string, SupportedLanguage> = {
    javascript: "JavaScript",
    typescript: "TypeScript",
    python:     "Python",
    java:       "Java",
    cpp:        "C++",
  };

  const geminiLang: SupportedLanguage =
    languageMap[language] ?? "JavaScript";

  // ── AI complexity hook ──
  const {
    status,
    result,
    previousResult,
    history,
    errorMessage,
  } = useComplexityAnalyzer(code, geminiLang);

  // ── Codebase analyzer hook ──
  const {
    status: cbStatus,
    graph,
    error:  cbError,
    analyze,
    reset,
  } = useCodebaseAnalyzer();

  useEffect(() => {
    localStorage.setItem("selectedLanguage", language);
    localStorage.setItem("selectedCode", code);
    localStorage.setItem("stdin", stdin);
  }, [language, code, stdin]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang as Language);
    setCode(templates[lang as keyof typeof templates]);
  };

  const runCode = async () => {
    try {
      setLoading(true);
      const response = await api.post("/execute", {
        source_code: code,
        language_id: languages[language],
        stdin,
      });
      setOutput(response.data.output);
    } catch (error: unknown) {
      setOutput(
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message || (error as Error).message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)",
        padding: "0",
      }}
    >
      {/* ── Top Navigation Bar ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "15px 30px",
          background: "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(10px)",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
          position: "sticky",
          top: 0,
          zIndex: 1000,
        }}
      >
       <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
  {user?.picture ? (
    <img
      src={user.picture}
      alt="Profile"
      style={{
        width: "50px",
        height: "50px",
        borderRadius: "50%",
        objectFit: "cover",
        boxShadow: "0 4px 15px rgba(102, 126, 234, 0.4)",
      }}
    />
  ) : (
    <div
      style={{
        width: "50px",
        height: "50px",
        borderRadius: "50%",
        background:
          "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        fontSize: "1.5rem",
        fontWeight: "bold",
        boxShadow: "0 4px 15px rgba(102, 126, 234, 0.4)",
      }}
    >
      {user?.firstName?.[0]?.toUpperCase()}
    </div>
  )}

  <div>
    <div
      style={{
        fontWeight: "bold",
        fontSize: "1.1rem",
        color: "#333",
      }}
    >
      {user?.firstName || "Guest"} {user?.lastName}
    </div>

    <div
      style={{
        fontSize: "0.9rem",
        color: "#666",
      }}
    >
      {user?.email}
    </div>
  </div>
</div>

        {/* Logout button */}
        <button
          onClick={handleLogout}
          style={{
            padding: "12px 20px",
            background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%)",
            color: "white",
            border: "none",
            borderRadius: "25px",
            fontSize: "1rem",
            fontWeight: "bold",
            cursor: "pointer",
            boxShadow: "0 4px 15px rgba(255, 107, 107, 0.4)",
            transition: "all 0.3s",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
          onMouseOver={(e) =>
            (e.currentTarget.style.transform = "translateY(-2px)")
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.transform = "translateY(0)")
          }
        >
          🚪 Exit
        </button>
      </div>

      {/* ── Main Content ── */}
      <div
        style={{
          maxWidth: "1600px",
          margin: "30px auto",
          padding: "0 20px",
        }}
      >
        <div
          style={{
            background: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(10px)",
            borderRadius: "30px",
            padding: "30px",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.2)",
          }}
        >
          {/* Title */}
          <h2
            style={{
              textAlign: "center",
              marginBottom: "25px",
              fontSize: "2rem",
              fontWeight: "bold",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            🎨 Code Playground 🎨
          </h2>

          {/* ── Language Bubbles ── */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "25px",
              justifyContent: "center",
            }}
          >
            {Object.keys(languages).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                style={{
                  padding: "12px 24px",
                  borderRadius: "50px",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.95rem",
                  fontWeight: "bold",
                  transition: "all 0.3s",
                  background:
                    language === lang
                      ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                      : "#f0f0f0",
                  color: language === lang ? "white" : "#333",
                  boxShadow:
                    language === lang
                      ? "0 4px 15px rgba(102, 126, 234, 0.4)"
                      : "0 2px 8px rgba(0, 0, 0, 0.1)",
                }}
                onMouseOver={(e) => {
                  if (language !== lang) {
                    e.currentTarget.style.transform =
                      "translateY(-3px) scale(1.05)";
                    e.currentTarget.style.background = "#e0e0e0";
                  }
                }}
                onMouseOut={(e) => {
                  if (language !== lang) {
                    e.currentTarget.style.transform = "translateY(0) scale(1)";
                    e.currentTarget.style.background = "#f0f0f0";
                  }
                }}
              >
                {lang}
              </button>
            ))}
          </div>

          {/* ── Run + Draw Buttons ── */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "16px",
              marginBottom: "25px",
            }}
          >
            <button
              onClick={runCode}
              disabled={loading}
              style={{
                padding: "16px 40px",
                borderRadius: "50px",
                border: "none",
                cursor: loading ? "not-allowed" : "pointer",
                fontSize: "1.2rem",
                fontWeight: "bold",
                transition: "all 0.3s",
                background: loading
                  ? "#ccc"
                  : "linear-gradient(135deg, #00c853 0%, #00e676 100%)",
                color: "white",
                boxShadow: loading
                  ? "none"
                  : "0 4px 20px rgba(0, 200, 83, 0.4)",
              }}
              onMouseOver={(e) =>
                !loading &&
                (e.currentTarget.style.transform = "translateY(-2px)")
              }
              onMouseOut={(e) =>
                !loading &&
                (e.currentTarget.style.transform = "translateY(0)")
              }
            >
              {loading ? "🔄 Running..." : "▶️ Run Code"}
            </button>

            <button
              onClick={() => setDrawOpen(true)}
              style={{
                padding: "16px 40px",
                borderRadius: "50px",
                border: "none",
                cursor: "pointer",
                fontSize: "1.2rem",
                fontWeight: "bold",
                transition: "all 0.3s",
                background:
                  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                boxShadow: "0 4px 20px rgba(102, 126, 234, 0.4)",
              }}
              onMouseOver={(e) =>
                (e.currentTarget.style.transform = "translateY(-2px)")
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.transform = "translateY(0)")
              }
            >
              ✏️ Draw
            </button>
          </div>

          <DrawDialog
            open={drawOpen}
            onClose={() => setDrawOpen(false)}
            onDrawingChange={setSketchPreview}
          />

          {sketchPreview && (
            <div
              style={{
                marginBottom: "25px",
                borderRadius: "20px",
                overflow: "hidden",
                border: "2px solid #667eea",
                boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
                background: "white",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 20px",
                  background:
                    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  color: "white",
                }}
              >
                <span style={{ fontWeight: "bold" }}>📝 Your Sketch</span>
                <button
                  onClick={() => setDrawOpen(true)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    border: "none",
                    cursor: "pointer",
                    fontWeight: "bold",
                    fontSize: "0.85rem",
                    background: "rgba(255,255,255,0.9)",
                    color: "#667eea",
                  }}
                >
                  Edit
                </button>
              </div>
              <div
                style={{
                  maxHeight: "300px",
                  overflow: "auto",
                  background: "#f8f9fa",
                }}
              >
                <img
                  src={sketchPreview}
                  alt="Your sketch"
                  style={{ display: "block", width: "100%", height: "auto" }}
                />
              </div>
            </div>
          )}

          {/* ── Code Editor + AI Complexity Panel (side by side) ── */}
          <div
            style={{
              display: "flex",
              gap: "20px",
              marginBottom: "25px",
              alignItems: "flex-start",
            }}
          >
            {/* Code Editor */}
            <div
              style={{
                flex: 1,
                borderRadius: "20px",
                overflow: "hidden",
                boxShadow: "0 8px 30px rgba(0, 0, 0, 0.15)",
                border: "3px solid #667eea",
              }}
            >
              <CodeEditor code={code} onChange={setCode} />
            </div>

            {/* AI Complexity Panel */}
            <div
              style={{
                width: "300px",
                flexShrink: 0,
                background: "rgba(255, 255, 255, 0.98)",
                borderRadius: "20px",
                padding: "16px",
                boxShadow: "0 8px 30px rgba(0, 0, 0, 0.12)",
                border: "2px solid #667eea",
                position: "sticky",
                top: "90px",
              }}
            >
              <h3
                style={{
                  fontSize: "1rem",
                  fontWeight: "bold",
                  marginBottom: "12px",
                  textAlign: "center",
                  background:
                    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                🤖 AI Complexity Analyzer
              </h3>

              <ComplexityPanel
                status={status}
                result={result}
                previousResult={previousResult}
                history={history}
                errorMessage={errorMessage}
              />
            </div>
          </div>

          {/* ── Codebase Visualizer Toggle ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              marginBottom: "16px",
              padding: "14px 20px",
              background: "linear-gradient(135deg, #f0f4ff 0%, #faf0ff 100%)",
              borderRadius: "16px",
              border: "1px solid #e0e7ff",
            }}
          >
            <span style={{ fontSize: "1.2rem" }}>🔍</span>

            <span
              style={{ fontWeight: "bold", fontSize: "1rem", color: "#333" }}
            >
              Codebase Visualizer
            </span>

            {/* toggle switch */}
            <div
              onClick={() => {
                const next = !visualizerOn;
                setVisualizerOn(next);
                if (!next) reset();
              }}
              style={{
                width: "52px",
                height: "28px",
                borderRadius: "14px",
                cursor: "pointer",
                background: visualizerOn
                  ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                  : "#d1d5db",
                position: "relative",
                transition: "background 0.3s",
                boxShadow: visualizerOn
                  ? "0 0 14px rgba(102,126,234,0.5)"
                  : "none",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: "4px",
                  left: visualizerOn ? "28px" : "4px",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "white",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
                  transition: "left 0.3s",
                }}
              />
            </div>

            <span style={{ fontSize: "0.85rem", color: "#9ca3af" }}>
              {visualizerOn
                ? "ON — click Analyze Code to generate graph"
                : "OFF"}
            </span>
          </div>

          {/* ── Codebase Visualizer Panel (animated slide down) ── */}
          {visualizerOn && (
            <div style={{ marginBottom: "25px" }}>
              <CodebaseVisualizer
                status={cbStatus}
                graph={graph}
                error={cbError}
                onAnalyze={() => analyze(code, geminiLang)}
              />
            </div>
          )}

          {/* ── Input Panel ── */}
          <div style={{ marginBottom: "25px" }}>
            <h3
              style={{
                marginBottom: "15px",
                fontSize: "1.3rem",
                color: "#333",
                fontWeight: "bold",
              }}
            >
              📥 Input
            </h3>
            <div
              style={{
                borderRadius: "15px",
                overflow: "hidden",
                boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
              }}
            >
              <InputPanel value={stdin} onChange={setStdin} />
            </div>
          </div>

          {/* ── Output Panel ── */}
          <div>
            <h3
              style={{
                marginBottom: "15px",
                fontSize: "1.3rem",
                color: "#333",
                fontWeight: "bold",
              }}
            >
              📤 Output
            </h3>
            <div
              style={{
                borderRadius: "15px",
                overflow: "hidden",
                boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
              }}
            >
              <OutputPanel output={output} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;