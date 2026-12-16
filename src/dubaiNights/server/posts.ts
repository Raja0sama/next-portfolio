import { gql } from "@apollo/client";
import apolloClient from "../../utils/apollo-client";
import type { PostSummary } from "../posts";

const SITE_URL = "https://rajaosama.me";
const MEDIUM_FEED = "https://medium.com/feed/@supersami";
const EXCERPT_LENGTH = 420;

interface CmsPost {
  title: string;
  slug: string;
  category: string | null;
  description: string | null;
  content?: string;
  sys: { firstPublishedAt: string };
  cover: { url: string } | null;
}

async function fetchSitePosts(): Promise<PostSummary[]> {
  const { data } = await apolloClient.query<{
    blogsCollection: { items: CmsPost[] };
  }>({
    fetchPolicy: "no-cache",
    query: gql`
      query {
        blogsCollection(order: sys_firstPublishedAt_DESC) {
          items {
            title
            slug
            category
            description
            sys {
              firstPublishedAt
            }
            cover {
              url
            }
          }
        }
      }
    `,
  });
  return data.blogsCollection.items.map((post) => ({
    slug: post.slug,
    title: post.title.trim(),
    category: post.category ?? "Article",
    date: post.sys.firstPublishedAt,
    description: post.description ?? "",
    cover: post.cover?.url ?? null,
    source: "site",
    url: `${SITE_URL}/blogs/${post.slug}`,
  }));
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const decodeEntities = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? match;
    const point =
      code[1].toLowerCase() === "x"
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10);
    return Number.isFinite(point) ? String.fromCodePoint(point) : match;
  });

const cdata = (xml: string, tag: string) => {
  const match = xml.match(
    new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`),
  );
  return match ? match[1] : "";
};

const toText = (html: string) =>
  decodeEntities(
    html
      .replace(/<(figure|pre|script|style)[\s\S]*?<\/\1>/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

const excerpt = (text: string) => {
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
};

async function fetchMediumPosts(): Promise<PostSummary[]> {
  const response = await fetch(MEDIUM_FEED, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; feed reader)" },
  });
  if (!response.ok) throw new Error(`Medium feed returned ${response.status}`);
  const xml = await response.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.map((item) => {
    const html = cdata(item, "content:encoded") || cdata(item, "description");
    const link = cdata(item, "link").split("?")[0];
    const categories = item.match(/<category>[\s\S]*?<\/category>/g) ?? [];
    return {
      slug: link.slice(link.lastIndexOf("/") + 1),
      title: decodeEntities(cdata(item, "title")).trim(),
      category: categories.length ? cdata(categories[0], "category") : "Medium",
      date: new Date(cdata(item, "pubDate")).toISOString(),
      description: excerpt(toText(html)),
      cover: html.match(/<img[^>]+src="([^"]+)"/)?.[1] ?? null,
      source: "medium",
      url: link,
    };
  });
}

const titleKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 32);

// The site's own posts carry the full text, so they win over the same article on Medium.
export async function fetchPostSummaries(): Promise<PostSummary[]> {
  const [site, medium] = await Promise.all(
    [fetchSitePosts, fetchMediumPosts].map((load) =>
      load().catch((error) => {
        console.warn(`Could not load posts: ${error}`);
        return [] as PostSummary[];
      }),
    ),
  );
  const known = new Set(site.map((post) => titleKey(post.title)));
  return [
    ...site,
    ...medium.filter((post) => !known.has(titleKey(post.title))),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export async function fetchPostContent(slug: string): Promise<string | null> {
  const { data } = await apolloClient.query<{
    blogsCollection: { items: CmsPost[] };
  }>({
    fetchPolicy: "no-cache",
    variables: { slug },
    query: gql`
      query ($slug: String!) {
        blogsCollection(where: { slug: $slug }, limit: 1) {
          items {
            content
          }
        }
      }
    `,
  });
  return data.blogsCollection.items[0]?.content ?? null;
}
