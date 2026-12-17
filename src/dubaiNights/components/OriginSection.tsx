import Decrypt from "./Decrypt";
import Section from "./Section";
import styles from "./Section.module.css";

export default function OriginSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="ABOUT" align="right">
      <Decrypt className={styles.tag}>About</Decrypt>
      <Decrypt as="h2">From Karachi to Dubai</Decrypt>
      <Decrypt as="p">
        I grew up in Karachi and shipped my first production apps there. I now
        live in Dubai, where I have worked on banking, fintech and aviation fuel
        platforms, and build open-source tools on the side.
      </Decrypt>
      <Decrypt as="p">
        Outside work I travel, watch the night sky and write about engineering
        on Medium.
      </Decrypt>
    </Section>
  );
}
