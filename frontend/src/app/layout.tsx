import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";
import ClientInitializer from "@/components/ClientInitializer";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "Runway | Startup Simulation Platform",
  description: "High-stakes multi-player corporate strategy & venture capital accelerator simulation organized by VJ DataQuesters at VNR VJIET.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-[#05070D] text-gray-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-400">
        {children}
        <ClientInitializer />
      </body>
    </html>
  );
}
