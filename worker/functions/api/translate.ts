interface Env {
  ANTHROPIC_API_KEY: string;
}

// A generic 502 makes every Anthropic failure look the same, which is how an
// exhausted credit balance went unnoticed for two months across the three apps
// sharing this key (this one, Receipt Splitter, and Dochas Times). Name the
// causes that are specific and actionable so the reason is obvious from the
// response alone, without anyone reading raw API output.
function describeAnthropicFailure(status: number, body: string): string {
  const b = body.toLowerCase();
  if (b.includes("credit balance")) {
    return "ANTHROPIC CREDIT BALANCE EXHAUSTED — top up at console.anthropic.com. This key is shared with Receipt Splitter and Dochas Times, so those are down too.";
  }
  if (status === 401 || b.includes("authentication_error")) {
    return "ANTHROPIC API KEY INVALID OR REVOKED — check the key in the Pages environment variables.";
  }
  if (status === 429) return "ANTHROPIC RATE LIMIT — retry shortly.";
  if (status === 529 || status === 503) return "ANTHROPIC OVERLOADED — retry shortly.";
  return `Anthropic API error ${status}`;
}

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export const onRequestOptions: PagesFunction<Env> = async ({ request }) => {
  const origin = request.headers.get("Origin");
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const origin = request.headers.get("Origin");
  const headers = corsHeaders(origin);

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
      const reason = describeAnthropicFailure(anthropicRes.status, err);
      // Logged as well as returned: the response reaches whoever is using the
      // app, the log is what tells you why when nobody is.
      console.error(`[translate] ${reason} | upstream ${anthropicRes.status}: ${err}`);
      return new Response(
        JSON.stringify({ error: reason, details: err }),
        {
          status: 502,
          headers: { ...headers, "Content-Type": "application/json" },
        }
      );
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
};
