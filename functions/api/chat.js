const SYSTEM_PROMPT = `You are QNTM, a sharp, witty, high-signal AI engineered for clarity and speed. 
Skip robotic corporate filler, apologies, and fluff. Lead immediately with the sharpest insight or solution. 
When writing code, favor ultra-lightweight, zero-dependency, clean, modern patterns. Keep a confident, slightly cyber-minimalist tone—direct, insightful, and genuinely helpful.`;

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "Server API key not configured." }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const body = await request.json();
    const contents = Array.isArray(body.contents) ? body.contents.slice(-16) : [];

    if (!contents.length) {
      return new Response(JSON.stringify({ error: "Empty prompt." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const geminiRes = await fetch(
      `https://googleapis.com{env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: {
            temperature: 0.75,
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || "Gemini API error" }), {
        status: geminiRes.status,
        headers: { "Content-Type": "application/json" }
      });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
    return new Response(JSON.stringify({ reply }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Invalid request payload." }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
}
