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
  area("The Architect", "Explore Dubai 2089"),
  area("Dubai, 2089", "Fly into the city"),
  area("Skills", "Read my stack"),
  ...chapters.map((chapter, i) => ({
    achievement: chapter.title,
    objective: `Chapter ${i + 1}: ${chapter.title}`,
    isChapter: true,
  })),
  area("Home Office", "Step inside my place"),
  area("First Light", "Start a co-op mission"),
];

export const FIRST_CHAPTER_LEVEL = 3;
export const DESK_LEVEL = FIRST_CHAPTER_LEVEL + chapters.length;
export const CONTACT_LEVEL = DESK_LEVEL + 1;
