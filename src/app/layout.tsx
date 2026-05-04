import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next";

import { Toaster } from "@/components/ui/sonner";
import { TRPCReactProvider } from "@/trpc/client";
import { PageLoadingProvider } from "@/components/page-loader";

import Script from "next/script";

import { ThemeProvider } from "@/components/theme-provider";

import { ChatbotWrapper } from "@/components/chatbot-wrapper";


import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "IntelliHire - AI Powered Career Assistant",
  description: "Analyze resumes, practice coding, and conduct AI-led interviews with IntelliHire.",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script 
          src="https://js.puter.com/v2/" 
          strategy="beforeInteractive"
        />
      </head>
      <body
        className={`${inter.className} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <NuqsAdapter>
            <PageLoadingProvider>
              <TRPCReactProvider>
                <ChatbotWrapper />
                <Toaster />
                {children}
              </TRPCReactProvider>
            </PageLoadingProvider>
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  );
}
