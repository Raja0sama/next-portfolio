export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "code"; text: string };

export interface ExternalLink {
  label: string;
  href: string;
}
