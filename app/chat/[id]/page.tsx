import { notFound } from "next/navigation";
import { ChatWindow } from "@/components/chat-window";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();

  return <ChatWindow key={id} conversationId={id} />;
}
