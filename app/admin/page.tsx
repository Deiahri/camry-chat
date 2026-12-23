import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { count, desc, eq, max } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { conversations, messages } from "@/lib/schema";

export const metadata: Metadata = { title: "All chats | Camry Chat" };

export default async function AdminPage() {
  const user = await currentUser();
  if (user?.unsafeMetadata.role !== "admin") notFound();

  const db = getDb();
  const latest = db
    .select({ conversationId: messages.conversationId, id: max(messages.id).as("latest_id") })
    .from(messages)
    .groupBy(messages.conversationId)
    .as("latest");
  const rows = db
    .select({
      id: conversations.id,
      title: conversations.title,
      userId: conversations.userId,
      updatedAt: conversations.updatedAt,
      messageCount: db.$count(messages, eq(messages.conversationId, conversations.id)),
      lastMessage: messages.content,
    })
    .from(conversations)
    .leftJoin(latest, eq(latest.conversationId, conversations.id))
    .leftJoin(messages, eq(messages.id, latest.id))
    .orderBy(desc(conversations.updatedAt))
    .all();
  const total = db.select({ value: count() }).from(conversations).get()?.value ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-dash text-4xl font-bold text-pearl">All chats</h1>
        <Link href="/chat" className="font-medium text-pearl underline-offset-4 hover:underline">
          Back to your chats
        </Link>
      </div>
      <p className="mt-1 text-muted">
        {total} {total === 1 ? "chat" : "chats"} from every driver
      </p>

      <div className="mt-6 overflow-x-auto rounded-lg bg-paper">
        <table className="w-full min-w-3xl text-left">
          <thead className="text-sm text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Driver</th>
              <th className="px-4 py-3 text-right font-medium">Messages</th>
              <th className="px-4 py-3 font-medium">Last message</th>
              <th className="px-4 py-3 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-mist align-top">
                <td className="px-4 py-3 font-medium">{row.title}</td>
                <td className="px-4 py-3 text-sm whitespace-nowrap text-muted">{row.userId}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.messageCount}</td>
                <td className="px-4 py-3">
                  <span className="line-clamp-2">{row.lastMessage ?? "No messages yet"}</span>
                </td>
                <td className="px-4 py-3 text-sm whitespace-nowrap text-muted">
                  {row.updatedAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
