import Head from "next/head";
import DubaiNights from "../dubaiNights/DubaiNights";
import type { PostSummary } from "../dubaiNights/posts";
import { fetchGithubStars } from "../dubaiNights/server/github";
import { fetchPostSummaries } from "../dubaiNights/server/posts";

const Home = ({
  posts,
  stars,
}: {
  posts: PostSummary[];
  stars: number | null;
}) => (
  <>
    <Head>
      <link
        href="https://fonts.googleapis.com/css2?family=Unbounded:wght@300;500;700&family=Manrope:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&family=Chakra+Petch:wght@700&display=swap"
        rel="stylesheet"
      />
    </Head>
    <DubaiNights posts={posts} stars={stars} />
  </>
);
export default Home;

export async function getStaticProps() {
  const [posts, stars] = await Promise.all([
    fetchPostSummaries(),
    fetchGithubStars(),
  ]);
  return {
    props: {
      posts,
      stars,
      metaTitle: "Raja Osama · Dubai Nights",
      metaDescription:
        "Raja Osama is an AI engineer and technical lead in Dubai. He architects systems, leads teams and ships AI to production.",
    },
    revalidate: 3600,
  };
}
