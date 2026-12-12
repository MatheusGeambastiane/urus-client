"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Category = "Degradê" | "Clássico" | "Brasileiro" | "Cor";
type Cut = { name: string; category: Category; image: string; description: string };

const cuts: Cut[] = [
  { name: "Low fade", category: "Degradê", image: "low-fade", description: "Degradê baixo e discreto, próximo às orelhas e à nuca." },
  { name: "Mid fade", category: "Degradê", image: "mid-fade", description: "Transição na altura média da lateral, com contraste equilibrado." },
  { name: "High fade", category: "Degradê", image: "high-fade", description: "Degradê alto que destaca o volume e a textura do topo." },
  { name: "Taper fade", category: "Degradê", image: "taper-fade", description: "Degradê localizado nas costeletas e na nuca." },
  { name: "Moicano", category: "Degradê", image: "moicano", description: "Faixa central mais longa com laterais bem baixas." },
  { name: "Social", category: "Clássico", image: "social", description: "Laterais alinhadas e topo penteado para um visual versátil." },
  { name: "Militar", category: "Clássico", image: "militar", description: "Corte curto e uniforme, de manutenção prática." },
  { name: "Americano", category: "Clássico", image: "americano", description: "Topo com movimento e laterais de transição suave." },
  { name: "Old money", category: "Clássico", image: "old-money", description: "Topo médio repartido para o lado e laterais aparadas na tesoura." },
  { name: "Jaca", category: "Brasileiro", image: "jaca", description: "Degradê em sombra com contornos bem definidos." },
  { name: "Veó", category: "Brasileiro", image: "veo", description: "Topo curto, laterais raspadas e contorno em V bem marcado atrás." },
  { name: "Nevou", category: "Cor", image: "nevou", description: "Descoloração uniforme em um tom platinado bem claro." },
  { name: "Luzes", category: "Cor", image: "luzes", description: "Mechas claras que dão contraste e dimensão aos fios naturais." },
];

const filters = ["Todos", "Degradê", "Clássico", "Brasileiro", "Cor"] as const;
type Filter = (typeof filters)[number];
const perspectives = [
  { suffix: "", label: "Lateral" },
  { suffix: "-front", label: "Frente" },
  { suffix: "-back", label: "Costas" },
] as const;
const veoPerspectives = [
  { suffix: "", label: "Costas" },
  { suffix: "-front", label: "Frente" },
  { suffix: "-side", label: "Lateral" },
] as const;

export default function CatalogoPage() {
  const [filter, setFilter] = useState<Filter>("Todos");
  const [selectedCut, setSelectedCut] = useState<Cut | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!selectedCut) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedCut(null);
      if (event.key === "Tab") {
        event.preventDefault();
        closeButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus();
    };
  }, [selectedCut]);

  const visibleCuts = filter === "Todos" ? cuts : cuts.filter((cut) => cut.category === filter);

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-32 pt-8 md:px-8 md:pb-20 md:pt-12 lg:px-10">
      <header className="mb-8 max-w-2xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ink-500">Inspiração para o próximo corte</p>
        <h1 className="font-display text-3xl font-semibold text-ink-900 md:text-4xl">Catálogo de cortes masculinos e cores em Salvador</h1>
        <p className="text-sm leading-6 text-ink-600 md:text-base">Encontre inspiração para seu próximo corte na Urus Barbearia, na Graça. Explore degradês, cortes clássicos, estilos brasileiros e cores; toque em uma opção para ver outros ângulos.</p>
      </header>

      <div role="group" aria-label="Filtrar estilos e cores" className="mb-7 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 ${filter === item ? "bg-ink-900 text-white shadow-soft" : "bg-white text-ink-600 hover:bg-ink-100"}`}>
            {item}
          </button>
        ))}
      </div>

      <section aria-label="Estilos e cores" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleCuts.map((cut) => (
          <button key={cut.image} type="button" aria-label={`Ver ${cut.name} de outros ângulos`}
            onClick={(event) => { triggerRef.current = event.currentTarget; setSelectedCut(cut); }}
            className="group overflow-hidden rounded-[28px] bg-white text-left shadow-soft ring-1 ring-ink-200/60 transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900">
            <div className="relative aspect-[2/3] overflow-hidden bg-ink-100">
              <Image src={`/catalogo/${cut.image}.webp`} alt={`${cut.image === "veo" ? "Vista traseira" : "Vista lateral"} do visual ${cut.name}`} fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover transition duration-300 group-hover:scale-[1.03]" />
            </div>
            <div className="space-y-2 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-500">{cut.category}</p>
              <h2 className="font-display text-xl font-semibold text-ink-900">{cut.name}</h2>
              <p className="text-sm leading-6 text-ink-600">{cut.description}</p>
              <span className="inline-flex pt-1 text-xs font-semibold text-ink-700">Ver outros ângulos <span aria-hidden="true" className="ml-1">→</span></span>
            </div>
          </button>
        ))}
      </section>
      <p className="mt-8 text-sm leading-6 text-ink-600">As fotos são ilustrativas. Mostre a sua favorita ao barbeiro para ajustar o visual ao seu cabelo.</p>
      <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
        <Link href="/#servicos" className="inline-flex rounded-full bg-ink-900 px-5 py-3 font-semibold text-white transition hover:bg-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2">Ver serviços e agendar</Link>
        <Link href="/info" className="font-semibold text-ink-700 underline underline-offset-4 hover:text-ink-900">Onde fica a Urus Barbearia</Link>
      </div>

      {selectedCut ? (
        <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedCut(null); }}
          className="fixed inset-0 z-50 overflow-y-auto bg-ink-900/80 p-3 backdrop-blur-sm sm:p-6">
          <div role="dialog" aria-modal="true" aria-labelledby="cut-dialog-title" className="mx-auto my-4 w-full max-w-5xl rounded-[28px] bg-background p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-500">{selectedCut.category} · Três perspectivas</p>
                <h2 id="cut-dialog-title" className="mt-1 font-display text-2xl font-semibold text-ink-900">{selectedCut.name}</h2>
                <p className="mt-1 text-sm text-ink-600">{selectedCut.description}</p>
              </div>
              <button ref={closeButtonRef} type="button" onClick={() => setSelectedCut(null)} aria-label="Fechar galeria"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xl text-ink-900 shadow-soft hover:bg-ink-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900">×</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {(selectedCut.image === "veo" ? veoPerspectives : perspectives).map(({ suffix, label }) => (
                <figure key={label} className="overflow-hidden rounded-2xl bg-white">
                  <div className="relative aspect-[2/3] bg-ink-100">
                    <Image src={`/catalogo/${selectedCut.image}${suffix}.webp`} alt={`${label} do visual ${selectedCut.name}`} fill
                      sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
                  </div>
                  <figcaption className="px-4 py-3 text-sm font-semibold text-ink-700">{label}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
