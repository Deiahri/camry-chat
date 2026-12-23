"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorText } from "@/lib/client";
import type { Message } from "@/lib/types";
import { useChats } from "./chats-provider";
import { MessageBubble } from "./message-bubble";

const STARTERS = [
  "How are you holding up?",
  "Should I text my ex?",
  "What do you think of the Accord next door?",
];

export function ChatWindow({ conversationId }: { conversationId: number | null }) {
  const router = useRouter();
  const { refresh } = useChats();
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "thinking" | "missing">(
    conversationId ? "loading" : "ready",
  );
  const [pending, setPending] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId) return;
    let stale = false;
    api<{ messages: Message[] }>(`/api/conversations/${conversationId}`)
      .then((data) => {
        if (stale) return;
        setMessages(data.messages);
        setStatus("ready");
      })
      .catch((err) => {
        if (stale) return;
        setError(errorText(err));
        setStatus("missing");
      });
    return () => {
      stale = true;
    };
  }, [conversationId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, pending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || status !== "ready") return;

    setError(null);
    setDraft("");
    setPending(content);
    setStatus("thinking");

    let createdId: number | null = null;
    try {
      let id = conversationId;
      if (!id) {
        const created = await api<{ conversation: { id: number } }>("/api/conversations", {
          method: "POST",
        });
        id = createdId = created.conversation.id;
      }
      const data = await api<{ messages: Message[] }>(`/api/conversations/${id}/messages`, {
        method: "POST",
        body: { content },
      });
      setMessages((current) => [...current, ...data.messages]);
      if (createdId) router.push(`/chat/${createdId}`);
    } catch (err) {
      if (createdId) {
        await api(`/api/conversations/${createdId}`, { method: "DELETE" }).catch(() => {});
      }
      setDraft(content);
      setError(errorText(err));
    } finally {
      setPending(null);
      setStatus("ready");
      void refresh();
    }
  }

  async function edit(message: Message, content: string) {
    const data = await api<{ message: Message }>(`/api/messages/${message.id}`, {
      method: "PATCH",
      body: { conversationId: message.conversationId, content },
    });
    setMessages((current) => current.map((m) => (m.id === message.id ? data.message : m)));
  }

  async function remove(message: Message) {
    await api(`/api/messages/${message.id}?conversationId=${message.conversationId}`, {
      method: "DELETE",
    });
    setMessages((current) => current.filter((m) => m.id !== message.id));
    void refresh();
  }

  const empty = status === "ready" && messages.length === 0;

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-5 py-8">
          {status === "loading" && <p className="text-muted">Loading chat…</p>}

          {empty && (
            <div className="pt-[12vh]">
              <h1 className="font-dash text-4xl font-bold text-pearl">The Camry is listening</h1>
              <p className="mt-2 text-lg text-muted">Ask it something, or start with one of these.</p>
              <ul className="mt-6 flex flex-col items-start gap-2">
                {STARTERS.map((starter) => (
                  <li key={starter}>
                    <button
                      onClick={() => void send(starter)}
                      className="rounded-lg bg-paper px-4 py-2.5 text-left hover:bg-white"
                    >
                      {starter}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="space-y-7" aria-live="polite">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onEdit={(content) => edit(message, content)}
                onDelete={() => remove(message)}
              />
            ))}
            {pending && (
              <>
                <li className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-none bg-paper px-4 py-2.5 break-words whitespace-pre-wrap">
                  {pending}
                </li>
                <li className="flex items-center gap-3 text-lg text-muted">
                  <span aria-hidden className="check-engine size-3 rounded-full bg-signal" />
                  Turning over…
                </li>
              </>
            )}
          </ul>
          <div ref={endRef} className="h-2" />
        </div>
      </div>

      {error && (
        <p role="alert" className="mx-auto w-full max-w-3xl px-5 pb-2 text-brake">
          {error}
        </p>
      )}

      {status !== "missing" && (
        <form
          className="mx-auto w-full max-w-3xl px-5 pb-5"
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <div className="flex items-end gap-2 rounded-xl bg-paper p-2 focus-within:ring-2 focus-within:ring-pearl">
            <textarea
              aria-label="Message"
              placeholder="Message the Camry"
              rows={1}
              maxLength={4000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
              className="field-sizing-content max-h-48 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-muted"
            />
            <button
              disabled={status !== "ready" || !draft.trim()}
              className="h-11 rounded-lg bg-pearl px-5 font-semibold text-paper hover:bg-pearl-deep disabled:opacity-40"
            >
              Send
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
