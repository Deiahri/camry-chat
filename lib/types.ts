export type ConversationSummary = {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
};

export type Message = {
  id: number;
  conversationId: number;
  role: "user" | "camry";
  content: string;
  createdAt: string;
  editedAt: string | null;
};
