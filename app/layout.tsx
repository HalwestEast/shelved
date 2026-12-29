import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NoScriptNotice } from "@/components/no-script-notice";
import { SiteHeader } from "@/components/site-header";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SITE_ORIGIN } from "@/lib/site-origin";
import "lenis/dist/lenis.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: SITE_ORIGIN,
  title: "Shelved",
  description: "Discover great books, create and share your own lists.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScroll />
        <SiteHeader />
        <NoScriptNotice />
        {children}
      </body>
    </html>
  );
}
