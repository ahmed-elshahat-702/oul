import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.AUTH_URL || "https://oul.app";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/inbox",
        "/settings",
        "/analytics",
        "/api/",
        "/complete-profile",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
