"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { effectGlossary } from "@/lib/effect-hints";

type Hint = { name: string; x: number; y: number; above: boolean };

export function EffectTooltip() {
  const [hint, setHint] = useState<Hint | null>(null);

  useEffect(() => {
    let trigger: HTMLElement | null = null;
    let pointer = "";
    const rememberPointer = (event: PointerEvent) => {
      pointer = event.pointerType;
    };
    let mode: "hover" | "focus" | "tap";
    const target = (event: Event) =>
      event.target instanceof Element
        ? event.target.closest<HTMLElement>(".effect-hint")
        : null;
    const close = () => {
      trigger?.removeAttribute("aria-describedby");
      trigger = null;
      setHint(null);
    };
    const open = (element: HTMLElement, source: typeof mode) => {
      const name = element.dataset.effect;
      if (!name || !Object.hasOwn(effectGlossary, name)) return;
      trigger?.removeAttribute("aria-describedby");
      trigger = element;
      mode = source;
      element.setAttribute("aria-describedby", "effect-tooltip");
      const rect = element.getBoundingClientRect();
      const width = Math.min(340, window.innerWidth - 24);
      const above = window.innerHeight - rect.bottom < Math.min(245, rect.top);
      const x = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - width - 12),
      );
      setHint({ name, x, y: above ? rect.top - 8 : rect.bottom + 8, above });
    };
    const over = (event: PointerEvent) => {
      const element = target(event);
      if (event.pointerType === "mouse" && element && mode !== "tap")
        open(element, "hover");
    };
    const out = (event: PointerEvent) => {
      if (
        mode === "hover" &&
        trigger === target(event) &&
        !(
          event.relatedTarget instanceof Node &&
          trigger?.contains(event.relatedTarget)
        )
      )
        close();
    };
    const focus = (event: FocusEvent) => {
      const element = target(event);
      if (element?.matches(":focus-visible")) open(element, "focus");
    };
    const blur = (event: FocusEvent) => {
      if (trigger === target(event)) close();
    };
    const click = (event: MouseEvent) => {
      const element = target(event);
      if (!element || (trigger === element && mode === "tap")) close();
      else if (pointer !== "mouse" || event.detail === 0) open(element, "tap");
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", rememberPointer);
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      trigger?.removeAttribute("aria-describedby");
      document.removeEventListener("pointerdown", rememberPointer);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, []);

  if (!hint) return null;
  const effect = effectGlossary[hint.name];
  return createPortal(
    <div
      id="effect-tooltip"
      role="tooltip"
      className="effect-tooltip"
      style={{
        left: hint.x,
        top: hint.y,
        transform: hint.above ? "translateY(-100%)" : undefined,
      }}
    >
      <strong>{hint.name}</strong>
      <span>{effect.type}</span>
      <p>{effect.description}</p>
    </div>,
    document.body,
  );
}
