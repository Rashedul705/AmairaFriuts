'use client';

import Script from 'next/script';

export default function N8nChat() {
  const webhookUrl = process.env.NEXT_PUBLIC_N8N_CHAT_WEBHOOK_URL;

  // Do not render chat widget if Amaira Fruits' own webhook URL is not configured
  if (!webhookUrl) {
    return null;
  }

  return (
    <>
      <link href="https://cdn.jsdelivr.net/npm/@n8n/chat/dist/style.css" rel="stylesheet" />
      <Script
        id="n8n-chat-widget"
        strategy="lazyOnload"
        type="module"
        dangerouslySetInnerHTML={{
          __html: `
            import { createChat } from 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js';
            createChat({
              webhookUrl: ${JSON.stringify(webhookUrl)},
              initialMessages: [
                'Assalamu Alaikum! Welcome to Amaira Fruits AI Assistant. How can I help you today?',
                'আসসালামু আলাইকুম! আমাইরা ফ্রুটস এআই অ্যাসিস্ট্যান্টে আপনাকে স্বাগতম। আজ আপনাকে কীভাবে সাহায্য করতে পারি?'
              ],
              i18n: {
                en: {
                  title: 'Amaira Fruits Assistant',
                  subtitle: 'Ask about premium fruits, prices, and orders.',
                  inputPlaceholder: 'Type your message...',
                }
              }
            });
          `
        }}
      />
    </>
  );
}
