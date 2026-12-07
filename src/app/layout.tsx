import type { Metadata } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import Link from "next/link";
import { CHECKED } from "@/lib/tariff";
import "./globals.css";

const sans = Sofia_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const loud = Sofia_Sans_Extra_Condensed({ subsets: ["latin", "latin-ext"], weight: ["800", "900"], variable: "--font-loud" });

export const metadata: Metadata = {
  title: { default: "Demandfit: the contract demand that costs your factory least", template: "%s | Demandfit" },
  description: "For MSEDCL high-tension factories in Maharashtra. Enter 12 electricity bills and see which contract demand would have cost least, with the tariff clause behind each rupee.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${loud.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link href="/" className="mark">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 28V14M13 28V8M20 28V4M27 28V11" /><path className="lv" d="M1 11h30" /></svg>
            Demandfit
          </Link>
          <nav aria-label="Main">
            <Link href="/#bills" className="go">Skip to the tool</Link>
            <Link href="/rules">Rules</Link>
            <Link href="/#price">Price</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <p>Not connected with MSEDCL or MERC. Tariff checked {CHECKED}. This is an estimate: MSEDCL decides your bill and your application.</p>
          <p>Your bills stay in this browser. We have no server, accounts or tracking.</p>
        </footer>
      </body>
    </html>
  );
}
