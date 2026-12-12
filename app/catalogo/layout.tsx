import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Catálogo de cortes masculinos e cores | Urus Barbearia Salvador",
  description:
    "Veja fotos de cortes masculinos, degradês, estilos clássicos e cores no catálogo da Urus Barbearia, na Graça, Salvador. Escolha uma inspiração para seu próximo corte.",
  alternates: { canonical: "/catalogo" },
  openGraph: {
    title: "Catálogo de cortes masculinos | Urus Barbearia Salvador",
    description:
      "Explore cortes masculinos e cores para se inspirar antes de agendar na Urus Barbearia, na Graça, em Salvador.",
    url: "/catalogo",
    siteName: "Urus Barbearia",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/catalogo/mid-fade.webp", alt: "Corte mid fade no catálogo da Urus Barbearia" }],
  },
};

export default function CatalogoLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
