import type { MetadataRoute } from "next";
import { MODULES } from "@/lib/modules";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://proving-ground-khaki.vercel.app";
const PAGES = ["/", "/learn", "/about", "/changelog", "/login", "/signup", "/playground/dynamic"];

export default function sitemap(): MetadataRoute.Sitemap {
  const lessons = MODULES.filter((m) => m.available).map((m) => `/learn/${m.slug}`);
  return [...PAGES, ...lessons].map((path) => ({ url: `${SITE_URL}${path}` }));
}
