"use client";

import React from "react";
import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import dynamic from "next/dynamic";
import { store } from "@/store";
import { queryClient } from "@/lib/queryClient";

const ParticleCanvas = dynamic(() => import("@/components/layout/ParticleCanvas"), {
  ssr: false,
});

const CustomCursor = dynamic(() => import("@/components/layout/CustomCursor"), {
  ssr: false,
});

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ParticleCanvas />
        <CustomCursor />
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#090e1a",
              color: "#f8fafc",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "12px",
              fontSize: "14px",
            },
            success: {
              iconTheme: {
                primary: "#10B981",
                secondary: "#020817",
              },
            },
            error: {
              iconTheme: {
                primary: "#EF4444",
                secondary: "#020817",
              },
            },
          }}
        />
      </QueryClientProvider>
    </Provider>
  );
}
