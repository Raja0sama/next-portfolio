import type { NextApiRequest, NextApiResponse } from "next";
import { fetchPostContent } from "../../../dubaiNights/server/posts";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ content: string } | { error: string }>,
) {
  const slug = String(req.query.slug);
  try {
    const content = await fetchPostContent(slug);
    if (content === null) return res.status(404).json({ error: "Not found" });
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=86400",
    );
    res.status(200).json({ content });
  } catch {
    res.status(502).json({ error: "Could not load the post" });
  }
}
