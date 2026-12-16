import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChapterSection from "./components/ChapterSection";
import ContactSection from "./components/ContactSection";
import DeskSection from "./components/DeskSection";
import HeroSection from "./components/HeroSection";
import Hud, { SoundState, Toast } from "./components/Hud";
import Intro from "./components/Intro";
import OriginSection from "./components/OriginSection";
import StackSection from "./components/StackSection";
import Computer from "./computer";
import { PageContext, PageContextValue } from "./context";
import { PostsContext, PostSummary } from "./posts";
import { cx } from "./cx";
import { chapters } from "./data/chapters";
import { CONTACT_LEVEL, DESK_LEVEL, FIRST_CHAPTER_LEVEL } from "./data/levels";
import styles from "./DubaiNights.module.css";
import { useComputer } from "./hooks/useComputer";
import { useIntro } from "./hooks/useIntro";
import { useLevelProgress } from "./hooks/useLevelProgress";
import {
  prefersReducedMotion,
  useReducedMotion,
} from "./hooks/useReducedMotion";
import { useTimers } from "./hooks/useTimers";
import { createScene } from "./scene";
import type { SceneHandle } from "./types";

// Lets the camera start blending in before sections begin reporting.
const TRACKING_DELAY_MS = 400;
const TOAST_MS = 1800;

const isTyping = (target: EventTarget | null) =>
  target instanceof Element && target.closest("input, textarea") !== null;

export default function DubaiNights({ posts }: { posts: PostSummary[] }) {
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const setTimer = useTimers();

  const intro = useIntro();
  const [entered, setEntered] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [inRoom, setInRoom] = useState(false);
  const [sound, setSound] = useState<SoundState>("off");
  const [toast, setToast] = useState<Toast>({ text: "", visible: false });

  const computer = useComputer(sceneRef);
  const { open: openComputer } = computer;
  const { onProgress, onReady, skip } = intro;

  const glitch = useCallback(() => sceneRef.current?.glitch(), []);
  const chime = useCallback(() => sceneRef.current?.chime(), []);
  const progress = useLevelProgress({
    enabled: tracking,
    onEnter: glitch,
    onUnlock: chime,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: SceneHandle;
    try {
      scene = createScene(canvas, {
        reducedMotion: prefersReducedMotion(),
        onIntroProgress: onProgress,
        onIntroReady: onReady,
        onRoomChange: setInRoom,
        onScreenClick: () => openComputer("blog", 0),
      });
    } catch {
      skip();
      return;
    }
    sceneRef.current = scene;
    return () => {
      sceneRef.current = null;
      scene.dispose();
    };
  }, [onProgress, onReady, skip, openComputer]);

  const applySound = useCallback(
    (scene: SceneHandle) =>
      scene.toggleSound().then(
        (on) => setSound(on ? "on" : "off"),
        () => setSound("unavailable"),
      ),
    [],
  );

  const enteredRef = useRef(false);
  const enter = useCallback(() => {
    // Wheel and touch events can arrive in bursts before the listeners are removed.
    if (enteredRef.current) return;
    enteredRef.current = true;
    setEntered(true);
    setTimer("tracking", () => setTracking(true), TRACKING_DELAY_MS);
    const scene = sceneRef.current;
    if (!scene) return;
    scene.start();
    applySound(scene).then(() => {
      if (sceneRef.current === scene) scene.boom();
    });
  }, [applySound, setTimer]);

  useEffect(() => {
    if (entered) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      enter();
    };
    const passive = { passive: true };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", enter, passive);
    window.addEventListener("touchstart", enter, passive);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", enter);
      window.removeEventListener("touchstart", enter);
    };
  }, [entered, enter]);

  const canUseComputer = entered && inRoom && !computer.seated;

  useEffect(() => {
    if (!entered) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const key = event.key.toLowerCase();
      if (key === "e" && canUseComputer) {
        openComputer("blog", 0);
        return;
      }
      const scene = sceneRef.current;
      if (key !== "r" || !scene) return;
      const rave = scene.toggleRave();
      setToast({
        text: rave ? "Rave mode on" : "Rave mode off",
        visible: true,
      });
      setTimer(
        "toast",
        () => setToast((prev) => ({ ...prev, visible: false })),
        TOAST_MS,
      );
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entered, canUseComputer, openComputer, setTimer]);

  const toggleSound = useCallback(() => {
    const scene = sceneRef.current;
    if (scene) applySound(scene);
    else setSound("unavailable");
  }, [applySound]);

  const { activeLevel, registerSection } = progress;
  const page = useMemo<PageContextValue>(
    () => ({
      activeLevel,
      reducedMotion,
      registerSection,
      openComputer,
      glitch,
    }),
    [activeLevel, reducedMotion, registerSection, openComputer, glitch],
  );

  return (
    <PostsContext.Provider value={posts}>
      <PageContext.Provider value={page}>
        <div className={styles.root}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            aria-hidden="true"
          />
          <Intro {...intro.state} dismissed={entered} onDismiss={enter} />
          <Hud
            concealed={!entered}
            progress={progress}
            sound={sound}
            toast={toast}
            canUseComputer={canUseComputer}
            onToggleSound={toggleSound}
            onUseComputer={() => openComputer("blog", 0)}
          />
          <main className={cx(styles.main, !entered && styles.concealed)}>
            <HeroSection level={0} />
            <OriginSection level={1} />
            <StackSection level={2} />
            {chapters.map((chapter, index) => (
              <ChapterSection
                key={chapter.title}
                chapter={chapter}
                index={index}
                level={FIRST_CHAPTER_LEVEL + index}
              />
            ))}
            <DeskSection level={DESK_LEVEL} />
            <ContactSection level={CONTACT_LEVEL} />
          </main>
          <Computer
            {...computer.state}
            reducedMotion={reducedMotion}
            onAppChange={computer.setApp}
            onPostChange={computer.setPost}
            onClose={computer.close}
          />
        </div>
        <style jsx global>{`
          :root {
            color-scheme: dark;
            --bg: #05070d;
            --ink: #eef2fb;
            --dim: #9aa6bd;
            --cy: #a9c8ff;
            --mg: #7fa4ff;
            --am: #ffb347;
            --yl: #a9c8ff;
            --panel: rgba(10, 14, 26, 0.58);
          }
          * {
            min-width: 0;
          }
          html,
          body {
            margin: 0;
            background: var(--bg);
            color: var(--ink);
            overflow-x: clip;
          }
          /* Doubled-up selector so it beats the site-wide link reset regardless of stylesheet order. */
          body a {
            color: var(--cy);
          }
          :focus-visible {
            outline: 2px solid var(--cy);
            outline-offset: 3px;
          }
          @media (prefers-reduced-motion: reduce) {
            *,
            *::before,
            *::after {
              animation: none !important;
              transition: none !important;
            }
          }
        `}</style>
      </PageContext.Provider>
    </PostsContext.Provider>
  );
}
