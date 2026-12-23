import { Suspense } from "react";
import Link from "next/link";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Gauge } from "@/components/gauge";
import { Odometer } from "@/components/odometer";
import { BASE_MILES } from "@/lib/miles";

const primary =
  "inline-block rounded-md bg-pearl px-6 py-3 text-lg font-semibold text-paper hover:bg-pearl-deep";
const secondary =
  "inline-block rounded-md px-4 py-3 text-lg font-semibold text-pearl underline-offset-4 hover:underline";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl content-center items-center gap-12 px-6 py-12 md:grid-cols-[1.1fr_1fr]">
      <div>
        <h1 className="font-dash text-6xl leading-[0.95] font-bold tracking-tight text-pearl sm:text-7xl">
          Talk to a 1998 Camry
        </h1>
        <p className="mt-6 max-w-md text-xl leading-relaxed text-muted">
          It has never been towed. It gives decent advice, remembers your old chats, and will find a
          way to bring up its oil.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <Suspense>
            <Show when="signed-out">
              <SignUpButton mode="modal" forceRedirectUrl="/chat">
                <button className={primary}>Create an account</button>
              </SignUpButton>
              <SignInButton mode="modal" forceRedirectUrl="/chat">
                <button className={secondary}>Sign in</button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <Link href="/chat" className={primary}>
                Open your chats
              </Link>
              <span className="ml-3 flex">
                <UserButton />
              </span>
            </Show>
          </Suspense>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-md">
        <Gauge />
        <div className="absolute inset-x-0 bottom-[17%] flex justify-center">
          <Odometer miles={BASE_MILES} />
        </div>
      </div>
    </main>
  );
}
