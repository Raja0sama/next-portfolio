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
  const { activeLevel, objective, unlock, unlockedCount, missionComplete } =
    progress;
  const levelNumber = String(Math.max(activeLevel, 0) + 1).padStart(2, "0");

  return (
    <div className={cx(styles.hud, concealed && styles.concealed)}>
      <div className={styles.top}>
        <span>
          <b>RAJA OSAMA</b> · DUBAI NIGHTS
        </span>
        <span>LEVEL {levelNumber}</span>
        <button className={styles.sound} type="button" onClick={onToggleSound}>
          {SOUND_LABELS[sound]}
        </button>
      </div>

      <div className={styles.dots}>
        {levels.map((_, level) => (
          <span
            key={level}
            className={cx(styles.dot, level === activeLevel && styles.dotOn)}
          />
        ))}
      </div>

      <div className={cx(styles.toast, toast.visible && styles.toastOn)}>
        <b>Achievement unlocked</b>
        <span>{toast.text}</span>
      </div>

      <div className={styles.progress}>
        PROGRESS <span className={styles.progressCount}>{unlockedCount}</span>/
        {levels.length}
      </div>

      <div className={cx(styles.unlock, unlock?.visible && styles.unlockOn)}>
        <div className={styles.rule} />
        <h3>{unlock && levels[unlock.level].achievement}</h3>
        <small>
          {unlock &&
            `${
              levels[unlock.level].isChapter
                ? `CHAPTER ${unlock.level - FIRST_CHAPTER_LEVEL + 1} UNLOCKED`
                : "AREA DISCOVERED"
            } · ${unlock.count} / ${levels.length}`}
        </small>
        <div className={styles.rule} />
      </div>

      <div
        className={cx(
          styles.objective,
          objective?.visible && styles.objectiveOn
        )}
      >
        <b>OBJECTIVE UPDATED</b>
        <span>{objective && levels[objective.level].objective}</span>
      </div>

      <div className={cx(styles.mission, missionComplete && styles.missionOn)}>
        <h3>MISSION COMPLETE</h3>
        <span>RESPECT +100 · ALL AREAS DISCOVERED</span>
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
