import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "App Store Pulse — Google Play & Apple App Store Telemetry Dashboard",
  description:
    "Open-source Next.js 15 mobile app telemetry dashboard tracking live Apple App Store & Google Play ratings, versions, parity drift, sentiment-tagged reviews, release checklists & embeddable SVG badges.",
  keywords: [
    "App Store",
    "Google Play",
    "Mobile Telemetry",
    "Next.js 15",
    "Open Source Dashboard",
    "Flutter",
    "iOS",
    "Android",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#060910] font-sans text-slate-100 antialiased selection:bg-[#00d2ff]/25 selection:text-cyan-200">
        {children}
      </body>
    </html>
  );
}
