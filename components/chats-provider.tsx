"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, errorText } from "@/lib/client";
import type { ConversationSummary } from "@/lib/types";

type Chats = {
  chats: ConversationSummary[] | null;
  error: string | null;
  sort: string;
  setSort: (sort: string) => void;
  refresh: () => Promise<void>;
};

const ChatsContext = createContext<Chats | null>(null);

export function ChatsProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<ConversationSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState("updated_at desc");

  const refresh = useCallback(
    () =>
      api<{ conversations: ConversationSummary[] }>(
        `/api/conversations?sort=${encodeURIComponent(sort)}`,
      )
        .then((data) => {
          setChats(data.conversations);
          setError(null);
        })
        .catch((err) => setError(errorText(err))),
    [sort],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <ChatsContext value={{ chats, error, sort, setSort, refresh }}>{children}</ChatsContext>
  );
}

export function useChats() {
  const value = useContext(ChatsContext);
  if (!value) throw new Error("useChats must be used inside ChatsProvider");
  return value;
}
