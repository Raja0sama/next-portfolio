import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { formatPostDate, PostSummary, usePosts } from "../../posts";
import type { AppPageProps } from "../apps";
import { Article, OutLink } from "./Article";
import styles from "./BlogPage.module.css";

type Content =
  | { status: "loading" }
  | { status: "ready"; markdown: string }
  | { status: "error" };

const cache = new Map<string, string>();

function usePostContent(post: PostSummary | undefined): Content {
  const slug = post?.source === "site" ? post.slug : undefined;
  const [loaded, setLoaded] = useState<{ slug: string; content: Content }>();

  useEffect(() => {
    if (!slug || cache.has(slug)) return;
    let cancelled = false;
    const finish = (content: Content) => {
      if (!cancelled) setLoaded({ slug, content });
    };
    fetch(`/api/posts/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ content: string }>;
      })
      .then(({ content }) => {
        cache.set(slug, content);
        finish({ status: "ready", markdown: content });
      })
      .catch(() => finish({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!slug) return { status: "loading" };
  const cached = cache.get(slug);
  if (cached !== undefined) return { status: "ready", markdown: cached };
  return loaded?.slug === slug ? loaded.content : { status: "loading" };
}

function PostBody({ post }: { post: PostSummary }) {
  const content = usePostContent(post);

  if (post.source === "medium") {
    return (
      <>
        <p>{post.description}</p>
        <p>
          <OutLink label="Continue reading on Medium ↗" href={post.url} />
        </p>
      </>
    );
  }
  if (content.status === "loading") {
    return <p className={styles.status}>Loading the article…</p>;
  }
  if (content.status === "error") {
    return (
      <p className={styles.status}>
        The article could not be loaded here.{" "}
        <OutLink label="Open it on the blog ↗" href={post.url} />
      </p>
    );
  }
  return (
    <div className={styles.markdown}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          img: ({ src, alt }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={alt ?? ""} loading="lazy" />
          ),
        }}
      >
        {content.markdown}
      </ReactMarkdown>
    </div>
  );
}

export default function BlogPage({ post, onPostChange }: AppPageProps) {
  const posts = usePosts();
  const index = posts[post] ? post : 0;
  const current = posts[index];

  if (!current) {
    return (
      <Article title="Blog" meta="Raja Osama">
        <p>
          The articles could not be loaded right now.{" "}
          <OutLink
            label="Read them on Medium ↗"
            href="https://supersami.medium.com/"
          />
        </p>
      </Article>
    );
  }

  return (
    <>
      <nav className={styles.sidebar} aria-label="Blog posts">
        {posts.map(({ slug, title, category, date }, i) => (
          <button
            key={slug}
            type="button"
            className={i === index ? styles.active : undefined}
            aria-current={i === index ? "page" : undefined}
            onClick={() => onPostChange(i)}
          >
            {title}
            <small>{`${category} · ${formatPostDate(date)}`}</small>
          </button>
        ))}
      </nav>
      <Article
        key={current.slug}
        badge={current.source === "medium" ? "On Medium" : undefined}
        title={current.title}
        meta={`Raja Osama · ${current.category} · ${formatPostDate(
          current.date,
        )}`}
      >
        {current.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.cover} src={current.cover} alt="" />
        )}
        <PostBody post={current} />
      </Article>
    </>
  );
}
