import { usePage } from "../context";
import { contactLinks } from "../data/profile";
import ContactTerminal from "./ContactTerminal";
import Decrypt from "./Decrypt";
import LinkRow from "./LinkRow";
import Section from "./Section";
import card from "./Section.module.css";

export default function ContactSection({ level }: { level: number }) {
  const { startRun } = usePage();
  return (
    <Section level={level} cardId="CONTACT" align="right" variant="final">
      <Decrypt className={card.tag}>Contact</Decrypt>
      <Decrypt as="h2">Let&apos;s talk</Decrypt>
      <Decrypt as="p">
        That is the tour. If you are hiring, need something built, or want to
        talk about AI, developer tools or open source, I would like to hear from
        you.
      </Decrypt>
      <ContactTerminal />
      <LinkRow links={contactLinks} />
      <button type="button" className={card.run} onClick={startRun}>
        One more thing: fly the skyline run ▸
      </button>
    </Section>
  );
}
