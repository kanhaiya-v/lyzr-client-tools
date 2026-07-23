const LYZR_STREAM_URL = "https://agent-prod.studio.lyzr.ai/v3/inference/stream/";

// Server-only config. Prefer non-public names; fall back to the legacy
// NEXT_PUBLIC_* values so existing .env.local keeps working. Because no client
// code references these anymore, the key is never shipped to the browser.
const API_KEY = process.env.LYZR_API_KEY ?? process.env.NEXT_PUBLIC_X_API_KEY;
const USER_ID =
  process.env.LYZR_USER_ID ?? process.env.NEXT_PUBLIC_USER_ID ?? "";
const AGENT_ID =
  process.env.LYZR_AGENT_ID ?? process.env.NEXT_PUBLIC_AGENT_ID ?? "";
const SESSION_ID =
  process.env.LYZR_SESSION_ID ?? process.env.NEXT_PUBLIC_SESSION_ID ?? "";

// Additional agents an example can target via `agentKey` (kept server-side).
// Falls back to the default agent when the env var isn't set.
const AGENTS: Record<string, string | undefined> = {
  default: AGENT_ID,
  data: process.env.LYZR_DATA_AGENT_ID ?? AGENT_ID,
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatProxyBody = {
  message?: string;
  messages?: unknown[];
  sessionId?: string;
  clientTools?: unknown[];
  systemPromptVariables?: Record<string, unknown>;
  /** Which server-side agent to target (see AGENTS). Defaults to "default". */
  agentKey?: string;
};

/**
 * Proxy for the Lyzr stream API. Keeps the API key + user/agent ids server-side
 * (never in the client bundle) and pipes the SSE response straight back to the
 * browser so streaming is preserved. The client sends only the message/history,
 * session id, tool schemas, and system-prompt variables.
 */
export async function POST(request: Request) {
  if (!API_KEY) {
    return Response.json(
      { error: "Server missing LYZR_API_KEY." },
      { status: 500 }
    );
  }

  let body: ChatProxyBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const upstreamBody: Record<string, unknown> = {
    user_id: USER_ID,
    agent_id: AGENTS[body.agentKey ?? "default"] ?? AGENT_ID,
    session_id: body.sessionId || SESSION_ID,
    client_tools: body.clientTools ?? [],
    system_prompt_variables: body.systemPromptVariables ?? {},
  };
  // A tool-result turn sends `messages`; a new turn sends `message`.
  if (body.messages) {
    upstreamBody.messages = body.messages;
  } else {
    upstreamBody.message = body.message ?? "";
  }

  const upstream = await fetch(LYZR_STREAM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify(upstreamBody),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return Response.json(
      { error: `Upstream error (${upstream.status})${detail ? `: ${detail}` : ""}` },
      { status: upstream.status || 502 }
    );
  }

  // Pipe the SSE stream through unchanged.
  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
