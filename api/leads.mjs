const MAX_FIELD_LENGTH = 1000;

function cleanText(value, maxLength = MAX_FIELD_LENGTH) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};

  const lead = {
    name: cleanText(body.name, 120),
    email: cleanText(body.email, 254),
    phone: cleanText(body.phone, 40),
    contactType: cleanText(body.contactType, 40),
    market: cleanText(body.market, 40),
    platform: cleanText(body.platform, 40),
    language: cleanText(body.language, 40),
    message: cleanText(body.message, 2000),
    consent: body.consent === true,
  };

  if (
    lead.name.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) ||
    !lead.contactType ||
    !lead.market ||
    !lead.platform ||
    !lead.language ||
    lead.message.length < 10 ||
    !lead.consent
  ) {
    return res.status(400).json({ error: "Please complete the enquiry and consent to contact." });
  }

  const webhookUrl = process.env.LEADS_WEBHOOK_URL?.trim();

  if (webhookUrl) {
    try {
      const webhookResponse = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.LEADS_WEBHOOK_TOKEN
            ? { Authorization: `Bearer ${process.env.LEADS_WEBHOOK_TOKEN}` }
            : {}),
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          source: "primeplexpictures.in",
          submittedAt: new Date().toISOString(),
          lead,
        }),
      });

      if (!webhookResponse.ok) {
        console.error("Lead webhook rejected enquiry with status", webhookResponse.status);
        return res.status(502).json({ error: "The enquiry could not be submitted. Please try again." });
      }
    } catch (error) {
      console.error("Lead webhook request failed:", error.name || "Unknown error");
      return res.status(502).json({ error: "The enquiry could not be submitted. Please try again." });
    }
  } else {
    console.log("Lead received", JSON.stringify({ ...lead, email: "[configured-lead-integration-required]" }));
  }

  return res.status(201).json({ received: true });
}
