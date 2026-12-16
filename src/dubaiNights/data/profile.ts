export const skills = [
  "JavaScript / TypeScript",
  "React / Next.js",
  "React Native",
  "Node.js",
  "Java / Spring Boot",
  "Python",
  "AWS",
  "LLMs and embeddings",
  "Electron",
  "Systematic trading",
];

export const CONTACT_EMAIL = "rajaosama.me@gmail.com";

export interface ContactLink {
  label: string;
  href: string;
  external: boolean;
}

export const contactLinks: ContactLink[] = [
  { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`, external: false },
  {
    label: "LinkedIn ↗",
    href: "https://www.linkedin.com/in/rajaosama/",
    external: true,
  },
  { label: "GitHub ↗", href: "https://github.com/Raja0sama", external: true },
  { label: "Blog ↗", href: "https://supersami.medium.com/", external: true },
  { label: "Vibex ↗", href: "https://vibex.me", external: true },
];

export interface Quest {
  kind: string;
  text: string;
}

export const quests: Quest[] = [
  { kind: "Award", text: "Android Developer, 1st place" },
  {
    kind: "Certified",
    text: "ACCP Pro · REST API (intermediate) · JavaScript · Problem solving",
  },
];
