"use client";

import { Toaster } from "sonner";
import { useTheme } from "./ThemeProvider";

export function ToastNotifications() {
  const { theme } = useTheme();

  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      richColors
      toastOptions={{
        style: {
          background: "var(--bg-card)",
          color: "var(--text-primary)",
          border: "1px solid var(--border-subtle)",
          boxShadow: "var(--shadow-card)",
          fontFamily: "var(--font-sans)",
        },
      }}
    />
  );
}
