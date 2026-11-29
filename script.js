const chatToggle = document.querySelector("#chat-toggle");
const startChat = document.querySelector("#start-chat");
const chatWidget = document.querySelector("#chat-widget");
const chatClose = document.querySelector("#chat-close");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatMessages = document.querySelector("#chat-messages");
const leadForm = document.querySelector("#lead-form");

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
}

chatToggle.addEventListener("click", () => {
  if (chatWidget.hidden) {
    openChat();
  } else {
    closeChat();
  }
});

startChat.addEventListener("click", openChat);
chatClose.addEventListener("click", closeChat);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !chatWidget.hidden) {
    closeChat();
  }
});

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();

  if (!message) {
    return;
  }

  addMessage(message, "user");
  addMessage(
    "Thanks for reaching out! This demo isn't connected to a live AI assistant. You can fill out the enquiry preview below; your details won't be sent or saved.",
    "bot",
  );
  leadForm.hidden = false;
  chatInput.value = "";
  chatInput.focus();
});

leadForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!leadForm.reportValidity()) {
    return;
  }

  const name = String(new FormData(leadForm).get("name") ?? "").trim();
  addMessage(
    `Thanks${name ? `, ${name}` : ""}! Your enquiry preview is complete. No information was sent or saved.`,
    "bot",
  );
  leadForm.reset();
  leadForm.hidden = true;
  chatMessages.scrollTop = chatMessages.scrollHeight;
});
