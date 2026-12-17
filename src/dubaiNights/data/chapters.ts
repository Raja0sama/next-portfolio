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
    title: "Where I started",
    description:
      "My first engineering job, for a retail group with stores in Karachi and Dubai. I built their mobile apps, online storefronts and desktop tools, and connected them to the systems the business already ran on.",
    stat: "10+",
    statLabel: "in-house apps across Android, iOS, web and desktop",
  },
  {
    period: "2020 – 2022",
    org: "Atompoint · Senior full stack",
    title: "Client products, start to finish",
    description:
      "Senior full-stack engineer at a product consultancy. I took client products from first sketch to launch, including an on-demand water delivery app on GCP, Node.js and React Native, and a webinar platform built from scratch.",
    stat: "15+",
    statLabel: "apps and websites taken to production",
  },
  {
    period: "Open source",
    org: "github.com/Raja0sama",
    title: "Open source",
    description:
      "I publish the libraries I needed and could not find. rn-foreground-service keeps React Native apps running in the background on Android. WooShop turns a WooCommerce store into a mobile app.",
    stat: "750+",
    statLabel: "GitHub stars across my repositories",
    link: "https://github.com/Raja0sama",
  },
  {
    period: "Since 2020",
    org: "@supersami/rn-foreground-service · MIT",
    title: "rn-foreground-service",
    description:
      "Android stops background work when an app is off screen. This library gives React Native apps a foreground service: a persistent notification with progress and action buttons, and a task runner for jobs like syncing, tracking and uploads. Published in 2020, now at v2.2.",
    stat: "164 ★",
    statLabel: "and 83 forks on GitHub",
    link: "https://github.com/Raja0sama/rn-foreground-service",
    code: "ForegroundService.add_task(() => sync(), {\n  delay: 5000, onLoop: true, taskId: 'sync'\n});\nForegroundService.start({\n  id: 1, title: 'Syncing', message: 'Uploading…',\n  progress: { max: 100, curr: 40 }, button: true\n});",
    computerApp: "rnf",
  },
  {
    period: "2022 – 2023",
    org: "Albatha Next · Senior full stack",
    title: "Foundations for two product lines",
    description:
      "Senior full-stack engineer on medical and automotive products. I set up the Next.js codebase both teams built on, with tests and quality gates, and worked on Spring Boot microservices in an event-driven architecture.",
    stat: "2",
    statLabel: "product lines moved to Next.js, Tailwind and microservices",
  },
  {
    period: "2023 – 2024",
    org: "RAKBANK · Senior software engineer",
    title: "AI pilots inside a bank",
    description:
      "Senior software engineer. I built internal AI pilots for the bank: semantic search over embeddings, and GPT-4 for intent classification and categorisation, inside a bank's security requirements.",
    stat: "GPT-4",
    statLabel: "piloted internally at a regulated bank",
    highlight: true,
  },
  {
    period: "2024 – 2025",
    org: "Huddex Technologies · Lynqet",
    title: "From engineer to lead",
    description:
      "Lead software engineer at Huddex, then technical lead at Lynqet. This is where I moved from mostly writing code to owning the architecture and running a team.",
    stat: "Lead",
    statLabel: "engineer, then technical lead",
  },
  {
    period: "2025 – now",
    org: "fuelpass · Technical lead",
    title: "fuelpass",
    description:
      "Technical lead at fuelpass, a marketplace for aviation fuel. I own the platform's architecture and lead the engineering team.",
    stat: "Now",
    statLabel: "technical lead, Dubai",
  },
  {
    period: "2026",
    org: "vibex.me",
    title: "Vibex",
    description:
      "An open-source tool I built. Point it at a codebase and it produces architecture diagrams and checkable docs (ERD, C4, API maps, lifecycles) from Prisma, OpenAPI or GraphQL, as one HTML file.",
    stat: "363 ★",
    statLabel: "on GitHub, my most-starred project",
    link: "https://vibex.me",
    highlight: true,
    computerApp: "vibex",
  },
];
