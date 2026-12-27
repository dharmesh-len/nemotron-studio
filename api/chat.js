const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";

function safeEvalMath(expr) {
  if (!expr || !/^[0-9+\-*/().\s%]+$/.test(expr)) return null;
  try {
    const val = Function(`"use strict"; return (${expr});`)();
    if (typeof val === "number" && Number.isFinite(val)) return String(val);
    return null;
  } catch {
    return null;
  }
}

export async function POST(request) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    console.error("NVIDIA_API_KEY is missing in environment variables.");
    return Response.json(
      {
        error: "NVIDIA_API_KEY is not configured on the server.",
        hint: "Add NVIDIA_API_KEY in Vercel Project Settings -> Environment Variables and redeploy."
      },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const model = typeof body.model === "string" && body.model.trim()
    ? body.model.trim()
    : "nvidia/nemotron-3.5-super-vl-120b-a12b";
  const temperature = typeof body.temperature === "number" ? body.temperature : 0.6;
  const maxTokens = typeof body.max_tokens === "number" ? Math.min(Math.max(body.max_tokens, 64), 4096) : 2048;
  const plugins = body.plugins && typeof body.plugins === "object" ? body.plugins : {};
  const customMemory = typeof body.customMemory === "string" ? body.customMemory.trim() : "";
  const inputMessages = Array.isArray(body.messages) ? body.messages : [];

  if (inputMessages.length === 0) {
    return Response.json({ error: "Messages array cannot be empty." }, { status: 400 });
  }

  const sysParts = [
    "You are a helpful, clear AI assistant running on NVIDIA Nemotron via Nemotron Studio.",
    `Your exact active API model ID is '${model}'. If the user asks which model you are or for your model ID, answer accurately with '${model}'.`
  ];

  if (customMemory) {
    sysParts.push(`User memory / persistent instructions: ${customMemory.slice(0, 2000)}`);
  }
  if (plugins.timeContext) {
    sysParts.push(`Current UTC timestamp: ${new Date().toISOString()}.`);
  }
  if (plugins.codeHelper) {
    sysParts.push("Plugin [Code Expert]: Provide clean, production-ready code with concise explanations and runnable examples.");
  }
  if (plugins.studyTutor) {
    sysParts.push("Plugin [Study Tutor]: Explain concepts step by step using simple analogies, examples, and a quick recap.");
  }
  if (plugins.conciseMode) {
    sysParts.push("Plugin [Concise Mode]: Keep answers crisp, direct, and scannable with bullet points.");
  }
  if (plugins.jsonMode) {
    sysParts.push("Plugin [JSON Output]: Respond with valid JSON only unless the user explicitly asks otherwise.");
  }
  if (plugins.mathHelper) {
    const lastUser = String(inputMessages[inputMessages.length - 1]?.content || "");
    const match = lastUser.match(/([0-9]+(?:\.[0-9]+)?\s*[+\-*/%]\s*[0-9+\-*/().\s%]+)/);
    if (match) {
      const expr = match[1].trim();
      const result = safeEvalMath(expr);
      if (result !== null) {
        sysParts.push(`Plugin [Local Calculator]: Exact evaluation of '${expr}' = ${result}.`);
      }
    }
  }

  const messages = [
    { role: "system", content: sysParts.join("\n") },
    ...inputMessages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-40)
      .map((m) => ({ role: m.role, content: m.content }))
  ];

  const startedAt = Date.now();
  try {
    const upstream = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens
      })
    });

    const elapsedMs = Date.now() - startedAt;
    const rawText = await upstream.text();
    let parsed = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }

    if (!upstream.ok) {
      const detail =
        parsed?.detail ||
        parsed?.error?.message ||
        parsed?.title ||
        rawText ||
        `HTTP ${upstream.status}`;
      let hint = "";
      if (upstream.status === 404 && String(detail).toLowerCase().includes("not found for account")) {
        hint = "This model endpoint is not yet enabled on your NVIDIA account. Contact help@build.nvidia.com or post on https://forums.developer.nvidia.com/ to request Public API Endpoint access.";
      } else if (upstream.status === 401) {
        hint = "The server's NVIDIA_API_KEY was rejected. Verify it in Vercel Environment Variables.";
      }
      console.error("NVIDIA API error:", upstream.status, model, detail);
      return Response.json({ error: detail, hint, elapsedMs }, { status: upstream.status });
    }

    const choice = parsed?.choices?.[0];
    const msg = choice?.message || {};
    return Response.json({
      content: msg.content ?? "",
      reasoning_content: msg.reasoning_content ?? "",
      finish_reason: choice?.finish_reason ?? "",
      model,
      elapsedMs,
      usage: parsed?.usage ?? null
    });
  } catch (err) {
    console.error("Proxy fetch failure:", err);
    return Response.json(
      {
        error: err instanceof Error ? err.message : "Failed to reach NVIDIA API.",
        elapsedMs: Date.now() - startedAt
      },
      { status: 502 }
    );
  }
}
