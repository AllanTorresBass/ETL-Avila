import type { MetadataRoute } from "next";
import { publicOrigin } from "@/lib/public-origin";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await publicOrigin();
  return ["/", "/nosotros", "/servicios", "/equipo-medico", "/contacto"].map((path) => ({
    url: `${origin}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.8,
  }));
}
