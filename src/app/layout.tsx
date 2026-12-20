import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ToastNotifications } from "@/components/ToastNotifications";

export const metadata: Metadata = {
  title: "MyPaste — Clean Pastebin & JSON Snippet Manager",
  description:
    "Create, store, manage, and share text snippets, code, and JSON configurations with raw API access.",
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var t = localStorage.getItem('mypaste_theme_v1');
    if (t === 'light' || t === 'dark') {
      document.documentElement.setAttribute('data-theme', t);
    }
  } catch(e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <Suspense
            fallback={
              <div className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full">
            <Suspense fallback={null}>{children}</Suspense>
          </main>
          <Footer />
          <ToastNotifications />
        </ThemeProvider>
      </body>
    </html>
  );
}
