import { cx } from "../cx";
import { FIRST_CHAPTER_LEVEL, levels } from "../data/levels";
import type { LevelProgress } from "../hooks/useLevelProgress";
import styles from "./Hud.module.css";

export type SoundState = "off" | "on" | "unavailable";

const SOUND_LABELS: Record<SoundState, string> = {
  off: "Sound off",
  on: "Sound on",
  unavailable: "No audio",
};

export interface Toast {
  label?: string;
  text: string;
  visible: boolean;
}

interface HudProps {
  concealed: boolean;
  progress: LevelProgress;
  sound: SoundState;
  toast: Toast;
  canUseComputer: boolean;
  onToggleSound(): void;
  onUseComputer(): void;
}

export default function Hud({
  concealed,
  progress,
  sound,
  toast,
  canUseComputer,
  onToggleSound,
  onUseComputer,
}: HudProps) {
  const {
    activeLevel,
    objective,
    unlock,
    unlockedCount,
    missionComplete,
    scrollToLevel,
  } = progress;
  const levelNumber = String(Math.max(activeLevel, 0) + 1).padStart(2, "0");

  return (
    <div className={cx(styles.hud, concealed && styles.concealed)}>
      <div className={styles.top}>
        <span>
          <b>RAJA OSAMA</b> · DUBAI NIGHTS
        </span>
        <span>
          {levelNumber} / {levels.length}
        </span>
        <button className={styles.sound} type="button" onClick={onToggleSound}>
          {SOUND_LABELS[sound]}
        </button>
      </div>

      <div className={styles.dots}>
        {levels.map(({ achievement }, level) => (
          <button
            key={level}
            type="button"
            className={styles.dotButton}
            aria-label={`Go to ${achievement}`}
            aria-current={level === activeLevel ? "step" : undefined}
            title={achievement}
            tabIndex={concealed ? -1 : 0}
            onClick={() => scrollToLevel(level)}
          >
            <span
              className={cx(styles.dot, level === activeLevel && styles.dotOn)}
            />
          </button>
        ))}
      </div>

      <div className={cx(styles.toast, toast.visible && styles.toastOn)}>
        <b>{toast.label ?? "Hidden"}</b>
        <span>{toast.text}</span>
      </div>

      <div className={styles.progress}>
        SEEN <span className={styles.progressCount}>{unlockedCount}</span>/
        {levels.length}
      </div>

      <div className={cx(styles.unlock, unlock?.visible && styles.unlockOn)}>
        <div className={styles.rule} />
        <h3>{unlock && levels[unlock.level].achievement}</h3>
        <small>
          {unlock &&
            `${
              levels[unlock.level].isChapter
                ? `CHAPTER ${unlock.level - FIRST_CHAPTER_LEVEL + 1}`
                : "SECTION"
            } · ${unlock.count} / ${levels.length}`}
        </small>
        <div className={styles.rule} />
      </div>

      <div
        className={cx(
          styles.objective,
          objective?.visible && styles.objectiveOn,
        )}
      >
        <b>NOW VIEWING</b>
        <span>{objective && levels[objective.level].objective}</span>
      </div>

      <div className={cx(styles.mission, missionComplete && styles.missionOn)}>
        <h3>THE WHOLE CITY</h3>
        <span>ALL {levels.length} SECTIONS SEEN</span>
      </div>

      <button
        className={cx(styles.use, canUseComputer && styles.useOn)}
        type="button"
        tabIndex={canUseComputer ? 0 : -1}
        onClick={onUseComputer}
      >
        Use computer <kbd>E</kbd>
      </button>
    </div>
  );
}
