import { siteConfig, type NewsPost } from "@/config/site";
import {
  isDatabaseConfigured,
  listTable,
  type NewsRecord,
} from "./db";

export interface PublicNewsResult {
  posts: NewsPost[];
  source: "spreadsheet" | "sample";
}

function formatDateIndonesian(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString || "Terbaru";
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export async function getPublishedNewsPosts(): Promise<PublicNewsResult> {
  if (!isDatabaseConfigured()) {
    return {
      posts: [...siteConfig.dummyNewsPosts],
      source: "sample",
    };
  }

  try {
    const records = await listTable<NewsRecord>("News");
    const published = records
      .filter((row) => row.status === "published")
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
      .map<NewsPost>((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        publishedAt: formatDateIndonesian(row.created_at),
        category: "Berita Rumah Buni",
        excerpt: row.excerpt,
        content: row.content,
        thumbnailPath: row.thumbnail_path || "/images/berita-donasi-buku.svg",
        thumbnailAlt: `Foto ilustrasi artikel ${row.title}`,
        isSample: false,
      }));

    return {
      posts: published,
      source: "spreadsheet",
    };
  } catch {
    return {
      posts: [...siteConfig.dummyNewsPosts],
      source: "sample",
    };
  }
}
