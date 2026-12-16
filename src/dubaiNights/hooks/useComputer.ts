import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { ComputerAppId, ComputerState, SceneHandle } from "../types";
import { prefersReducedMotion } from "./useReducedMotion";
import { useTimers } from "./useTimers";

// Time the camera needs to reach the monitor before the screen appears.
const SIT_DOWN_MS = 1100;
const STAND_UP_MS = 400;

export function useComputer(scene: RefObject<SceneHandle | null>) {
  const [state, setState] = useState<ComputerState>({
    open: false,
    app: "blog",
    post: 0,
  });
  // True from the moment the visitor sits down until they have fully stood up again.
  const [seated, setSeated] = useState(false);
  const seatedRef = useRef(false);
  const openRef = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const setTimer = useTimers();

  const open = useCallback(
    (app: ComputerAppId, post?: number) => {
      if (seatedRef.current) return;
      seatedRef.current = true;
      setSeated(true);
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      scene.current?.setComputerOpen(true);
      setTimer(
        "computer",
        () => {
          openRef.current = true;
          setState((prev) => ({ open: true, app, post: post ?? prev.post }));
          scene.current?.glitch();
        },
        prefersReducedMotion() ? 0 : SIT_DOWN_MS
      );
    },
    [scene, setTimer]
  );

  const close = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    setState((prev) => ({ ...prev, open: false }));
    setTimer(
      "computer",
      () => {
        seatedRef.current = false;
        setSeated(false);
        scene.current?.setComputerOpen(false);
        opener.current?.focus();
      },
      STAND_UP_MS
    );
  }, [scene, setTimer]);

  const setApp = useCallback(
    (app: ComputerAppId) => setState((prev) => ({ ...prev, app })),
    []
  );
  const setPost = useCallback(
    (post: number) => setState((prev) => ({ ...prev, post })),
    []
  );

  useEffect(() => {
    if (!seated) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [seated]);

  return { state, seated, open, close, setApp, setPost };
}
