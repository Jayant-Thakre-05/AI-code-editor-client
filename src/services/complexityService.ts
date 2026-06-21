// client/src/services/complexityService.ts

export interface ComplexityResult {
  tc_best: string;
  tc_avg: string;
  tc_worst: string;
  sc_aux: string;
  sc_total: string;
  insight: string;
}

export type SupportedLanguage =
  | "Python"
  | "JavaScript"
  | "TypeScript"
  | "Java"
  | "C++";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

function buildPrompt(code: string, language: SupportedLanguage): string {
  return `You are a code complexity analyzer. Analyze this ${language} code and return ONLY a raw JSON object.
No markdown, no backticks, no explanation outside the JSON. Use exactly this shape:
{
  "tc_best": "O(...)",
  "tc_avg": "O(...)",
  "tc_worst": "O(...)",
  "sc_aux": "O(...)",
  "sc_total": "O(...)",
  "insight": "2-3 sentence plain English explanation. Mention the key loop or recursion. Suggest one improvement if applicable."
}
Valid Big-O values only: O(1), O(log n), O(n), O(n log n), O(n²), O(n³), O(2ⁿ), O(n!).
If the code is incomplete, still return your best estimate.

Code to analyze:
\`\`\`${language}
${code}
\`\`\``;
}

export async function analyzeComplexity(
  code: string,
  language: SupportedLanguage
): Promise<ComplexityResult> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Missing VITE_GROQ_API_KEY in your .env file");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      temperature: 0.1,
      max_tokens: 1000,
      messages: [
        {
          role: "system",
          content:
            "You are a code complexity analyzer. Always respond with only a raw JSON object, no markdown, no backticks, no extra text.",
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

  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned) as ComplexityResult;
  } catch {
    throw new Error(`Failed to parse response as JSON:\n${cleaned}`);
  }
}