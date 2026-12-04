import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Physio3D — Physiotherapy & Rehabilitation",
  description:
    "Interactive 3D physiotherapy atlas based on Kisner & Colby Therapeutic Exercise: clinical and postural disorders, layman search, Acute / Sub-Acute / Chronic weekly protocols and YouTube demonstrations.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <SiteHeader />
        <main>{children}</main>
        <footer className="mt-16 border-t border-slate-800 bg-slate-950">
          <div className="mx-auto max-w-7xl px-6 py-6 text-xs text-slate-500">
            Physio3D is an educational tool aligned with Kisner &amp; Colby&apos;s <em>Therapeutic Exercise</em> principles. It does
            not replace individual assessment by a licensed physiotherapist or physician. Stop any exercise that causes red-flag
            symptoms and seek medical advice.
          </div>
        </footer>
      </body>
    </html>
  );
}
