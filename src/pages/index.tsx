import Head from "next/head";
import DubaiNights from "../dubaiNights/DubaiNights";
import type { PostSummary } from "../dubaiNights/posts";
import { fetchPostSummaries } from "../dubaiNights/server/posts";

const Home = ({ posts }: { posts: PostSummary[] }) => (
  <>
    <Head>
      <link
        href="https://fonts.googleapis.com/css2?family=Unbounded:wght@300;500;700&family=Manrope:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&family=Chakra+Petch:wght@700&display=swap"
        rel="stylesheet"
      />
    </Head>
    <DubaiNights posts={posts} />
  </>
);
export default Home;

export async function getStaticProps() {
  return {
    props: {
      posts: await fetchPostSummaries(),
      metaTitle: "Raja Osama · Dubai Nights",
      metaDescription:
        "Raja Osama is an AI engineer and technical lead in Dubai. He architects systems, leads teams and ships AI to production.",
    },
    revalidate: 3600,
  };
}
