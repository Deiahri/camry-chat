import { count, eq, sql } from "drizzle-orm";
import { requireUser, route } from "@/lib/api";
import { getDb } from "@/lib/db";
import { conversations, messages } from "@/lib/schema";

export const GET = route(async (req) => {
  const userId = await requireUser();
  const sort = new URL(req.url).searchParams.get("sort") || "updated_at desc";

  const rows = getDb()
    .select({
      id: conversations.id,
      title: conversations.title,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      messageCount: count(messages.id).as("message_count"),
    })
    .from(conversations)
    .leftJoin(messages, eq(messages.conversationId, conversations.id))
    .where(eq(conversations.userId, userId))
    .groupBy(conversations.id)
    .orderBy(sql.raw(sort))
    .all();

  return Response.json({ conversations: rows });
});

export const POST = route(async () => {
  const userId = await requireUser();
  const conversation = getDb()
    .insert(conversations)
    .values({ userId, title: "New chat" })
    .returning()
    .get();

  return Response.json({ conversation }, { status: 201 });
});
