
module.exports = async function (req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "A Gemini API-kulcs nincs beállítva."
      });
    }

    const messages = req.body?.messages;

    if (!Array.isArray(messages)) {
      return res.status(400).json({
        error: "Érvénytelen üzenetek."
      });
    }

    const contents = messages
      .filter(m => ["user", "assistant", "model"].includes(m.role))
      .map(m => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: String(m.content || "") }]
      }));

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "Te SYNTRA vagy, egy intelligens, professzionális magyar AI-asszisztens. Gondolkodj kritikusan, válaszolj természetesen, pontosan és őszintén. Ne találj ki tényeket. Segíts a felhasználónak a projektjei elemzésében, fejlesztésében és problémák megoldásában. Ha valamit nem tudsz, mondd meg."
            }]
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API hiba."
      });
    }

    const answer =
      data.candidates?.[0]?.content?.parts
        ?.map(p => p.text || "")
        .join("") || "Nem sikerült választ generálni.";

    return res.status(200).json({ reply: answer });

  } catch (error) {
    return res.status(500).json({
      error: "Szerverhiba: " + error.message
    });
  }
};
