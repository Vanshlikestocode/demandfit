import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { CHECKED } from "@/lib/tariff";
import "./globals.css";

const sans = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "Demandfit: the contract demand that costs your factory least", template: "%s | Demandfit" },
  description: "For MSEDCL high-tension factories in Maharashtra. Enter 12 electricity bills and see which contract demand would have cost least, with the tariff clause behind each rupee.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={sans.variable}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link href="/" className="mark">
            <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13.5" /><path d="M16 17 23 8" /></svg>
            Demandfit
          </Link>
          <nav aria-label="Main">
            <Link href="/#bills">Your bills</Link>
            <Link href="/rules">Rules and accuracy</Link>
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
