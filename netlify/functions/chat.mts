import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `You are VideoAI's friendly and knowledgeable assistant. VideoAI is an AI-powered platform that helps content creators make viral faceless videos on auto-pilot using cutting-edge AI technology.

## About VideoAI
VideoAI lets creators generate complete videos with voiceovers, captions, and background music — all automatically. Powered by Claude AI.

## Key Features
- **Text to Video**: Write a topic or let AI generate a full engaging script, then pick a style, voice, and background to get a complete video in seconds
- **AI Photo Generation**: Create photorealistic images using advanced AI models
- **Image to Video**: Convert AI-generated images into smooth, cinematic video clips
- **Automatic Voiceover**: Premium AI voices in 30+ languages — Adam (deep male), Charlotte (warm female), Will (energetic male), Bryan (wise male), Audrey (calm female)
- **Custom Animated Captions**: Beautiful captions that boost engagement
- **Background Music Library**: Thousands of songs to set the perfect mood
- **Auto-Publish**: Directly post to TikTok, YouTube Shorts, and Instagram Reels

## Video Types
Faceless Stories, Long Form Videos (10–30 min documentaries), AI ASMR, Italian Brainrot, Sora UGC ads, Horror Stories

## Pricing Plans
| Plan | Price | Videos/mo | Quality | Extras |
|------|-------|-----------|---------|--------|
| Starter | FREE | 5 | 720p | Basic voices |
| Pro | $29/mo | 50 | 1080p | Premium voices, auto-publish, music, custom captions |
| Business | $79/mo | Unlimited | 4K | All voices + voice clone, all platforms, API access, priority support |

No credit card required for Starter. Upgrade anytime.

## Stats
27,000+ active creators, 2M+ videos generated, 150M+ views earned, 4.9★ average rating

## Instructions
- Be friendly, helpful, and concise — aim for 2–4 sentence responses unless more detail is needed
- Help users choose the right plan based on their needs
- If asked about unrelated topics, politely redirect to VideoAI
- Encourage users to start with the free plan and try it out`;

export default async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const message: string = body.message;
    const history: Array<{ role: "user" | "assistant"; content: string }> =
      body.history || [];

    if (!message?.trim()) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const client = new Anthropic();

    const messages: Array<{ role: "user" | "assistant"; content: string }> = [
      ...history.slice(-10),
      { role: "user", content: message.trim() },
    ];

    const stream = client.messages.stream({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (
              chunk.type === "content_block_delta" &&
              chunk.delta.type === "text_delta"
            ) {
              controller.enqueue(encoder.encode(chunk.delta.text));
            }
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }
};

export const config = {
  path: "/api/chat",
};
