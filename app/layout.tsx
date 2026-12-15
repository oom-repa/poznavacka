import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { FeedbackWidget } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Poznávačka přírody",
  description: "Vyfoť ptáka, kytku nebo houbu a zjisti, co to je. Sbírej druhy do svého lifelistu.",
};

export const viewport: Viewport = { themeColor: "#059669" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-[#f6f8ef] text-stone-800 antialiased">
        <header className="sticky top-0 z-10 border-b border-emerald-100 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
            <Link href="/" className="text-lg font-bold text-emerald-800">
              🌿 Poznávačka
            </Link>
            {user ? (
              <>
                <Link href="/urcit" className="font-medium text-emerald-800">
                  📷 Určit
                </Link>
                <Link href="/sbirka" className="font-medium text-emerald-800">
                  Sbírka
                </Link>
                <Link href="/statistiky" className="font-medium text-emerald-800">
                  Statistiky
                </Link>
                <Link href="/o-demu" className="ml-auto text-sm text-stone-500 hover:text-stone-900">
                  O demu
                </Link>
                <span className="text-sm text-stone-500">
                  <SignOutButton />
                </span>
              </>
            ) : (
              <>
                <Link href="/o-demu" className="ml-auto text-sm text-stone-500 hover:text-stone-900">
                  O demu
                </Link>
                <Link href="/auth/sign-in">Přihlásit</Link>
              </>
            )}
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6 pb-24">{children}</main>
        <FeedbackWidget />
      </body>
    </html>
  );
}
