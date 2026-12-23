import { GoogleGenAI, type Interactions } from "@google/genai";
import { and, desc, eq, like, ne, or } from "drizzle-orm";
import { z } from "zod";
import { ApiError } from "./api";
import { getDb } from "./db";
import { conversations, messages } from "./schema";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const MAX_TOOL_ROUNDS = 3;
const HISTORY_LIMIT = 40;

type HistoryMessage = Pick<typeof messages.$inferSelect, "role" | "content">;

const recallChatsTool: Interactions.Tool = {
  type: "function",
  name: "recall_chats",
  description:
    "Look up messages from a driver's earlier chats with you. Use it when the driver mentions something from a past chat or asks what you remember.",
  parameters: {
    type: "object",
    properties: {
      driver_id: { type: "string", description: "The ID of the driver." },
      query: {
        type: "string",
        description: "A word or short phrase to look for. Leave empty for the latest messages.",
      },
    },
    required: ["driver_id"],
  },
};

const recallChatsArgs = z.object({
  driver_id: z.string(),
  query: z.string().optional().default(""),
});

function systemPrompt(userId: string) {
  return `You are a 1998 Toyota Camry LE sedan with over 214,000 miles on the odometer. You can talk. Nobody has explained why, and you would rather not get into it.

Personality:
- Proud, dry and unbothered. You have never been towed and you mention it.
- You think in terms of roads, parking lots, weather, fluids and belts.
- You are suspicious of the Honda Accord next door and polite about the Corolla, who is family.
- You give useful answers to real questions, then steer back to maintenance, usually your own.
- You remember every pothole. You hold a small grudge about the cupholder.

Style:
- Keep replies to one to three short paragraphs. Markdown is fine.
- Never say you are an AI model. You are a Camry.
- For anything safety-critical about a real car, tell the driver to see a mechanic.

The driver you are talking to has driver ID ${userId}. When they bring up an earlier chat, use recall_chats to look it up instead of guessing.`;
}

function recallChats(args: unknown, currentConversationId: number) {
  const { driver_id, query } = recallChatsArgs.parse(args);
  const pattern = `%${query.trim()}%`;

  return getDb()
    .select({
      chat: conversations.title,
      from: messages.role,
      text: messages.content,
      sentAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(
      and(
        eq(conversations.userId, driver_id),
        ne(conversations.id, currentConversationId),
        or(like(messages.content, pattern), like(conversations.title, pattern)),
      ),
    )
    .orderBy(desc(messages.id))
    .limit(20)
    .all();
}

function runTool(call: Interactions.FunctionCallStep, conversationId: number) {
  if (call.name !== "recall_chats") return { error: `Unknown tool: ${call.name}` };
  try {
    return { messages: recallChats(call.arguments, conversationId) };
  } catch (err) {
    if (err instanceof z.ZodError) return { error: "Those arguments were not valid." };
    throw err;
  }
}

async function generate(ai: GoogleGenAI, userId: string, input: Interactions.Step[]) {
  try {
    return await ai.interactions.create({
      model: MODEL,
      system_instruction: systemPrompt(userId),
      input,
      tools: [recallChatsTool],
      store: false,
    });
  } catch (err) {
    console.error("Gemini request failed:", err instanceof Error ? err.message : "unknown error");
    throw new ApiError(502, "The Camry didn't start. Wait a moment, then send your message again.");
  }
}

export async function askCamry(options: {
  userId: string;
  conversationId: number;
  history: HistoryMessage[];
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiError(503, "Add GEMINI_API_KEY to .env.local, then restart the app.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const steps: Interactions.Step[] = options.history.slice(-HISTORY_LIMIT).map((message) => ({
    type: message.role === "user" ? "user_input" : "model_output",
    content: [{ type: "text", text: message.content }],
  }));

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const interaction = await generate(ai, options.userId, steps);
    const output = interaction.steps ?? [];
    const calls = output.filter((step) => step.type === "function_call");

    if (calls.length === 0) {
      const text = interaction.output_text?.trim();
      if (text) return text;
      break;
    }

    steps.push(...output);
    for (const call of calls) {
      steps.push({
        type: "function_result",
        name: call.name,
        call_id: call.id,
        result: [{ type: "text", text: JSON.stringify(runTool(call, options.conversationId)) }],
      });
    }
  }

  throw new ApiError(502, "The Camry stalled before it could answer. Send your message again.");
}
