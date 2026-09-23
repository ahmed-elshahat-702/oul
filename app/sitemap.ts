import type { MetadataRoute } from "next";
import { db } from "@/prisma/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.AUTH_URL || "https://oul.app";

  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/register`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  try {
    // Dynamic user profile routes
    const users = await db.orm.public.User.where((u) => u.username.isNotNull())
      .limit(1000)
      .all();

    const profileRoutes: MetadataRoute.Sitemap = users.map((u) => ({
      url: `${baseUrl}/${u.username}`,
      lastModified: u.createdAt ? new Date(u.createdAt.toString()) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...profileRoutes];
  } catch (error) {
    console.error("[Sitemap] Failed to fetch users for dynamic sitemap:", error);
    return staticRoutes;
  }
}
