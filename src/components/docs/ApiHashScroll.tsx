"use client";

import { useEffect } from "react";

/** Honor `#member` deep-links when landing on a reference page. */
export function ApiHashScroll() {
  useEffect(() => {
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw) return;
    let id = raw;
    try {
      id = decodeURIComponent(raw);
    } catch {
      /* keep raw */
    }
    const run = () => {
      const target = document.getElementById(id);
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    };
    const frame = window.requestAnimationFrame(() => {
      window.setTimeout(run, 40);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return null;
}
