import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/nosotros", "/servicios", "/equipo-medico", "/contacto"],
      disallow: ["/inicio", "/personas", "/facturas", "/portal", "/medico", "/sign-in", "/api"],
    },
    sitemap: "/sitemap.xml",
  };
}
