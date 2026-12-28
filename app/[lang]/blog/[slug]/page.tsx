import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogBody from "@/app/components/BlogBody";
import BlogCards from "@/app/components/BlogCards";
import Breadcrumb from "@/app/components/Breadcrumb";
import JsonLd from "@/app/components/JsonLd";
import { findPost, POSTS, postText } from "@/app/lib/blog";
import { addressOf, shareCard, SITE_NAME, SITE_URL, STORE_ID } from "@/app/lib/seo";
import type { Lang } from "@/app/lib/types";

interface PageProps {
  params: Promise<{ lang: Lang; slug: string }>;
}

export const generateStaticParams = () => POSTS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  const post = findPost(slug);
  if (!post) return { title: "Sayfa bulunamadı" };
  const t = postText(post, lang);
  const card = shareCard(lang, `/blog/${slug}`, t.title, t.description, [
    { url: `${SITE_URL}/home/blog/${post.cover}.jpg`, width: 1200, height: 630, alt: t.coverAlt },
  ]);
  return {
    title: t.title,
    description: t.description,
    alternates: addressOf(lang, `/blog/${slug}`),
    ...card,
    openGraph: { ...card.openGraph, type: "article", publishedTime: post.published, modifiedTime: post.updated },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { lang, slug } = await params;
  const post = findPost(slug);
  if (!post) notFound();
  const t = postText(post, lang);
  const tr = lang !== "en";
  const group = POSTS.filter((p) => p.group === post.group);
  const at = group.indexOf(post);
  const others = [1, 2, 3].map((n) => group[(at + n) % group.length]);
  const url = `${SITE_URL}/${lang}/blog/${slug}`;
  return (
    <main className="sayfa">
      <Breadcrumb lang={lang} items={[[`/${lang}`, tr ? "Ana Sayfa" : "Home"], [`/${lang}/blog`, "Blog"]]} here={t.title} />
      <article className="yazi">
        <h1 className="sayfa-baslik">{t.title}</h1>
        <p className="yazi-kunye">
          <Link href={`/${lang}/hakkimizda`} className="alt-cizgi">{SITE_NAME}</Link>
          {" · "}
          <time dateTime={post.updated}>
            {new Date(post.updated).toLocaleDateString(tr ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
          </time>
        </p>
        <p className="yazi-giris">{t.lead}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/home/blog/${post.cover}.jpg`} width={1200} height={630} alt={t.coverAlt} fetchPriority="high" className="yazi-kapak" />
        <BlogBody lang={lang} blocks={t.blocks} />
        <p className="!mt-12">
          <Link href={`/${lang}/customizer`} className="dugme dugme-nar">{tr ? "Kendi çantanı tasarla" : "Design your own bag"}</Link>
        </p>
      </article>
      <section className="mt-20 md:mt-28" aria-labelledby="oteki-yazilar">
        <h2 id="oteki-yazilar" className="ara-baslik mb-8 !text-4xl text-nar">{tr ? "Öteki yazılar" : "More posts"}</h2>
        <BlogCards lang={lang} posts={others} />
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: t.title,
          description: t.description,
          image: `${SITE_URL}/home/blog/${post.cover}.jpg`,
          datePublished: post.published,
          dateModified: post.updated,
          inLanguage: lang,
          author: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/${lang}/hakkimizda` },
          publisher: { "@id": STORE_ID },
          mainEntityOfPage: url,
        }}
      />
    </main>
  );
}
