import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { ButtonLink, TelegramButton } from "@/components/ButtonLink";
import HeroBackground from "@/components/HeroBackground";
import { hero } from "@/content/site";
import { EASE_OUT } from "@/lib/motion";

const HeroScene3D = lazy(() => import("@/components/HeroScene3D"));

function RotatingWord({ words }: { words: string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % words.length), 2600);
    return () => window.clearInterval(timer);
  }, [words.length]);

  return (
    <span className="relative block h-[1.18em] overflow-hidden text-primary">
      <AnimatePresence initial={false}>
        <m.span
          key={words[index]}
          className="absolute inset-x-0 top-0 block whitespace-nowrap"
          initial={{ y: "110%" }}
          animate={{ y: "0%" }}
          exit={{ y: "-110%" }}
          transition={{ duration: 0.75, ease: EASE_OUT }}
        >
          {words[index]}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

function SplitWords({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span className="block">
      {text.split(" ").map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.08em] align-top">
          <m.span
            className="inline-block"
            initial={{ y: "110%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.9, delay: delay + i * 0.08, ease: EASE_OUT }}
          >
            {word}
            {"\u00A0"}
          </m.span>
        </span>
      ))}
    </span>
  );
}

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: EASE_OUT },
});

export default function Hero() {
  const reduce = useReducedMotion();
  const motionProps = (delay: number) => (reduce ? {} : fadeUp(delay));
  const srTitle = `${hero.rotatingWords.join(", ")} ${hero.titleTail}`;

  return (
    <section id="top" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <HeroBackground />
      <div className="pointer-events-none absolute inset-0 bg-background/15 lg:bg-[linear-gradient(90deg,hsl(var(--background)/0.78)_0%,hsl(var(--background)/0.34)_52%,transparent_100%)]" />
      <div className="grain" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-background" />

      {/* Интерактивная Three.js 3D-скульптура: отцентрована в правой половине контейнера */}
      <div className="pointer-events-none absolute inset-0 z-10 hidden items-center pt-[var(--header-h)] lg:flex">
        <div className="container-page flex justify-end">
          <div className="pointer-events-auto h-[min(74svh,620px)] w-[45%] max-w-[580px] -translate-y-2">
            <Suspense fallback={null}>
              <HeroScene3D />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="container-page pointer-events-none relative z-20 flex flex-1 flex-col justify-center pb-14 pt-[calc(var(--header-h)+2.25rem)]">
        <div className="pointer-events-auto lg:max-w-[56%]">
          <m.p
            {...motionProps(0)}
            className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/10 bg-background/40 px-3.5 py-1.5 text-xs font-medium text-foreground/80 backdrop-blur-md"
          >
            <span className="h-2 w-2 animate-pulse-dot rounded-full bg-green-400" />
            {hero.status}
          </m.p>

          <h1 className="display-xl mt-5 max-w-4xl">
            <span className="sr-only">{srTitle}</span>
            <span aria-hidden="true" className="block">
              {reduce ? (
                <>
                  <span className="block text-primary">{hero.staticLead}</span>
                  <span className="block">{hero.titleTail}</span>
                </>
              ) : (
                <>
                  <RotatingWord words={hero.rotatingWords} />
                  <SplitWords text={hero.titleTail} delay={0.15} />
                </>
              )}
            </span>
          </h1>

          <m.p {...motionProps(0.45)} className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-foreground/80 sm:text-[17px]">
            {hero.lead}
          </m.p>

          <m.div {...motionProps(0.55)} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <TelegramButton />
            <ButtonLink to="/#cases" variant="secondary">
              Смотреть кейсы
            </ButtonLink>
          </m.div>

          <m.dl {...motionProps(0.7)} className="mt-10 grid max-w-2xl grid-cols-2 gap-x-4 gap-y-4 border-t border-white/10 pt-5 sm:grid-cols-4">
            {hero.facts.map((fact) => (
              <div key={fact.label}>
                <dt className="eyebrow text-[10px] sm:text-xs">{fact.label}</dt>
                <dd className="mt-1 font-display text-sm font-semibold sm:text-base">{fact.value}</dd>
              </div>
            ))}
          </m.dl>
        </div>
      </div>

      <a
        href="#services"
        aria-label="Прокрутить к услугам"
        className="absolute bottom-7 right-4 z-20 hidden h-12 w-12 items-center justify-center rounded-full border border-white/15 text-muted-foreground transition-colors hover:border-white/30 hover:text-foreground sm:right-6 md:flex lg:right-8"
      >
        <ArrowDown className="h-5 w-5 motion-safe:animate-bounce" />
      </a>
    </section>
  );
}
