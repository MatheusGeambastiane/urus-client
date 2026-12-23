"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    src: "/urus_horarios_fim_de_ano.png",
    alt: "Horários de fim de ano da Urus Barbearia em dezembro. Dias 22 e 23, horário normal. Dia 24, até as 18h. Dia 25, fechado. De 26 a 30, horário normal. Dia 31, até as 17h.",
    eyebrow: "",
    title: "",
    position: "object-contain",
    href: "/#servicos",
    linkLabel: "Ver serviços e agendar um horário",
  },
  {
    src: "/banner_horario.png",
    alt: "Urus Barbearia: agende seu horário para o final de ano",
    eyebrow: "",
    title: "",
    position: "object-contain",
    href: "/#servicos",
    linkLabel: "Ver serviços e agendar um horário",
  },
  {
    src: "/barba_urus_barbearia.png",
    alt: "Barba sendo cuidada na Urus Barbearia",
    eyebrow: "Precisao em cada detalhe",
    title: "Seu estilo, nossa assinatura",
    position: "object-center",
  },
  {
    src: "/urus_barbearia_espera.jpg",
    alt: "Ambiente de espera da Urus Barbearia",
    eyebrow: "Conforto do inicio ao fim",
    title: "Um espaco feito para voce",
    position: "object-center",
  },
  {
    src: "/cliente_urus.jpg",
    alt: "Cliente durante atendimento na Urus Barbearia",
    eyebrow: "Experiencia Urus",
    title: "Cuidado que transforma",
    position: "object-center",
  },
] as const;

const AUTOPLAY_INTERVAL = 5_000;

export const HeroCarousel = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, AUTOPLAY_INTERVAL);

    return () => window.clearInterval(interval);
  }, [isPaused]);

  return (
    <section
      aria-label="Destaques da Urus Barbearia"
      aria-roledescription="carrossel"
      className="group relative h-[320px] min-w-0 overflow-hidden rounded-[28px] bg-ink-900 shadow-soft md:h-[380px] lg:h-[430px]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPaused(false);
        }
      }}
    >
      {slides.map((slide, index) => {
        const isActive = index === activeSlide;

        return (
          <div
            key={slide.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${slides.length}`}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${
              isActive
                ? "scale-100 opacity-100"
                : "pointer-events-none scale-[1.03] opacity-0"
            }`}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={index === 0}
              sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1023px) calc(100vw - 64px), 800px"
              className={slide.position === "object-contain" ? "object-contain" : `object-cover ${slide.position}`}
            />
            {"href" in slide ? (
              <Link
                href={slide.href}
                aria-label={slide.linkLabel}
                tabIndex={isActive ? 0 : -1}
                className="absolute inset-0 z-[1] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
              />
            ) : (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/5" />
                <div className="absolute bottom-6 left-5 right-20 space-y-1 text-white">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/75">
                    {slide.eyebrow}
                  </p>
                  <h2 className="font-display text-2xl font-semibold leading-tight">
                    {slide.title}
                  </h2>
                </div>
              </>
            )}
          </div>
        );
      })}

      <div className="absolute bottom-6 right-5 z-10 flex items-center gap-2">
        {slides.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Mostrar slide ${index + 1}`}
            aria-current={index === activeSlide ? "true" : undefined}
            onClick={() => setActiveSlide(index)}
            className={`h-2 rounded-full bg-white transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/60 ${
              index === activeSlide
                ? "w-6 opacity-100"
                : "w-2 opacity-50 hover:opacity-80"
            }`}
          />
        ))}
      </div>
    </section>
  );
};
