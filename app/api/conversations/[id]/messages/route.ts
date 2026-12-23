import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { ApiError, parseId, readJson, requireUser, route } from "@/lib/api";
import { askCamry } from "@/lib/camry";
import { getDb } from "@/lib/db";
import { conversations, messages } from "@/lib/schema";

type Context = { params: Promise<{ id: string }> };

const newMessage = z.object({
  content: z
    .string("Write a message first.")
    .trim()
    .min(1, "Write a message first.")
    .max(4000, "Keep messages under 4,000 characters."),
});

export const POST = route<Context>(async (req, { params }) => {
  const userId = await requireUser();
  const id = parseId((await params).id);
  const { content } = newMessage.parse(await readJson(req));
  const db = getDb();

  const conversation = db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .get();
  if (!conversation) throw new ApiError(404, "That chat doesn't exist.");

  const history = db
    .select({ role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.id))
    .all();

  const sentAt = new Date();
  const reply = await askCamry({
    userId,
    conversationId: id,
    history: [...history, { role: "user", content }],
  });

  const saved = db.transaction((tx) => {
    const rows = tx
      .insert(messages)
      .values([
        { conversationId: id, role: "user", content, createdAt: sentAt },
        { conversationId: id, role: "camry", content: reply },
      ])
      .returning()
      .all();

    const isFirst = history.length === 0 && conversation.title === "New chat";
    tx.update(conversations)
      .set({ updatedAt: new Date(), ...(isFirst && { title: content.slice(0, 48) }) })
      .where(eq(conversations.id, id))
      .run();

    return rows;
  });

  return Response.json({ messages: saved }, { status: 201 });
});
