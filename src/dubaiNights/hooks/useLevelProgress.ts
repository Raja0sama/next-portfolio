import { RefCallback, useCallback, useEffect, useRef, useState } from "react";
import { levels } from "../data/levels";
import { useTimers } from "./useTimers";

const OBJECTIVE_MS = 4200;
const UNLOCK_MS = 2800;
const MISSION_DELAY_MS = 3000;
const MISSION_MS = 3500;

export interface Banner {
  level: number;
  visible: boolean;
}

export interface LevelProgress {
  // -1 until the first section has been reached.
  activeLevel: number;
  objective: Banner | null;
  unlock: (Banner & { count: number }) | null;
  unlockedCount: number;
  missionComplete: boolean;
  registerSection(level: number): RefCallback<HTMLElement>;
  scrollToLevel(level: number): void;
}

interface Options {
  enabled: boolean;
  onEnter(level: number): void;
  onUnlock(level: number): void;
}

export function useLevelProgress(options: Options): LevelProgress {
  const { enabled } = options;
  const [activeLevel, setActiveLevel] = useState(-1);
  const [objective, setObjective] = useState<LevelProgress["objective"]>(null);
  const [unlock, setUnlock] = useState<LevelProgress["unlock"]>(null);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [missionComplete, setMissionComplete] = useState(false);

  const setTimer = useTimers();
  const sections = useRef<(HTMLElement | null)[]>([]);
  const refCallbacks = useRef(new Map<number, RefCallback<HTMLElement>>());
  const unlocked = useRef(new Set<number>());
  const handlers = useRef(options);

  useEffect(() => {
    handlers.current = options;
  });

  const registerSection = useCallback((level: number) => {
    let callback = refCallbacks.current.get(level);
    if (!callback) {
      callback = (element) => {
        sections.current[level] = element;
      };
      refCallbacks.current.set(level, callback);
    }
    return callback;
  }, []);

  const scrollToLevel = useCallback((level: number) => {
    sections.current[level]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let current = -1;

    const enter = (level: number) => {
      setActiveLevel(level);
      handlers.current.onEnter(level);

      setObjective({ level, visible: true });
      setTimer(
        "objective",
        () => setObjective({ level, visible: false }),
        OBJECTIVE_MS,
      );

      if (unlocked.current.has(level)) return;
      unlocked.current.add(level);
      const count = unlocked.current.size;
      setUnlockedCount(count);
      setUnlock({ level, count, visible: true });
      setTimer(
        "unlock",
        () => setUnlock({ level, count, visible: false }),
        UNLOCK_MS,
      );
      handlers.current.onUnlock(level);

      if (count === levels.length) {
        setTimer(
          "mission",
          () => {
            setMissionComplete(true);
            setTimer("mission", () => setMissionComplete(false), MISSION_MS);
          },
          MISSION_DELAY_MS,
        );
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const level = sections.current.indexOf(entry.target as HTMLElement);
          if (level < 0 || level === current) return;
          current = level;
          enter(level);
        });
      },
      { threshold: 0.45 },
    );
    sections.current.forEach((section) => section && observer.observe(section));
    return () => observer.disconnect();
  }, [enabled, setTimer]);

  return {
    activeLevel,
    objective,
    unlock,
    unlockedCount,
    missionComplete,
    registerSection,
    scrollToLevel,
  };
}
