// client/src/services/codebaseAnalyzer.ts

export interface GraphNode {
    id: string;
    label: string;
    type: "function" | "variable" | "class" | "import";
    description?: string;
  }
  
  export interface GraphEdge {
    from: string;
    to: string;
    label: "calls" | "reads" | "writes" | "imports" | "returns";
  }
  
  export interface CodebaseGraph {
    nodes: GraphNode[];
    edges: GraphEdge[];
    summary: string;
  }
  
  const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
  
  function buildPrompt(code: string, language: string): string {
    return `You are a code structure analyzer. Analyze this ${language} code and return ONLY a raw JSON object, no markdown, no backticks.
  
  Return exactly this shape:
  {
    "nodes": [
      { "id": "unique_id", "label": "displayName", "type": "function|variable|class|import", "description": "one line what it does" }
    ],
    "edges": [
      { "from": "node_id", "to": "node_id", "label": "calls|reads|writes|imports|returns" }
    ],
    "summary": "2-3 sentence plain English summary of what this code does overall."
  }
  
  Rules:
  - Every function, class, variable, and import gets a node
  - Edges show how they connect: function calls another = "calls", function reads a variable = "reads", function writes a variable = "writes"
  - id must be a simple slug like "fn_bubble_sort" or "var_count"
  - Keep node labels short (max 20 chars)
  - Max 20 nodes and 30 edges to keep it readable
  - If code is incomplete, analyze what exists
  
  Code:
  \`\`\`${language}
  ${code}
  \`\`\``;
  }
  
  export async function analyzeCodebase(
    code: string,
    language: string
  ): Promise<CodebaseGraph> {
    const apiKey = import.meta.env.VITE_GROQ_API_KEY;
    if (!apiKey) throw new Error("Missing VITE_GROQ_API_KEY in .env");
  
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        temperature: 0.1,
        max_tokens: 2000,
        messages: [
          {
            role: "system",
            content:
              "You are a code structure analyzer. Always respond with only a raw JSON object. No markdown. No backticks. No explanation outside the JSON.",
          },
          {
            role: "user",
            content: buildPrompt(code, language),
          },
        ],
      }),
    });
  
    if (!response.ok) {
      const err = await response.json();
      throw new Error(
        `Groq API error ${response.status}: ${err.error?.message ?? "Unknown"}`
      );
    }
  
    const data = await response.json();
    const rawText: string = data.choices?.[0]?.message?.content ?? "";
    if (!rawText) throw new Error("Empty response from Groq");
  
    const cleaned = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
  
    try {
      return JSON.parse(cleaned) as CodebaseGraph;
    } catch {
      throw new Error(`Failed to parse graph JSON:\n${cleaned}`);
    }
  }