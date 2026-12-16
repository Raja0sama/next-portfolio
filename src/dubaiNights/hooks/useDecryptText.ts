import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*/<>";
const DURATION_MS = 900;
const TICK_MS = 40;

const scramble = (text: string, revealed: number) =>
  text.slice(0, revealed) +
  Array.from(text.slice(revealed), (char) =>
    char === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
  ).join("");

// Scrambles the text and reveals it left to right each time `active` turns on.
export function useDecryptText(text: string, active: boolean): string {
  const [display, setDisplay] = useState(text);
  const timer = useRef<number>();

  useEffect(() => {
    if (!active) return;
    const startedAt = performance.now();
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const progress = Math.min(
        1,
        (performance.now() - startedAt) / DURATION_MS
      );
      if (progress >= 1) {
        window.clearInterval(timer.current);
        setDisplay(text);
        return;
      }
      setDisplay(scramble(text, Math.floor(text.length * progress)));
    }, TICK_MS);
    // No cleanup here: a run that has started finishes even if the section stops being active.
  }, [active, text]);

  useEffect(() => () => window.clearInterval(timer.current), []);

  return display;
}
