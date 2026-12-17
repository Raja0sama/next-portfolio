import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChapterSection from "./components/ChapterSection";
import ContactSection from "./components/ContactSection";
import DeskSection from "./components/DeskSection";
import HeroSection from "./components/HeroSection";
import Hud, { SoundState, Toast } from "./components/Hud";
import Intro from "./components/Intro";
import OriginSection from "./components/OriginSection";
import StackSection from "./components/StackSection";
import RunOverlay from "./components/RunOverlay";
import Toolbar, { NAME_MAX_LENGTH } from "./components/Toolbar";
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
import { TOKEN_COUNT } from "./scene/tokens";
import { readStored, writeStored } from "./storage";
import type { RunState, SceneHandle, TimeOfDay } from "./types";

// Lets the camera start blending in before sections begin reporting.
const TRACKING_DELAY_MS = 400;
const TOAST_MS = 1800;
const TOKEN_TOAST_MS = 4200;
const TIMES: TimeOfDay[] = ["auto", "dusk", "night", "dawn"];

const readVisited = () => readStored("visited") === "1";
const readName = () => cleanName(readStored("name") ?? "");

function cleanName(name: string): string {
  return name
    .replace(/[^\p{L}\p{N} .&'-]/gu, "")
    .trim()
    .slice(0, NAME_MAX_LENGTH)
    .toUpperCase();
}

function readTokens(): number[] {
  try {
    const ids: unknown = JSON.parse(readStored("tokens") ?? "[]");
    return Array.isArray(ids)
      ? ids.filter((id) => Number.isInteger(id) && id >= 0 && id < TOKEN_COUNT)
      : [];
  } catch {
    return [];
  }
}

const isTyping = (target: EventTarget | null) =>
  target instanceof Element && target.closest("input, textarea") !== null;

interface DubaiNightsProps {
  posts: PostSummary[];
  stars: number | null;
}

export default function DubaiNights({ posts, stars }: DubaiNightsProps) {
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
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [rain, setRain] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("auto");
  const [photoMode, setPhotoMode] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [tokens, setTokens] = useState<number[]>([]);
  const [run, setRun] = useState<RunState | null>(null);
  const [bestRun, setBestRun] = useState(0);

  const showToast = useCallback(
    (text: string, label?: string, ms = TOAST_MS) => {
      setToast({ text, label, visible: true });
      setTimer(
        "toast",
        () => setToast((prev) => ({ ...prev, visible: false })),
        ms,
      );
    },
    [setTimer],
  );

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
  const { scrollToLevel } = progress;

  const collect = useCallback(
    (id: number) => {
      const stored = readTokens();
      const found = stored.includes(id) ? stored : [...stored, id];
      writeStored("tokens", JSON.stringify(found));
      setTokens(found);
      const chapter = chapters[id % chapters.length];
      if (found.length === TOKEN_COUNT) {
        sceneRef.current?.setGoldShip(true);
        showToast("Gold ship unlocked", "All tokens found", TOKEN_TOAST_MS);
      } else {
        showToast(
          `${chapter.stat} ${chapter.statLabel}`,
          `Token ${found.length}/${TOKEN_COUNT}`,
          TOKEN_TOAST_MS,
        );
      }
    },
    [showToast],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: SceneHandle;
    try {
      scene = createScene(canvas, {
        reducedMotion: prefersReducedMotion(),
        quickIntro: readVisited(),
        onIntroProgress: onProgress,
        onIntroReady: onReady,
        onRoomChange: setInRoom,
        onScreenClick: () => openComputer("blog", 0),
        stars: stars ?? undefined,
        visitorName: readName(),
        collected: readTokens(),
        onHover: setHoverLabel,
        onSignClick: (chapter) => scrollToLevel(FIRST_CHAPTER_LEVEL + chapter),
        onCollect: collect,
        onRunUpdate: setRun,
      });
    } catch {
      skip();
      return;
    }
    sceneRef.current = scene;
    const found = readTokens();
    setTokens(found);
    setVisitorName(readName());
    scene.setGoldShip(found.length === TOKEN_COUNT);
    setBestRun(Number(readStored("best-run")) || 0);
    return () => {
      sceneRef.current = null;
      scene.dispose();
    };
  }, [onProgress, onReady, skip, openComputer, stars, scrollToLevel, collect]);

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
    writeStored("visited", "1");
    setTimer("tracking", () => setTracking(true), TRACKING_DELAY_MS);
    const scene = sceneRef.current;
    if (!scene) return;
    scene.start();
    // Phones: tilt to look around and steer. Needs this tap on iOS.
    if (window.matchMedia("(pointer: coarse)").matches) void scene.enableTilt();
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
      if (!scene) return;
      if (key === "escape" && photoMode) {
        scene.setPhotoMode(false);
        setPhotoMode(false);
      }
      if (key === "r")
        showToast(scene.toggleRave() ? "Rave mode on" : "Rave mode off");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entered, canUseComputer, openComputer, showToast, photoMode]);

  const startRun = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setPhotoMode(false);
    setPhotoMode(false);
    scene.startRun();
    setRun({ score: 0, speed: 0, over: false });
  }, []);

  const stopRun = useCallback(() => {
    sceneRef.current?.stopRun();
    setRun(null);
  }, []);

  const runScore = run?.over ? run.score : 0;
  useEffect(() => {
    if (runScore <= bestRun) return;
    setBestRun(runScore);
    writeStored("best-run", String(runScore));
  }, [runScore, bestRun]);

  const running = run !== null;
  useEffect(() => {
    if (!running) return;
    // The page must not scroll under the run: arrow keys steer the ship.
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") stopRun();
      if (event.key.startsWith("Arrow") || event.key === " ")
        event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.documentElement.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [running, stopRun]);

  const toggleRain = () => {
    sceneRef.current?.setRain(!rain);
    setRain(!rain);
  };

  const cycleTime = () => {
    const next = TIMES[(TIMES.indexOf(timeOfDay) + 1) % TIMES.length];
    sceneRef.current?.setTimeOfDay(next);
    setTimeOfDay(next);
  };

  const changeName = (raw: string) => {
    const name = cleanName(raw);
    writeStored("name", name);
    setVisitorName(name);
    sceneRef.current?.setVisitorName(name);
    if (name) showToast("Look right on the avenue", "Your sign is up", 3200);
  };

  const changePhotoMode = (on: boolean) => {
    sceneRef.current?.setPhotoMode(on);
    setPhotoMode(on);
  };

  const capture = () => {
    const image = sceneRef.current?.capture();
    if (!image) return;
    const link = document.createElement("a");
    link.href = image;
    link.download = "dubai-nights.jpg";
    link.click();
  };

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
      startRun,
    }),
    [
      activeLevel,
      reducedMotion,
      registerSection,
      openComputer,
      glitch,
      startRun,
    ],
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
          <Toolbar
            key={visitorName}
            concealed={!entered || computer.state.open || running}
            photoMode={photoMode}
            rain={rain}
            timeOfDay={timeOfDay}
            visitorName={visitorName}
            tokensFound={tokens.length}
            tokenCount={TOKEN_COUNT}
            hoverLabel={hoverLabel}
            onToggleRain={toggleRain}
            onCycleTime={cycleTime}
            onNameChange={changeName}
            onPhotoMode={changePhotoMode}
            onCapture={capture}
            onStartRun={startRun}
          />
          {run && (
            <RunOverlay
              run={run}
              best={bestRun}
              onSteer={(steer) => sceneRef.current?.setRunSteer(steer)}
              onRetry={startRun}
              onExit={stopRun}
            />
          )}
          <Hud
            concealed={!entered || photoMode || running}
            progress={progress}
            sound={sound}
            toast={toast}
            canUseComputer={canUseComputer}
            onToggleSound={toggleSound}
            onUseComputer={() => openComputer("blog", 0)}
          />
          <main
            className={cx(
              styles.main,
              (!entered || photoMode || running) && styles.concealed,
            )}
          >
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
