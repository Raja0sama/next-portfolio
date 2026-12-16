import Decrypt from "./Decrypt";
import Section from "./Section";
import styles from "./Section.module.css";

export default function OriginSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="LOG://ORIGIN" align="right">
      <Decrypt className={styles.tag}>
        Dubai · 2089 · population: thriving
      </Decrypt>
      <Decrypt as="h2">Welcome to the future I&apos;m building.</Decrypt>
      <Decrypt as="p">
        Flying cabs, holo-billboards and way too many towers. Half of it runs
        on code, and some of that code is mine. Born in Karachi, I wrote my
        first production apps there, then moved to Dubai to build banking AI,
        fintech platforms and tools other developers actually star.
      </Decrypt>
      <Decrypt as="p">
        Off the clock: chasing countries, staring at the stars and writing blog
        posts on Medium.
      </Decrypt>
    </Section>
  );
}
