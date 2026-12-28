import type { Metadata } from "next";
import BlogCards from "@/app/components/BlogCards";
import Breadcrumb from "@/app/components/Breadcrumb";
import JsonLd from "@/app/components/JsonLd";
import { POSTS, postText } from "@/app/lib/blog";
import { pageMeta, SITE_URL } from "@/app/lib/seo";
import type { Lang } from "@/app/lib/types";

interface PageProps {
  params: Promise<{ lang: Lang }>;
}

const GROUPS = [
  { id: "yapim", tr: "Örerken en çok sorulanlar", en: "Most asked while crocheting" },
  { id: "tasarim", tr: "Çanta tasarım fikirleri", en: "Bag design ideas" },
] as const;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "en"
    ? pageMeta(lang, "/blog", "Crochet Bag Guide: How-To Answers and Design Ideas",
        "Hook size, yarn, lining, base, purse frame, handles and washing: the crochet bag questions people ask most, plus bag design ideas you can open in the workshop.")
    : pageMeta(lang, "/blog", "Örgü Çanta Rehberi: Sorular ve Tasarım Fikirleri",
        "Kaç numara tığ, hangi ip, astar, taban, burs, kulp ve yıkama: örgü çanta örenlerin en çok sorduğu sorular ve çantanı tasarlarken işine yarayacak fikirler.");
}

export default async function BlogPage({ params }: PageProps) {
  const { lang } = await params;
  const tr = lang !== "en";
  return (
    <main className="sayfa">
      <Breadcrumb lang={lang} items={[[`/${lang}`, tr ? "Ana Sayfa" : "Home"]]} here="Blog" />
      <h1 className="sayfa-baslik mb-6">{tr ? "Örgü çanta rehberi" : "Crochet bag guide"}</h1>
      <p className="mb-12 max-w-[62ch] text-lg leading-relaxed">
        {tr
          ? "Çanta örerken en çok sorulan soruların cevapları ve çantanı kurarken işine yarayacak fikirler. Yazılardaki bütün çantalar atölyede kuruldu; beğendiğine dokununca aynısı açılır."
          : "Answers to the questions people ask most when they crochet a bag, and ideas for designing one. Every bag in the posts was built in the workshop; tap one to open the same design."}
      </p>
      {GROUPS.map((g, i) => (
        <section key={g.id} aria-labelledby={g.id} className={i ? "mt-20 md:mt-28" : undefined}>
          <h2 id={g.id} className="ara-baslik mb-8 !text-4xl text-nar">{tr ? g.tr : g.en}</h2>
          <BlogCards lang={lang} posts={POSTS.filter((p) => p.group === g.id)} eager={i === 0} />
        </section>
      ))}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: POSTS.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: postText(p, lang).title, url: `${SITE_URL}/${lang}/blog/${p.slug}` })),
        }}
      />
    </main>
  );
}
