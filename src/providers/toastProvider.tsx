"use client";
import React from "react";
import { Toaster } from "sonner";

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        theme="light"
        expand={false}
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: "2px",
            fontFamily: "var(--font-sans, inherit)",
          },
        }}
      />
    </>
  );
}
