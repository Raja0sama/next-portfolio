import { useCallback, useState } from "react";
import type { IntroStage } from "../types";
import { useTimers } from "./useTimers";

const PROMPT_DELAY_MS = 1200;
const STATUS_FADE_DELAY_MS = 1600;

export interface IntroState {
  // null until the scene starts constructing the city.
  stage: IntroStage | null;
  titleShown: boolean;
  promptShown: boolean;
  statusFaded: boolean;
}

export function useIntro() {
  const [stage, setStage] = useState<IntroStage | null>(null);
  const [titleShown, setTitleShown] = useState(false);
  const [promptShown, setPromptShown] = useState(false);
  const [statusFaded, setStatusFaded] = useState(false);
  const setTimer = useTimers();

  const onReady = useCallback(() => {
    setTitleShown(true);
    setTimer("prompt", () => setPromptShown(true), PROMPT_DELAY_MS);
    setTimer("status", () => setStatusFaded(true), STATUS_FADE_DELAY_MS);
  }, [setTimer]);

  // No scene to wait for: let the visitor in straight away.
  const skip = useCallback(() => {
    setTitleShown(true);
    setPromptShown(true);
  }, []);

  const state: IntroState = { stage, titleShown, promptShown, statusFaded };
  return { state, onProgress: setStage, onReady, skip };
}
