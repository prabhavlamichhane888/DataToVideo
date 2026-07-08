import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import RenderProgressFloater from "@/app/components/RenderProgressFloater";
import { ThemeProvider } from "@/app/components/ThemeProvider";
import CookieConsent from "@/app/components/CookieConsent";
import { JobQueueProvider } from "@/app/context/JobQueueContext";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://datatovideo.codetoship.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Data Comparison Video Maker | Spreadsheet to Video – DataToVideo",
    template: "%s | DataToVideo",
  },
  description:
    "Make a data comparison video online in minutes. Upload a spreadsheet, pick a template, export a 1080p animated comparison video. No editing software, no watermark.",
  keywords: [
    "data comparison video",
    "data comparison video maker",
    "data comparison video template",
    "how to make a data comparison video",
    "comparison video maker",
    "spreadsheet to video",
  ],
  openGraph: {
    type: "website",
    siteName: "DataToVideo",
    title: "Data Comparison Video Maker | Spreadsheet to Video",
    description:
      "Make a data comparison video online in minutes. Upload a spreadsheet, pick a template, export a 1080p animated comparison video.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Data Comparison Video Maker | Spreadsheet to Video",
    description:
      "Make a data comparison video online in minutes. Upload a spreadsheet, pick a template, export a 1080p animated comparison video.",
  },
  alternates: {
    canonical: "/",
  },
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
          <JobQueueProvider>
            {children}
            <RenderProgressFloater />
            <Toaster theme="system" position="top-right" richColors />
            <CookieConsent />
          </JobQueueProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
