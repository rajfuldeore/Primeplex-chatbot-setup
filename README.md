# Primeplex-chatbot-setup

AI Sales Assistant page and Vercel serverless chat endpoint for Primeplex Pictures.

Deploy the repository to Vercel or run it with the Vercel CLI so `/api/chat` is available from `api/chat.mjs`. Configure `OPENAI_API_KEY` as a server-side environment variable. `OPENAI_MODEL` is optional and defaults to `gpt-4.1-mini`; set `BUSINESS_CONTEXT` to the approved services and business details the assistant may use. The key must never be exposed in frontend code.

Chat messages are sent to the OpenAI API to generate replies and are kept in page memory only. Do not enter sensitive information. The enquiry form is still a local preview: it does not send or save contact details.
