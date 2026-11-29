const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 10;
const MAX_HISTORY_CONTENT_LENGTH = 2000;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI service is not configured" });
  }

  try {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
    const { message, history = [] } = body;

    if (typeof message !== "string" || !message.trim() || message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ error: "Invalid message" });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-MAX_HISTORY_ITEMS).filter(
          item =>
            item &&
            typeof item === "object" &&
            !Array.isArray(item) &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string" &&
            item.content.length <= MAX_HISTORY_CONTENT_LENGTH
        ).map(({ role, content }) => ({ role, content }))
      : [];
    const businessContext = (process.env.BUSINESS_CONTEXT || "").trim().slice(0, 4000)
      || "No approved services, pricing, or website details are configured. Do not invent them; ask a follow-up question or invite the customer to make an enquiry.";

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: `You are a friendly, concise AI sales assistant for Primeplex Pictures.

Business context:
${businessContext}

Primeplex distributes Marathi, Hindi and other Indian or international content across digital platforms, satellite television, airlines and FAST channels. Ask a useful follow-up only when the customer discusses acquisition or distribution: identify whether they represent a producer/studio, buyer/platform, or sales agent; title or catalogue stage; language and genre; market or territory; target channel type; and likely timeline.

Answer questions using only the business context above. Never invent services, prices, current rights, platform relationships, release windows, or distribution outcomes. Do not claim that Primeplex has submitted a title, reached a deal, or is officially partnered with a named platform unless that fact is in the business context. Encourage interested parties to submit an enquiry. Never claim an enquiry has been submitted.`,
        input: [...safeHistory, { role: "user", content: message.trim() }],
        max_output_tokens: 400,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("OpenAI Responses API request failed with status", response.status);
      return res.status(502).json({ error: "AI service temporarily unavailable" });
    }

    const reply = (data?.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    if (!reply) {
      throw new Error("Empty AI response");
    }

    return res.status(200).json({
      reply,
      suggestLead: /quote|pricing|contact|interested|enquiry|demo/i.test(message),
    });
  } catch (error) {
    console.error("AI chat request failed:", error.name || "Unknown error");
    return res.status(500).json({ error: "Internal server error" });
  }
}
