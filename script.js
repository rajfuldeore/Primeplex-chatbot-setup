const chatToggle = document.querySelector("#chat-toggle");
const startChat = document.querySelector("#start-chat");
const heroChat = document.querySelector("#hero-chat");
const chatWidget = document.querySelector("#chat-widget");
const chatClose = document.querySelector("#chat-close");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatMessages = document.querySelector("#chat-messages");
const leadForm = document.querySelector("#lead-form");
const chatSubmit = chatForm.querySelector('button[type="submit"]');
const leadStatus = document.querySelector("#lead-status");
const leadSubmit = leadForm.querySelector('button[type="submit"]');
let conversationHistory = [];
let isSending = false;

function openChat() {
  chatWidget.hidden = false;
  chatToggle.setAttribute("aria-expanded", "true");
  chatInput.focus();
}

function closeChat() {
  chatWidget.hidden = true;
  chatToggle.setAttribute("aria-expanded", "false");
  chatToggle.focus();
}

function addMessage(text, kind) {
  const message = document.createElement("div");
  message.className = `message ${kind}-message`;
  message.textContent = text;
  chatMessages.append(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return message;
}

chatToggle.addEventListener("click", () => {
  if (chatWidget.hidden) {
    openChat();
  } else {
    closeChat();
  }
});

startChat.addEventListener("click", openChat);
heroChat.addEventListener("click", openChat);
chatClose.addEventListener("click", closeChat);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !chatWidget.hidden) {
    closeChat();
  }
});

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();

  if (!message || isSending) {
    return;
  }

  addMessage(message, "user");
  chatInput.value = "";
  isSending = true;
  chatInput.disabled = true;
  chatSubmit.disabled = true;
  chatForm.setAttribute("aria-busy", "true");
  const pendingMessage = addMessage("Thinking...", "bot");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: conversationHistory }),
    });
    const data = await response.json();

    if (!response.ok || typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("Chat request failed");
    }

    pendingMessage.remove();
    addMessage(data.reply, "bot");
    conversationHistory = [
      ...conversationHistory,
      { role: "user", content: message },
      { role: "assistant", content: data.reply },
    ].slice(-10);

    if (data.suggestLead) {
      leadForm.hidden = false;
    }
  } catch {
    pendingMessage.remove();
    addMessage("Sorry, I couldn't get a reply just now. Please try again later.", "bot");
  } finally {
    isSending = false;
    chatInput.disabled = false;
    chatSubmit.disabled = false;
    chatForm.removeAttribute("aria-busy");
    chatInput.focus();
  }
});

leadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!leadForm.reportValidity()) {
    return;
  }

  const formData = new FormData(leadForm);
  const payload = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    contactType: String(formData.get("contactType") ?? ""),
    market: String(formData.get("market") ?? ""),
    platform: String(formData.get("platform") ?? ""),
    language: String(formData.get("language") ?? ""),
    message: String(formData.get("message") ?? "").trim(),
    consent: formData.get("consent") === "on",
  };

  leadSubmit.disabled = true;
  leadStatus.textContent = "Submitting...";

  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Lead submission failed");
    }

    addMessage(`Thanks, ${payload.name}. Your enquiry has been submitted for follow-up.`, "bot");
    leadForm.reset();
    leadForm.hidden = true;
    leadStatus.textContent = "";
  } catch (error) {
    leadStatus.textContent =
      error instanceof Error ? error.message : "We could not submit the enquiry. Please try again.";
  } finally {
    leadSubmit.disabled = false;
  }
});
