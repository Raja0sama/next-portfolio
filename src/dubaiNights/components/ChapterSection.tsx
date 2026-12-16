import type { Chapter } from "../data/chapters";
import styles from "./ChapterSection.module.css";
import ComputerButton from "./ComputerButton";
import LinkRow from "./LinkRow";
import Section from "./Section";

interface ChapterSectionProps {
  chapter: Chapter;
  index: number;
  level: number;
}

export default function ChapterSection({
  chapter,
  index,
  level,
}: ChapterSectionProps) {
  const number = String(index + 1).padStart(2, "0");

  return (
    <Section
      level={level}
      cardId={`CHAPTER://${number}`}
      align={index % 2 ? "right" : "left"}
      variant="chapter"
    >
      <div className={styles.period}>
        <b>{number}</b>
        {chapter.period}
      </div>
      <h2>{chapter.title}</h2>
      <div className={styles.org}>{chapter.org}</div>
      <p>{chapter.description}</p>
      {chapter.code && <pre className={styles.code}>{chapter.code}</pre>}
      <div className={styles.stat}>
        <b>{chapter.stat}</b>
        <span>{chapter.statLabel}</span>
      </div>
      {chapter.computerApp && (
        <ComputerButton app={chapter.computerApp}>
          {chapter.computerApp === "vibex"
            ? "Open Vibex on my computer"
            : "Read the docs on my computer"}{" "}
          ↗
        </ComputerButton>
      )}
      {chapter.highlight && (
        <span className={styles.highlight}>Career highlight</span>
      )}
      {chapter.link && (
        <LinkRow
          links={[{ label: "Explore ↗", href: chapter.link, external: true }]}
        />
      )}
    </Section>
  );
}
