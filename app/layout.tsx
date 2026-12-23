import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-barlow",
});

const barlowSemi = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-barlow-semi",
});

export const metadata: Metadata = {
  title: "Camry Chat",
  description: "Talk to a 1998 Toyota Camry.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowSemi.variable}`}>
      <body className="min-h-dvh antialiased">
        <ClerkProvider appearance={{ variables: { colorPrimary: "#23443c" } }}>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
