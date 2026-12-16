import type { ReactNode } from "react";
import type { ContentBlock, ExternalLink } from "../data/blocks";
import styles from "./Article.module.css";

interface ArticleProps {
  title: string;
  meta: string;
  badge?: string;
  children: ReactNode;
}

export function Article({ title, meta, badge, children }: ArticleProps) {
  return (
    <article className={styles.article}>
      {badge && <span className={styles.badge}>{badge}</span>}
      <h1>{title}</h1>
      <div className={styles.meta}>{meta}</div>
      {children}
    </article>
  );
}

export function Blocks({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === "heading") return <h2 key={index}>{block.text}</h2>;
        if (block.type === "code") return <pre key={index}>{block.text}</pre>;
        return <p key={index}>{block.text}</p>;
      })}
    </>
  );
}

export function OutLink({ label, href }: ExternalLink) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}
