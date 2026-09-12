export interface Env {
  ANTHROPIC_API_KEY: string;
}

const CORS_ORIGINS = [
  "http://localhost:5173",
  "https://en-lv-translator.pages.dev",
];

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && CORS_ORIGINS.some((o) => origin.startsWith(o) || origin.endsWith(".en-lv-translator.pages.dev"));
  return {
    "Access-Control-Allow-Origin": allowed ? origin! : CORS_ORIGINS[1],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    try {
      const { text } = (await request.json()) as { text: string };

      if (!text || typeof text !== "string") {
        return new Response(JSON.stringify({ error: "Missing 'text' field" }), {
          status: 400,
          headers: { ...headers, "Content-Type": "application/json" },
        });
      }

      const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 4096,
          messages: [
            {
              role: "user",
              content: `Translate the following English text to Latvian. Return ONLY the translation, nothing else.\n\n${text}`,
            },
          ],
        }),
      });

      if (!anthropicRes.ok) {
        const err = await anthropicRes.text();
        return new Response(JSON.stringify({ error: "Translation API error", details: err }), {
          status: 502,
          headers: { ...headers, "Content-Type": "application/json" },
        });
      }

      const data = (await anthropicRes.json()) as any;
      const translation = data.content?.[0]?.text ?? "";

      return new Response(JSON.stringify({ translation }), {
        status: 200,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }
  },
};
