import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ApiError, parseId, readJson, requireUser, route } from "@/lib/api";
import { getDb } from "@/lib/db";
import { conversations, messages } from "@/lib/schema";

type Context = { params: Promise<{ id: string }> };

const editMessage = z.object({
  conversationId: z.number("Include the chat ID.").int().positive(),
  content: z
    .string("Write a message first.")
    .trim()
    .min(1, "Write a message first.")
    .max(4000, "Keep messages under 4,000 characters."),
});

async function requireOwnConversation(conversationId: number) {
  const userId = await requireUser();
  const conversation = getDb()
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .get();
  if (!conversation) throw new ApiError(404, "That chat doesn't exist.");
}

function requireDriverMessage(id: number) {
  const message = getDb().select().from(messages).where(eq(messages.id, id)).get();
  if (!message) throw new ApiError(404, "That message doesn't exist.");
  if (message.role !== "user") throw new ApiError(403, "You can only change your own messages.");
}

export const PATCH = route<Context>(async (req, { params }) => {
  await requireUser();
  const id = parseId((await params).id);
  const { conversationId, content } = editMessage.parse(await readJson(req));

  await requireOwnConversation(conversationId);
  requireDriverMessage(id);

  const message = getDb()
    .update(messages)
    .set({ content, editedAt: new Date() })
    .where(eq(messages.id, id))
    .returning()
    .get();

  return Response.json({ message });
});

export const DELETE = route<Context>(async (req, { params }) => {
  await requireUser();
  const id = parseId((await params).id);
  const conversationId = parseId(new URL(req.url).searchParams.get("conversationId") ?? "");

  await requireOwnConversation(conversationId);
  requireDriverMessage(id);

  getDb().delete(messages).where(eq(messages.id, id)).run();

  return new Response(null, { status: 204 });
});
