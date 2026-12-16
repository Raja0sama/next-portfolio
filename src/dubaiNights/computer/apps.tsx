import type { ComponentType } from "react";
import type { PostSummary } from "../posts";
import type { ComputerAppId } from "../types";
import { docs } from "./data/docs";
import BlogPage from "./pages/BlogPage";
import DocsPage from "./pages/DocsPage";
import TerminalPage from "./pages/TerminalPage";

export interface AppState {
  post: number;
  posts: PostSummary[];
}

export interface AppPageProps {
  post: number;
  onPostChange(post: number): void;
  onClose(): void;
}

interface AppBase {
  id: ComputerAppId;
  label: string;
  icon: string;
  // Text for the address bar.
  url(state: AppState): string;
  // Where the address bar links to, when the page has a public home.
  href?(state: AppState): string | undefined;
}

// An app is either an in-app React page or a real page loaded in the WebView frame.
export type ComputerApp = AppBase &
  (
    | { Page: ComponentType<AppPageProps> }
    | { src(state: AppState): string; trusted?: boolean }
  );

const withoutScheme = (url: string) => url.replace("https://", "");

export const apps: ComputerApp[] = [
  {
    id: "blog",
    label: "Blog",
    icon: "✎",
    url: ({ post, posts }) =>
      withoutScheme((posts[post] ?? posts[0])?.url ?? "rajaosama.me/blogs"),
    href: ({ post, posts }) => (posts[post] ?? posts[0])?.url,
    Page: BlogPage,
  },
  {
    id: "rnf",
    label: "Docs",
    icon: "◉",
    url: () => withoutScheme(docs.link.href),
    href: () => docs.link.href,
    Page: DocsPage,
  },
  {
    id: "term",
    label: "Term",
    icon: "›_",
    url: () => "raja@dubai: ~",
    Page: TerminalPage,
  },
  {
    id: "vibex",
    label: "Vibex",
    icon: "◇",
    url: () => "vibex.me/demo/dashboard",
    href: () => "https://vibex.me",
    // Real vibeX output, generated from its example specs into public/vibex.
    src: () => "/vibex/dashboard.html",
    trusted: true,
  },
];

export const getApp = (id: ComputerAppId): ComputerApp =>
  apps.find((app) => app.id === id) ?? apps[0];
