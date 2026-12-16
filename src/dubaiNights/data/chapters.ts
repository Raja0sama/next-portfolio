import type { ComputerAppId } from "../types";

export interface Chapter {
  period: string;
  org: string;
  title: string;
  description: string;
  stat: string;
  statLabel: string;
  link?: string;
  code?: string;
  highlight?: boolean;
  computerApp?: Extract<ComputerAppId, "rnf" | "vibex">;
}

export const chapters: Chapter[] = [
  {
    period: "2017 – 2020",
    org: "DFM · Karachi and Dubai",
    title: "The first build",
    description:
      "Started as the go-to engineer for a group running superstores and businesses across Karachi and Dubai. Built their mobile apps, storefronts and desktop tools, and wired them into the systems they already had.",
    stat: "10+",
    statLabel: "in-house apps shipped across Android, iOS, web and desktop",
  },
  {
    period: "2020 – 2022",
    org: "Atompoint · Senior full stack",
    title: "Shipping at startup speed",
    description:
      "At a product consultancy, took ideas from napkin to launch. Architected an Uber-style water delivery app on GCP, Node.js and React Native, and built a webinar platform from scratch.",
    stat: "15+",
    statLabel: "apps and websites taken from idea to production",
  },
  {
    period: "Open source",
    org: "github.com/Raja0sama",
    title: "Code the world uses",
    description:
      "Released libraries other developers rely on: rn-foreground-service keeps React Native apps alive on Android, WooShop turns any WooCommerce store into a mobile app.",
    stat: "760+",
    statLabel: "GitHub stars across my most popular repositories",
    link: "https://github.com/Raja0sama",
  },
  {
    period: "Since 2020",
    org: "@supersami/rn-foreground-service · MIT",
    title: "Keeping apps alive",
    description:
      "Android kills background work. My library gives React Native apps a proper foreground service: a persistent notification with progress bars and action buttons, plus a built-in task runner (add_task, update_task, remove_task) for headless jobs like syncing, tracking and uploads. First published in 2020, now at v2.2.",
    stat: "164 ★",
    statLabel: "and 83 forks on GitHub, used by teams shipping Android apps",
    link: "https://github.com/Raja0sama/rn-foreground-service",
    code: "ForegroundService.add_task(() => sync(), {\n  delay: 5000, onLoop: true, taskId: 'sync'\n});\nForegroundService.start({\n  id: 1, title: 'Syncing', message: 'Uploading…',\n  progress: { max: 100, curr: 40 }, button: true\n});",
    computerApp: "rnf",
  },
  {
    period: "2022 – 2023",
    org: "Albatha Next · Senior full stack",
    title: "Enterprise grade",
    description:
      "Set the engineering standard for medical and automotive products: a future-proof Next.js foundation with tests and quality gates, plus Spring Boot microservices on an event-driven architecture.",
    stat: "2",
    statLabel:
      "business lines modernised with Next.js, Tailwind and microservices",
  },
  {
    period: "2023 – 2024",
    org: "RAKBANK · Senior software engineer",
    title: "Bringing AI into a bank",
    description:
      "Led the bank's first wave of AI: semantic search over embeddings, and GPT-4 for intent classification and categorisation, all inside the security and reliability bar a bank demands.",
    stat: "GPT-4",
    statLabel: "in production at a regulated bank",
    highlight: true,
  },
  {
    period: "2024 – 2025",
    org: "Huddex Technologies · Lynqet",
    title: "Leading the team",
    description:
      "Stepped up from building to leading: lead software engineer at Huddex, then technical lead at Lynqet, owning architecture and guiding engineers to ship.",
    stat: "Lead",
    statLabel: "engineer, then technical lead",
  },
  {
    period: "2025 – now",
    org: "fuelpass · Technical lead",
    title: "Leading at fuelpass",
    description:
      "Technical lead at fuelpass in Dubai, owning the platform's architecture and leading the engineering team.",
    stat: "Now",
    statLabel: "technical lead in Dubai",
  },
  {
    period: "2026",
    org: "vibex.me",
    title: "Vibex",
    description:
      "My flagship open-source tool: point it at a codebase and get architecture diagrams and checkable docs (ERD, C4, API and lifecycle) from Prisma, OpenAPI or GraphQL, as a single HTML file.",
    stat: "363 ★",
    statLabel: "on GitHub, my most-starred project",
    link: "https://vibex.me",
    highlight: true,
    computerApp: "vibex",
  },
];
