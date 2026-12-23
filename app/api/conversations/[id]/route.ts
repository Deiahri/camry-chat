import { and, asc, eq } from "drizzle-orm";
import { ApiError, parseId, readJson, requireUser, route } from "@/lib/api";
import { getDb } from "@/lib/db";
import { conversations, messages } from "@/lib/schema";

type Context = { params: Promise<{ id: string }> };

export const GET = route<Context>(async (_req, { params }) => {
  await requireUser();
  const id = parseId((await params).id);
  const db = getDb();

  const conversation = db.select().from(conversations).where(eq(conversations.id, id)).get();
  if (!conversation) throw new ApiError(404, "That chat doesn't exist.");

  const thread = db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.id))
    .all();

  return Response.json({ conversation, messages: thread });
});

export const PATCH = route<Context>(async (req, { params }) => {
  const userId = await requireUser();
  const id = parseId((await params).id);
  const body = await readJson(req);

  if (typeof body?.title !== "string" || !body.title.trim() || body.title.length > 80) {
    throw new ApiError(400, "Use a name between 1 and 80 characters.");
  }

  const conversation = getDb()
    .update(conversations)
    .set({ ...body, updatedAt: new Date() })
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .returning()
    .get();
  if (!conversation) throw new ApiError(404, "That chat doesn't exist.");

  return Response.json({ conversation });
});

export const DELETE = route<Context>(async (_req, { params }) => {
  const userId = await requireUser();
  const id = parseId((await params).id);

  const deleted = getDb()
    .delete(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .returning({ id: conversations.id })
    .get();
  if (!deleted) throw new ApiError(404, "That chat doesn't exist.");

  return new Response(null, { status: 204 });
});
