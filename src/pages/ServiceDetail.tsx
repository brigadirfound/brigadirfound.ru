import { ArrowLeft, Check } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { TelegramButton } from "@/components/ButtonLink";
import CaseCard from "@/components/cases/CaseCard";
import Reveal from "@/components/motion/Reveal";
import FinalCta from "@/components/sections/FinalCta";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cases, type CaseStudy } from "@/content/cases";
import { getServiceLanding, serviceLandings } from "@/content/services";
import { usePageMeta } from "@/hooks/usePageMeta";
import NotFound from "@/pages/NotFound";

export default function ServiceDetail() {
  const { slug = "" } = useParams();
  const item = getServiceLanding(slug);
  usePageMeta(item?.title ?? "Услуга не найдена", item?.seoDescription);

  if (!item) return <NotFound />;

  const relatedCases = item.caseSlugs
    .map((s) => cases.find((c) => c.slug === s))
    .filter((c): c is CaseStudy => Boolean(c));
  const otherServices = serviceLandings.filter((s) => s.slug !== item.slug);

  return (
    <>
      <article className="container-page pt-[calc(var(--header-h)+2.5rem)] sm:pt-[calc(var(--header-h)+4rem)]">
        <Reveal>
          <Link
            to="/#services"
            className="group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
            Все услуги
          </Link>
        </Reveal>

        <Reveal delay={0.05}>
          <p className="eyebrow mt-8 text-primary">{item.eyebrow}</p>
          <h1 className="display-lg mt-4 max-w-4xl text-balance">{item.title}</h1>
          <p className="mt-6 max-w-3xl text-pretty text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {item.lead}
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <dl className="mt-10 grid gap-6 border-y border-white/10 py-6 sm:grid-cols-3">
            <div>
              <dt className="eyebrow">Стоимость</dt>
              <dd className="mt-2 font-display text-lg font-semibold text-primary">{item.price}</dd>
            </div>
            <div>
              <dt className="eyebrow">Сроки</dt>
              <dd className="mt-2 font-display text-lg font-semibold">{item.timeline}</dd>
            </div>
            <div className="flex items-center sm:justify-end">
              <TelegramButton size="md" label="Обсудить задачу" />
            </div>
          </dl>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Reveal className="card-surface rounded-3xl border border-white/[0.08] bg-card/60 p-6 sm:p-8">
            <h2 className="eyebrow text-primary">Кому подойдёт</h2>
            <ul className="mt-6 space-y-4">
              {item.idealFor.map((point) => (
                <li key={point} className="flex gap-3 text-base leading-relaxed text-foreground/85">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.06} className="card-surface rounded-3xl border border-white/[0.08] bg-card/60 p-6 sm:p-8">
            <h2 className="eyebrow text-primary">Что входит в работу</h2>
            <ul className="mt-6 space-y-3.5">
              {item.deliverables.map((point) => (
                <li key={point} className="flex gap-3 text-base leading-relaxed text-foreground/85">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {item.pricingTiers && item.pricingTiers.length > 0 && (
          <Reveal className="mt-14">
            <h2 className="eyebrow text-primary">Форматы и ориентиры по стоимости</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {item.pricingTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="card-surface rounded-2xl border border-white/[0.08] bg-card/60 p-6"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold">{tier.name}</h3>
                    <span className="font-mono text-sm text-primary">{tier.price}</span>
                  </div>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">Срок: {tier.timeline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-foreground/80">{tier.scope}</p>
                </div>
              ))}
            </div>
          </Reveal>
        )}

        <Reveal className="mt-12">
          <h2 className="eyebrow">Стек и инструменты</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {item.stack.map((tech) => (
              <li
                key={tech}
                className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 font-mono text-xs text-foreground/85"
              >
                {tech}
              </li>
            ))}
          </ul>
        </Reveal>

        {relatedCases.length > 0 && (
          <section className="mt-16">
            <Reveal>
              <h2 className="display-md">Релевантные кейсы</h2>
            </Reveal>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {relatedCases.map((c, i) => (
                <Reveal key={c.slug} delay={(i % 3) * 0.06}>
                  <CaseCard item={c} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16 grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <Reveal>
            <h2 className="display-md">Частые вопросы</h2>
            <p className="mt-3 text-pretty text-muted-foreground">
              Если есть нестандартная задача, напишите в Telegram и разберёмся вместе.
            </p>
          </Reveal>
          <Reveal>
            <Accordion type="single" collapsible className="border-t border-white/10">
              {item.faq.map((entry, i) => (
                <AccordionItem key={entry.q} value={`sf-${i}`} className="border-white/10">
                  <AccordionTrigger className="gap-6 py-5 text-left font-display text-base font-semibold hover:no-underline [&>svg]:text-primary">
                    {entry.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 pr-8 text-base leading-relaxed text-muted-foreground">
                    {entry.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </section>

        <Reveal className="mt-16">
          <h2 className="eyebrow">Другие направления</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {otherServices.map((other) => (
              <Link
                key={other.slug}
                to={`/services/${other.slug}/`}
                className="card-surface group rounded-2xl border border-white/[0.08] bg-card/60 p-5 transition-colors duration-200 hover:border-white/25"
              >
                <p className="font-mono text-xs text-primary">{other.price}</p>
                <p className="mt-2 font-display text-base font-semibold leading-snug group-hover:text-primary">
                  {other.title}
                </p>
              </Link>
            ))}
          </div>
        </Reveal>
      </article>

      <FinalCta />
    </>
  );
}
