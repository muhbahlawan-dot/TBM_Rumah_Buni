import { siteConfig, type ServiceItem } from "@/config/site";
import { isDatabaseConfigured, listTable, type ServiceRecord } from "./db";

const VALID_CATEGORIES = new Set(["baca", "anak", "komunitas"]);
const VALID_ICONS = new Set(["book", "spark", "community", "guide", "share"]);

export async function getPublicServices(): Promise<ServiceItem[]> {
  if (!isDatabaseConfigured()) {
    return [...siteConfig.services];
  }

  try {
    const records = await listTable<ServiceRecord>("Services");
    return [...records]
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
      .map<ServiceItem>((row) => ({
        id: row.id,
        category: (VALID_CATEGORIES.has(row.category)
          ? row.category
          : "baca") as ServiceItem["category"],
        categoryLabel: row.category_label || "Layanan",
        title: row.title,
        summary: row.summary,
        detail: row.detail,
        icon: (VALID_ICONS.has(row.icon)
          ? row.icon
          : "book") as ServiceItem["icon"],
        featured: row.featured === "true",
      }));
  } catch {
    return [...siteConfig.services];
  }
}
