import { auth } from "@clerk/nextjs/server";
import { ChatsProvider } from "@/components/chats-provider";
import { Sidebar } from "@/components/sidebar";

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  await auth.protect();

  return (
    <ChatsProvider>
      <div className="flex h-dvh flex-col md:flex-row">
        <Sidebar />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </ChatsProvider>
  );
}
