import Decrypt from "./Decrypt";
import Section from "./Section";
import styles from "./Section.module.css";

export default function HeroSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="ID://R-0SAMA">
      <Decrypt className={styles.tag}>
        AI engineer · tech lead · 9+ years
      </Decrypt>
      <Decrypt as="h1">RAJA OSAMA</Decrypt>
      <Decrypt className={styles.sub}>
        I architect systems, lead teams and ship AI to production.
      </Decrypt>
      <Decrypt as="p">
        Technical lead at fuelpass. Previously brought LLMs into RAKBANK.
        Creator of Vibex and open-source tools with 760+ GitHub stars.
      </Decrypt>
      <p className={styles.note}>
        Scroll to start building ↓ · 14 blocks to compile
      </p>
      <p className={styles.note}>
        Hold W to drive · ← → to change lanes · 5 tokens are hidden in the city
      </p>
    </Section>
  );
}
