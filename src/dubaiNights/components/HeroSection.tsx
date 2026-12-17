import Decrypt from "./Decrypt";
import Section from "./Section";
import styles from "./Section.module.css";

export default function HeroSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="PROFILE">
      <Decrypt className={styles.tag}>
        Technical lead · AI engineer · 9 years
      </Decrypt>
      <Decrypt as="h1">RAJA OSAMA</Decrypt>
      <Decrypt className={styles.sub}>
        I design systems, lead engineering teams and build with LLMs.
      </Decrypt>
      <Decrypt as="p">
        Technical lead at fuelpass in Dubai. Before that I built internal LLM
        pilots at RAKBANK. I also make Vibex and other open-source tools, with
        750+ stars on GitHub.
      </Decrypt>
      <p className={styles.note}>Scroll to explore ↓ · 14 sections</p>
      <p className={styles.note}>
        Hold W to fly · ← → to change lanes · 5 tokens are hidden in the city
      </p>
    </Section>
  );
}
