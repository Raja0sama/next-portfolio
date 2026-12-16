import { createContext, ReactNode, useCallback, useState } from "react";
import { usePage } from "../context";
import { cx } from "../cx";
import { useInView } from "../hooks/useInView";
import styles from "./Section.module.css";

// True while the enclosing section's text should run its scramble-in effect.
export const DecryptContext = createContext(false);

const REVEAL_THRESHOLD = 0.25;

interface SectionProps {
  level: number;
  cardId: string;
  align?: "left" | "right";
  variant?: "chapter" | "final";
  children: ReactNode;
}

export default function Section({
  level,
  cardId,
  align = "left",
  variant,
  children,
}: SectionProps) {
  const { activeLevel, reducedMotion, registerSection } = usePage();
  const [element, setElement] = useState<HTMLElement | null>(null);
  const reveals = variant === "chapter";
  const inView = useInView(reveals ? element : null, REVEAL_THRESHOLD);

  const ref = useCallback(
    (node: HTMLElement | null) => {
      setElement(node);
      registerSection(level)(node);
    },
    [level, registerSection]
  );

  const className = cx(
    styles.section,
    align === "right" && styles.right,
    variant && styles[variant],
    inView && styles.inView
  );

  return (
    <section ref={ref} className={className}>
      <div className={styles.card} data-id={cardId} data-ui>
        <DecryptContext.Provider
          value={activeLevel === level && !reducedMotion}
        >
          {children}
        </DecryptContext.Provider>
      </div>
    </section>
  );
}
