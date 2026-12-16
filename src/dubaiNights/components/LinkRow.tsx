import type { ContactLink } from "../data/profile";
import styles from "./LinkRow.module.css";

export default function LinkRow({ links }: { links: ContactLink[] }) {
  return (
    <div className={styles.links}>
      {links.map(({ label, href, external }) => (
        <a
          key={href}
          href={href}
          {...(external && { target: "_blank", rel: "noopener" })}
        >
          {label}
        </a>
      ))}
    </div>
  );
}
