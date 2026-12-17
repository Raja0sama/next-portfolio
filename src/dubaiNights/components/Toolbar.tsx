import { FormEvent, useState } from "react";
import { cx } from "../cx";
import type { TimeOfDay } from "../types";
import styles from "./Toolbar.module.css";

export const NAME_MAX_LENGTH = 16;

const TIME_LABELS: Record<TimeOfDay, string> = {
  auto: "Time: story",
  dusk: "Time: dusk",
  night: "Time: night",
  dawn: "Time: dawn",
};

interface ToolbarProps {
  concealed: boolean;
  photoMode: boolean;
  rain: boolean;
  timeOfDay: TimeOfDay;
  visitorName: string;
  tokensFound: number;
  tokenCount: number;
  hoverLabel: string | null;
  onToggleRain(): void;
  onCycleTime(): void;
  onNameChange(name: string): void;
  onPhotoMode(on: boolean): void;
  onCapture(): void;
  onStartRun(): void;
}

export default function Toolbar({
  concealed,
  photoMode,
  rain,
  timeOfDay,
  visitorName,
  tokensFound,
  tokenCount,
  hoverLabel,
  onToggleRain,
  onCycleTime,
  onNameChange,
  onPhotoMode,
  onCapture,
  onStartRun,
}: ToolbarProps) {
  const [naming, setNaming] = useState(false);
  const [draft, setDraft] = useState(visitorName);

  const submitName = (event: FormEvent) => {
    event.preventDefault();
    onNameChange(draft);
    setNaming(false);
  };

  if (photoMode) {
    return (
      <div className={styles.bar} data-ui>
        <span className={styles.hint}>
          Drag to look around · scroll to move
        </span>
        <button type="button" className={styles.primary} onClick={onCapture}>
          Save postcard
        </button>
        <button type="button" onClick={() => onPhotoMode(false)}>
          Exit <kbd>Esc</kbd>
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        className={cx(
          styles.hover,
          hoverLabel !== null && !concealed && styles.hoverOn,
        )}
        aria-hidden="true"
      >
        {hoverLabel}
      </div>
      <div className={cx(styles.bar, concealed && styles.concealed)} data-ui>
        <span className={styles.hint}>
          TOKENS <b>{tokensFound}</b>/{tokenCount}
        </span>
        {naming ? (
          <form className={styles.name} onSubmit={submitName}>
            <input
              autoFocus
              value={draft}
              maxLength={NAME_MAX_LENGTH}
              placeholder="Your name"
              aria-label="Your name, for a sign on the avenue"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => event.key === "Escape" && setNaming(false)}
            />
            <button type="submit" className={styles.primary}>
              Light it
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setNaming(true)}>
            {visitorName ? "Change your sign" : "Put your name up"}
          </button>
        )}
        <button type="button" aria-pressed={rain} onClick={onToggleRain}>
          Rain
        </button>
        <button type="button" onClick={onCycleTime}>
          {TIME_LABELS[timeOfDay]}
        </button>
        <button type="button" onClick={() => onPhotoMode(true)}>
          Photo
        </button>
        <button type="button" onClick={onStartRun}>
          Skyline run
        </button>
      </div>
    </>
  );
}
