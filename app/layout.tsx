import type { Metadata } from "next";
import { Syne, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import RenderProgressFloater from "@/app/components/RenderProgressFloater";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "DataToVideo — Spreadsheet to Animated Video",
  description:
    "Turn spreadsheet data into professionally animated infographic videos. No editing software required.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={`${syne.variable} ${jetbrainsMono.variable} antialiased`}>
        {children}
        <RenderProgressFloater />
        <Toaster theme="dark" position="top-right" richColors />
      </body>
    </html>
  );
}
