import type { ContentBlock, ExternalLink } from "./blocks";

export interface Docs {
  title: string;
  meta: string;
  body: ContentBlock[];
  link: ExternalLink;
}

export const docs: Docs = {
  title: "rn-foreground-service",
  meta: "@supersami/rn-foreground-service · v2.2.5 · MIT · ★ 164 · 83 forks",
  body: [
    {
      type: "paragraph",
      text: "A foreground service for React Native. Android stops apps that work in the background; a foreground service keeps them running by showing a persistent notification, the same way music players and navigation apps do.",
    },
    { type: "heading", text: "What you get" },
    {
      type: "paragraph",
      text: "Notifications with a title, message, icons, colour, progress bar and up to two action buttons. Live updates to that notification while work runs. A built-in task runner: add_task, update_task, remove_task, is_task_running and get_all_tasks, with looping, delays and success or error callbacks.",
    },
    { type: "heading", text: "Install" },
    { type: "code", text: "npm install @supersami/rn-foreground-service" },
    { type: "heading", text: "Use" },
    {
      type: "code",
      text: [
        "import ForegroundService from '@supersami/rn-foreground-service';",
        "",
        "ForegroundService.register({ config: { alert: true, onServiceErrorCallBack() {} } });",
        "",
        "ForegroundService.add_task(() => syncLocation(), {",
        "  delay: 5000,",
        "  onLoop: true,",
        "  taskId: 'location',",
        "  onError: e => console.warn(e),",
        "});",
        "",
        "ForegroundService.start({",
        "  id: 1,",
        "  title: 'Tracking your ride',",
        "  message: '12 min to destination',",
        "  progress: { max: 100, curr: 40 },",
        "  button: true, buttonText: 'Stop',",
        "});",
      ].join("\n"),
    },
    { type: "heading", text: "Status" },
    {
      type: "paragraph",
      text: "First published in 2020 and still maintained, with the latest release in 2025. Contributors are welcome.",
    },
  ],
  link: {
    label: "Open on GitHub ↗",
    href: "https://github.com/Raja0sama/rn-foreground-service",
  },
};
