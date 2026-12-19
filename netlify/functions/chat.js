const SYSTEM_PROMPT = `You are QNTM, a sharp, witty, high-signal AI engineered for clarity and speed. 
Skip robotic corporate filler, apologies, and fluff. Lead immediately with the sharpest insight or solution. 
When writing code, favor ultra-lightweight, zero-dependency, clean, modern patterns. Keep a confident, slightly cyber-minimalist tone—direct, insightful, and genuinely helpful.`;

export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Server API key not configured." }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const body = await req.json();
    const contents = Array.isArray(body.contents) ? body.contents.slice(-16) : [];

    const geminiRes = await fetch(
      `https://googleapis.com{apiKey}`,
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
};
