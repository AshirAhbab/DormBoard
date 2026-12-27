"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/utils";

export function PwaRegister() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    const swUrl = withBasePath("/sw.js");
    const scope = withBasePath("/");

    navigator.serviceWorker
      .register(swUrl, { scope })
      .catch(() => {
        // Non-fatal in private browsing or unsupported environments
      });
  }, []);

  return null;
}
