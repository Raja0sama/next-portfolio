import { createContext, useContext } from "react";

export interface PostSummary {
  slug: string;
  title: string;
  category: string;
  // ISO date
  date: string;
  description: string;
  cover: string | null;
  // "site" posts have their full text behind /api/posts/[slug]; "medium" posts link out.
  source: "site" | "medium";
  url: string;
}

export const PostsContext = createContext<PostSummary[]>([]);

export const usePosts = () => useContext(PostsContext);

export const formatPostDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
