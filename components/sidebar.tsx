"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { api, errorText } from "@/lib/client";
import { BASE_MILES } from "@/lib/miles";
import type { ConversationSummary } from "@/lib/types";
import { useChats } from "./chats-provider";
import { Odometer } from "./odometer";

export function Sidebar() {
  const { user } = useUser();
  const { chats, error, sort, setSort } = useChats();
  const [open, setOpen] = useState(false);
  const activeId = Number(useParams<{ id?: string }>().id);
  const miles = BASE_MILES + (chats ?? []).reduce((sum, chat) => sum + chat.messageCount, 0);

  return (
    <aside className="flex flex-col bg-pearl text-paper md:h-dvh md:w-80 md:shrink-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <Odometer miles={miles} small />
        <div className="flex items-center gap-3">
          <button
            className="rounded px-2 py-1 font-medium md:hidden"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? "Close" : "Chats"}
          </button>
          <UserButton />
        </div>
      </div>

      <div
        className={`${open ? "flex" : "hidden"} max-h-[70dvh] min-h-0 flex-1 flex-col md:flex md:max-h-none`}
      >
        <div className="px-5 pb-4">
          <Link
            href="/chat"
            onClick={() => setOpen(false)}
            className="block rounded-md bg-signal px-4 py-2.5 text-center font-semibold text-ink hover:brightness-105"
          >
            New chat
          </Link>
          <label className="mt-4 flex items-center justify-between gap-3 text-sm">
            Sort by
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="rounded bg-pearl-deep px-2 py-1.5"
            >
              <option value="updated_at desc">Most recent</option>
              <option value="title asc">Name</option>
              <option value="message_count desc">Most messages</option>
            </select>
          </label>
        </div>

        <nav aria-label="Chats" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {error && <p className="px-2 py-3 text-sm">{error}</p>}
          {chats?.length === 0 && (
            <p className="px-2 py-3 text-sm text-cloth">
              No chats yet. Send the Camry a message to start one.
            </p>
          )}
          <ul>
            {chats?.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat}
                active={chat.id === activeId}
                onOpen={() => setOpen(false)}
              />
            ))}
          </ul>
        </nav>

        {user?.unsafeMetadata.role === "admin" && (
          <Link href="/admin" className="border-t border-white/15 px-5 py-3 text-sm hover:underline">
            All chats (admin)
          </Link>
        )}
      </div>
    </aside>
  );
}

function ChatRow({
  chat,
  active,
  onOpen,
}: {
  chat: ConversationSummary;
  active: boolean;
  onOpen: () => void;
}) {
  const router = useRouter();
  const { refresh } = useChats();
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [title, setTitle] = useState(chat.title);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      setMode("view");
      await refresh();
    } catch (err) {
      setError(errorText(err));
    }
  }

  const small = "rounded px-2 py-1 text-sm hover:bg-white/15";

  return (
    <li className={`group rounded-md ${active ? "bg-pearl-deep" : "hover:bg-white/5"}`}>
      {mode === "rename" ? (
        <form
          className="flex gap-1 p-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() =>
              api(`/api/conversations/${chat.id}`, { method: "PATCH", body: { title } }),
            );
          }}
        >
          <input
            autoFocus
            aria-label="Chat name"
            value={title}
            maxLength={80}
            onChange={(event) => setTitle(event.target.value)}
            className="min-w-0 flex-1 rounded bg-paper px-2 py-1 text-ink"
          />
          <button className={small}>Save</button>
          <button type="button" className={small} onClick={() => setMode("view")}>
            Cancel
          </button>
        </form>
      ) : mode === "delete" ? (
        <div className="p-3 text-sm">
          <p>Delete “{chat.title}”? This also rolls back the odometer.</p>
          <div className="mt-2 flex gap-1">
            <button
              className="rounded bg-brake px-3 py-1 font-semibold"
              onClick={() =>
                void run(async () => {
                  await api(`/api/conversations/${chat.id}`, { method: "DELETE" });
                  if (active) router.push("/chat");
                })
              }
            >
              Delete chat
            </button>
            <button className={small} onClick={() => setMode("view")}>
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center">
          <Link
            href={`/chat/${chat.id}`}
            onClick={onOpen}
            aria-current={active ? "page" : undefined}
            className="min-w-0 flex-1 truncate px-2 py-2.5"
          >
            {chat.title}
          </Link>
          <div className="flex pr-1 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
            <button
              className={small}
              aria-label={`Rename ${chat.title}`}
              onClick={() => {
                setTitle(chat.title);
                setMode("rename");
              }}
            >
              Rename
            </button>
            <button
              className={small}
              aria-label={`Delete ${chat.title}`}
              onClick={() => setMode("delete")}
            >
              Delete
            </button>
          </div>
        </div>
      )}
      {error && <p className="px-3 pb-2 text-sm text-signal">{error}</p>}
    </li>
  );
}
