import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import RenderProgressFloater from "@/app/components/RenderProgressFloater";
import { ThemeProvider } from "@/app/components/ThemeProvider";
import CookieConsent from "@/app/components/CookieConsent";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "DataToVideo: Spreadsheet to Animated Video",
  description:
    "Turn spreadsheet data into professionally animated infographic videos. No editing software required.",
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${plusJakartaSans.variable} antialiased`}>
        <ThemeProvider>
          {children}
          <RenderProgressFloater />
          <Toaster theme="system" position="top-right" richColors />
          <CookieConsent />
        </ThemeProvider>
      </body>
    </html>
  );
}
