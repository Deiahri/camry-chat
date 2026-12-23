"use client";

import { useMemo, useState } from "react";
import { marked } from "marked";
import { errorText } from "@/lib/client";
import type { Message } from "@/lib/types";

export function MessageBubble({
  message,
  onEdit,
  onDelete,
}: {
  message: Message;
  onEdit?: (content: string) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [error, setError] = useState<string | null>(null);
  const html = useMemo(
    () => marked.parse(message.content, { async: false, breaks: true }),
    [message.content],
  );

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
      setEditing(false);
    } catch (err) {
      setError(errorText(err));
    }
  }

  if (message.role === "camry") {
    return (
      <li
        className="prose-chat max-w-[62ch] text-xl leading-relaxed break-words text-pearl-deep"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  const small = "rounded px-1.5 py-0.5 hover:underline";

  return (
    <li className="group ml-auto flex w-fit max-w-[85%] flex-col items-end">
      {editing ? (
        <form
          className="w-[min(32rem,80vw)] rounded-lg bg-paper p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => onEdit!(draft));
          }}
        >
          <textarea
            autoFocus
            aria-label="Edit message"
            rows={3}
            maxLength={4000}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="w-full resize-y bg-transparent outline-none"
          />
          <div className="flex justify-end gap-2 text-sm">
            <button type="button" className="px-3 py-1.5" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button className="rounded bg-pearl px-3 py-1.5 font-semibold text-paper">
              Save message
            </button>
          </div>
        </form>
      ) : (
        <div
          className="prose-chat max-w-full rounded-lg rounded-br-none bg-paper px-4 py-2.5 leading-normal break-words"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
      {!editing && onEdit && onDelete && (
        <div className="mt-1 flex items-center gap-1 text-sm text-muted">
          <span className="flex md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
            <button
              className={small}
              onClick={() => {
                setDraft(message.content);
                setEditing(true);
              }}
            >
              Edit
            </button>
            <button className={small} onClick={() => void run(onDelete)}>
              Delete
            </button>
          </span>
          {message.editedAt && <span className="px-1.5">Edited</span>}
        </div>
      )}
      {error && <p className="mt-1 text-sm text-brake">{error}</p>}
    </li>
  );
}
