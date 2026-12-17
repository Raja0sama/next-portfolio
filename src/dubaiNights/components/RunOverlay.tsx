import { PointerEvent } from "react";
import type { RunState } from "../types";
import styles from "./RunOverlay.module.css";

interface RunOverlayProps {
  run: RunState;
  best: number;
  onSteer(steer: number): void;
  onRetry(): void;
  onExit(): void;
}

export default function RunOverlay({
  run,
  best,
  onSteer,
  onRetry,
  onExit,
}: RunOverlayProps) {
  // Touch: hold the left or right half of the screen to steer.
  const steerFrom = (event: PointerEvent) =>
    onSteer(event.clientX < window.innerWidth / 2 ? -1 : 1);
  const release = () => onSteer(0);

  return (
    <div
      className={styles.overlay}
      data-ui
      onPointerDown={steerFrom}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      <div className={styles.stats}>
        <span>
          SCORE <b>{run.score}</b>
        </span>
        <span>
          SPEED <b>{Math.round(run.speed * 3.6)}</b> km/h
        </span>
        <span>
          BEST <b>{Math.max(best, run.over ? run.score : 0)}</b>
        </span>
      </div>
      {run.over ? (
        <div className={styles.over} onPointerDown={(e) => e.stopPropagation()}>
          <h3>{run.score > 0 && run.score >= best ? "NEW BEST" : "SHIP DOWN"}</h3>
          <p>You flew {run.score * 10} m over the skyline.</p>
          <button
            type="button"
            className={styles.primary}
            autoFocus
            onClick={onRetry}
          >
            Fly again
          </button>
          <button type="button" onClick={onExit}>
            Back to the city
          </button>
        </div>
      ) : (
        <div className={styles.help}>
          <span className={styles.keys}>← → or A D to steer</span>
          <span className={styles.touch}>Hold left or right to steer</span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onExit}
          >
            Exit <kbd>Esc</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
