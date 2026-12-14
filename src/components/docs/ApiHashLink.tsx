"use client";

import type { ReactNode, MouseEvent } from "react";

type Props = {
  id: string;
  children: ReactNode;
  className?: string;
};

/** Smooth-scroll to an in-page API member / section (reference pages use window scroll). */
export function ApiHashLink({ id, children, className }: Props) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const offset = 96;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    history.replaceState(null, "", `#${encodeURIComponent(id)}`);
  }

  return (
    <a href={`#${encodeURIComponent(id)}`} onClick={onClick} className={className}>
      {children}
    </a>
  );
}
