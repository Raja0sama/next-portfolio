import { createContext, RefCallback, useContext } from "react";
import type { ComputerAppId } from "./types";

export interface PageContextValue {
  activeLevel: number;
  reducedMotion: boolean;
  registerSection(level: number): RefCallback<HTMLElement>;
  openComputer(app: ComputerAppId, post?: number): void;
  glitch(): void;
  startRun(): void;
}

export const PageContext = createContext<PageContextValue | null>(null);

export function usePage(): PageContextValue {
  const value = useContext(PageContext);
  if (!value) throw new Error("usePage must be used inside <DubaiNights>");
  return value;
}
