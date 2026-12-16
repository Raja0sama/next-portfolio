import { skills } from "../data/profile";
import Decrypt from "./Decrypt";
import Section from "./Section";
import card from "./Section.module.css";
import styles from "./StackSection.module.css";

export default function StackSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="SYS://STACK">
      <Decrypt className={card.tag}>skill tree unlocked</Decrypt>
      <Decrypt as="h2">Now advertising: my stack</Decrypt>
      <Decrypt as="p">
        Every layer from pixels to pipelines, plus LLMs and trading engines.
      </Decrypt>
      <div className={styles.chips}>
        {skills.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>
    </Section>
  );
}
