import { cx } from "../cx";
import type { IntroState } from "../hooks/useIntro";
import styles from "./Intro.module.css";

interface IntroProps extends IntroState {
  dismissed: boolean;
  onDismiss(): void;
}

export default function Intro({
  stage,
  titleShown,
  promptShown,
  statusFaded,
  dismissed,
  onDismiss,
}: IntroProps) {
  const percent = stage ? stage.progress * 100 : 0;
  const status = stage
    ? `${stage.step} · ${stage.label} · ${Math.round(percent)}%`
    : "CONSTRUCTING WORLD · 0%";

  return (
    <div
      className={cx(
        styles.intro,
        stage !== null && styles.lit,
        dismissed && styles.gone
      )}
      role="button"
      tabIndex={dismissed ? -1 : 0}
      aria-label="Enter the site"
      aria-hidden={dismissed}
      onClick={onDismiss}
      data-ui
    >
      <div className={cx(styles.title, titleShown && styles.titleShown)}>
        <div className={styles.rule} />
        <h1>RAJA OSAMA</h1>
        <p>LEAD ENGINEER · DUBAI</p>
        <div className={styles.rule} />
      </div>
      <div className={cx(styles.prompt, promptShown && styles.promptShown)}>
        PRESS ANY KEY
      </div>
      <div
        className={cx(
          styles.status,
          stage !== null && !statusFaded && styles.statusShown
        )}
      >
        <span>{status}</span>
        <span className={styles.track}>
          <span className={styles.fill} style={{ width: `${percent}%` }} />
        </span>
      </div>
    </div>
  );
}
