import type { MetadataRoute } from "next";

const baseUrl = "https://agenda.urusbarbearia.com.br";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/catalogo", "/info"].map((path) => ({
    url: new URL(path, baseUrl).toString(),
  }));
}
