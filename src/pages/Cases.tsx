import { useSearchParams } from "react-router-dom";
import CaseCard from "@/components/cases/CaseCard";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/SectionHeading";
import FinalCta from "@/components/sections/FinalCta";
import { cases, categoryLabels, type CaseCategory } from "@/content/cases";
import { usePageMeta } from "@/hooks/usePageMeta";
import { cn } from "@/lib/utils";

type Filter = "all" | CaseCategory;

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "Все" },
  ...(Object.keys(categoryLabels) as CaseCategory[]).map((id) => ({ id, label: categoryLabels[id] })),
];

const isFilter = (value: string | null): value is Filter => filters.some((f) => f.id === value);

export default function Cases() {
  usePageMeta(
    "Кейсы: Telegram-боты, AI-контент, игры, трафик и GetCourse",
    "Реальные проекты Макса Бригадира: подписочные Telegram-боты, LLM-ассистент со 103 тестами, AI-Shorts на 428K, креативы для Яндекса и Okko, 5 браузерных игр и GetCourse.",
  );

  const [params, setParams] = useSearchParams();
  const raw = params.get("type");
  const active: Filter = isFilter(raw) ? raw : "all";
  const list = active === "all" ? cases : cases.filter((item) => item.category === active);

  const countFor = (id: Filter) => (id === "all" ? cases.length : cases.filter((item) => item.category === id).length);

  const select = (id: Filter) => {
    const next = new URLSearchParams(params);
    if (id === "all") next.delete("type");
    else next.set("type", id);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <>
      <section className="container-page pb-8 pt-[calc(var(--header-h)+4rem)] sm:pt-[calc(var(--header-h)+6rem)]">
        <SectionHeading
          as="h1"
          eyebrow="Портфолио"
          title="Кейсы"
          lead="Продукты, Telegram-боты, браузерные игры, AI-видео, закупка трафика и онлайн-школы. Работы под NDA без закрытых деталей, примеры покажу лично."
        />

        <Reveal delay={0.12} className="mt-10 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => select(filter.id)}
              aria-pressed={active === filter.id}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-[transform,background-color,color,border-color] duration-150 ease-out active:scale-[0.97]",
                active === filter.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/25 hover:text-foreground",
              )}
            >
              {filter.label}
              <span className={cn("font-mono text-xs", active === filter.id ? "opacity-70" : "opacity-60")}>
                {countFor(filter.id)}
              </span>
            </button>
          ))}
        </Reveal>

        <div key={active} className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.map((item, i) => (
            <Reveal key={item.slug} delay={(i % 3) * 0.05}>
              <CaseCard item={item} />
            </Reveal>
          ))}
        </div>
      </section>

      <FinalCta />
    </>
  );
}
