import { skills } from "../data/profile";
import Decrypt from "./Decrypt";
import Section from "./Section";
import card from "./Section.module.css";
import styles from "./StackSection.module.css";

export default function StackSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="STACK">
      <Decrypt className={card.tag}>Stack</Decrypt>
      <Decrypt as="h2">What I work with</Decrypt>
      <Decrypt as="p">
        Front end to back end, plus LLM work and trading systems.
      </Decrypt>
      <div className={styles.chips}>
        {skills.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>
    </Section>
  );
}
