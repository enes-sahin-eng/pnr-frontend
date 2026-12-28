import Link from "next/link";
import { postText, type Post } from "../lib/blog";
import type { Lang } from "../lib/types";

export default function BlogCards({ lang, posts, eager = false }: { lang: Lang; posts: Post[]; eager?: boolean }) {
  return (
    <ul className="yazi-liste">
      {posts.map((post, i) => {
        const t = postText(post, lang);
        return (
          <li key={post.slug}>
            <Link href={`/${lang}/blog/${post.slug}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/home/blog/${post.cover}.jpg`} width={1200} height={630} alt="" loading={eager && i < 3 ? "eager" : "lazy"} decoding="async" />
              <h3 className="ara-baslik">{t.title}</h3>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
