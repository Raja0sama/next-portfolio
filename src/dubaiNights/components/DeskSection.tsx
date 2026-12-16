import { usePage } from "../context";
import { quests } from "../data/profile";
import { usePosts } from "../posts";
import ComputerButton from "./ComputerButton";
import Decrypt from "./Decrypt";
import styles from "./DeskSection.module.css";
import Section from "./Section";
import card from "./Section.module.css";

const QUEST_POSTS = 5;

export default function DeskSection({ level }: { level: number }) {
  const { openComputer } = usePage();
  const posts = usePosts().slice(0, QUEST_POSTS);

  return (
    <Section level={level} cardId="HOME://OFFICE" align="right">
      <Decrypt className={card.tag}>side quests · home office</Decrypt>
      <Decrypt as="h2">My desk</Decrypt>
      <Decrypt as="p">
        The screen&apos;s still on. Open a blog post and read it on my machine.
      </Decrypt>
      <ComputerButton app="blog" post={0}>
        Sit at my computer ↗
      </ComputerButton>
      <div className={styles.quests}>
        {posts.map(({ slug, title }, post) => (
          <button
            key={slug}
            type="button"
            onClick={() => openComputer("blog", post)}
          >
            <b>Blog</b>
            {title} ↗
          </button>
        ))}
        {quests.map(({ kind, text }) => (
          <div key={kind}>
            <b>{kind}</b>
            {text}
          </div>
        ))}
      </div>
      <p className={card.note}>
        Keep scrolling: out the window and into the night ↑
      </p>
    </Section>
  );
}
