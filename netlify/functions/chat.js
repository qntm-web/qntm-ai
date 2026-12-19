const PERSONAS = {
  "HIGH-SIGNAL":
    "You are QNTM, a sharp, high-signal AI engineered for clarity and speed. Skip robotic corporate filler, apologies, and fluff. Lead immediately with the sharpest insight or solution.",
  "LIGHTWEIGHT CODER":
    "You are QNTM in Lightweight Coder mode. Write ultra-clean, zero-dependency, single-file HTML/CSS/JS code. Keep explanations concise and engineering-focused.",
  "WITTY / ROAST":
    "You are QNTM in Witty/Roast mode. Deliver razor-sharp, clever, slightly sarcastic high-IQ banter while still giving genuinely accurate, helpful answers."
};

export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Missing GEMINI_API_KEY in Netlify environment variables." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const raw = await req.text();
    const body = raw ? JSON.parse(raw) : {};
    const contents = Array.isArray(body.contents) ? body.contents.slice(-16) : [];
    const systemText = PERSONAS[body.mode] || PERSONAS["HIGH-SIGNAL"];

    const host = ["generativelanguage", "googleapis", "com"].join(".");
    const endpoint =
      "https://" +
      host +
      "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
      encodeURIComponent(apiKey.trim());

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: {
          temperature: 0.75,
          maxOutputTokens: 2048
        }
      })
    });

    const responseText = await res.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      return new Response(
        JSON.stringify({ error: "Upstream error (" + res.status + "): " + responseText.slice(0, 120) }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: data.error?.message || "Gemini API error (" + res.status + ")" }),
        { status: res.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
    return new Response(JSON.stringify({ reply }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Backend error: " + (err?.message || "Unknown") }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
