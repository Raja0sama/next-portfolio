import { contactLinks } from "../data/profile";
import ContactTerminal from "./ContactTerminal";
import Decrypt from "./Decrypt";
import LinkRow from "./LinkRow";
import Section from "./Section";
import card from "./Section.module.css";

export default function ContactSection({ level }: { level: number }) {
  return (
    <Section level={level} cardId="ORBIT://OPEN" align="right" variant="final">
      <Decrypt className={card.tag}>final block · first light</Decrypt>
      <Decrypt as="h2">Next stop: your project</Decrypt>
      <Decrypt as="p">
        You drove through the city, stopped by my place and watched the whole
        skyline come online. Building something ambitious in AI, fintech or
        developer tools? Start a co-op mission.
      </Decrypt>
      <ContactTerminal />
      <LinkRow links={contactLinks} />
    </Section>
  );
}
