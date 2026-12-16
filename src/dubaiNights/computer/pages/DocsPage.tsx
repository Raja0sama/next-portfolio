import { docs } from "../data/docs";
import { Article, Blocks, OutLink } from "./Article";

export default function DocsPage() {
  return (
    <Article title={docs.title} meta={docs.meta}>
      <Blocks blocks={docs.body} />
      <p>
        <OutLink {...docs.link} />
      </p>
    </Article>
  );
}
