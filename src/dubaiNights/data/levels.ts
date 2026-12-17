import { chapters } from "./chapters";

export interface Level {
  achievement: string;
  objective: string;
  isChapter: boolean;
}

const area = (achievement: string, objective: string): Level => ({
  achievement,
  objective,
  isChapter: false,
});

// One entry per page section, in scroll order.
export const levels: Level[] = [
  area("Introduction", "Introduction"),
  area("About", "About me"),
  area("Stack", "What I work with"),
  ...chapters.map((chapter, i) => ({
    achievement: chapter.title,
    objective: `Chapter ${i + 1}: ${chapter.title}`,
    isChapter: true,
  })),
  area("My desk", "My desk and writing"),
  area("Contact", "Get in touch"),
];

export const FIRST_CHAPTER_LEVEL = 3;
export const DESK_LEVEL = FIRST_CHAPTER_LEVEL + chapters.length;
export const CONTACT_LEVEL = DESK_LEVEL + 1;
