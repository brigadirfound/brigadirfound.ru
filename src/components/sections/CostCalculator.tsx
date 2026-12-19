import { useMemo, useState } from "react";
import { ArrowUpRight, Calculator, Check, Clock } from "lucide-react";
import { TelegramIcon } from "@/components/icons";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/SectionHeading";
import { site } from "@/content/site";
import { reachGoal } from "@/lib/metrika";
import { cn } from "@/lib/utils";

interface CalcOption {
  id: string;
  label: string;
  price: number;
  days: number;
  included?: boolean;
}

interface CalcCategory {
  id: string;
  label: string;
  basePrice: number;
  baseDays: [number, number];
  note: string;
  options: CalcOption[];
}

const categories: CalcCategory[] = [
  {
    id: "bots",
    label: "Telegram-бот / LLM",
    basePrice: 15000,
    baseDays: [3, 6],
    note: "Свой код на Python или Node.js без абонплаты конструкторам.",
    options: [
      { id: "pay", label: "Оплата (СБП / крипта) и подписки", price: 10000, days: 2 },
      { id: "admin", label: "Веб-админка и сквозная аналитика", price: 12000, days: 3 },
      { id: "llm", label: "AI-ассистент / LLM + голос (Whisper)", price: 12000, days: 2 },
      { id: "ref", label: "Реферальная система и UTM-трекинг", price: 6000, days: 1 },
      { id: "ops", label: "Автотесты, бэкапы и деплой на сервер", price: 5000, days: 1 },
    ],
  },
  {
    id: "sites",
    label: "Сайт / лендинг",
    basePrice: 15000,
    baseDays: [3, 6],
    note: "React + TypeScript + Vite со статическим HTML для быстрого SEO.",
    options: [
      { id: "multi", label: "Многостраничная структура и кейсы", price: 10000, days: 3 },
      { id: "seo", label: "Техническое SEO, Schema.org и llms.txt", price: 8000, days: 2 },
      { id: "anim", label: "3D-сцена или интерактивный виджет", price: 10000, days: 2 },
      { id: "tg", label: "Мгновенные заявки в Telegram + Метрика", price: 4000, days: 1 },
    ],
  },
  {
    id: "max",
    label: "Бот Telegram → MAX",
    basePrice: 10000,
    baseDays: [1, 3],
    note: "Готовое продакшен-решение на Node.js 22 с 47 автотестами.",
    options: [
      { id: "erid", label: "Фильтр маркированной рекламы (erid)", price: 0, days: 0, included: true },
      { id: "multi_ch", label: "Несколько каналов в одной сетке", price: 5000, days: 1 },
      { id: "big_files", label: "Локальный Bot API для файлов >20 МБ", price: 5000, days: 1 },
      { id: "vps", label: "Настройка VPS, systemd и алертов", price: 4000, days: 1 },
    ],
  },
  {
    id: "ai_video",
    label: "AI-видео и креативы",
    basePrice: 5000,
    baseDays: [1, 3],
    note: "Seedance, Kling, Wan, GPT Image, Suno и сборка без съёмок.",
    options: [
      { id: "pack", label: "Пак из 5 креативов с разными хуками", price: 12000, days: 2 },
      { id: "sound", label: "Оригинальный трек Suno + озвучка", price: 3000, days: 1 },
      { id: "script", label: "Сценарий и раскадровка под оффер", price: 4000, days: 1 },
      { id: "pipe", label: "Авто-пайплайн генерации через API + ffmpeg", price: 15000, days: 3 },
    ],
  },
  {
    id: "getcourse",
    label: "GetCourse / школы",
    basePrice: 15000,
    baseDays: [3, 7],
    note: "Настройка запусков, воронок и техническое ведение потоков.",
    options: [
      { id: "funnels", label: "Воронки, сегментация и доступы", price: 8000, days: 2 },
      { id: "mail", label: "Email и Telegram-рассылки", price: 6000, days: 1 },
      { id: "lessons", label: "Загрузка и обработка видеоуроков", price: 7000, days: 2 },
      { id: "launch", label: "Полное сопровождение запуска", price: 15000, days: 4 },
    ],
  },
];

const formatRub = (n: number) => `${n.toLocaleString("ru-RU").replace(/\u00a0/g, " ")} ₽`;

export default function CostCalculator() {
  const [catId, setCatId] = useState<string>(categories[0].id);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const cat = categories.find((c) => c.id === catId) ?? categories[0];

  const toggle = (opt: CalcOption) => {
    if (opt.included) return;
    setSelected((prev) => ({ ...prev, [opt.id]: !prev[opt.id] }));
  };

  const summary = useMemo(() => {
    const picked = cat.options.filter((o) => o.included || selected[o.id]);
    const extraPrice = picked.reduce((acc, o) => acc + o.price, 0);
    const extraDays = picked.reduce((acc, o) => acc + o.days, 0);
    const minPrice = cat.basePrice + extraPrice;
    const maxPrice = Math.round((minPrice * 1.25) / 1000) * 1000;
    const minDays = cat.baseDays[0] + extraDays;
    const maxDays = cat.baseDays[1] + extraDays;
    const optText = picked.length ? picked.map((o) => `- ${o.label}`).join("\n") : "- Базовая сборка";
    const tgText = `Привет, Макс! Прикинул расчёт на сайте:\nНаправление: ${cat.label}\nОпции:\n${optText}\nОриентир: ${formatRub(minPrice)} - ${formatRub(maxPrice)} (${minDays}-${maxDays} дн.)\nОбсудим задачу?`;
    const tgUrl = `${site.telegram.url}?text=${encodeURIComponent(tgText)}`;
    return { picked, minPrice, maxPrice, minDays, maxDays, tgUrl };
  }, [cat, selected]);

  return (
    <section id="calculator" className="container-page py-16 sm:py-24">
      <SectionHeading
        index="01.5"
        eyebrow="Оценка задачи"
        title="Калькулятор стоимости"
        lead="Выбираете направление и нужные модули, сразу видите ориентир по бюджету и срокам. Точную смету фиксируем до старта."
      />

      <Reveal className="mt-10">
        <div className="card-surface rounded-3xl border border-white/[0.08] bg-card/60 p-5 sm:p-8">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Направление проекта">
            {categories.map((c) => {
              const active = c.id === cat.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setCatId(c.id);
                    setSelected({});
                  }}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-150",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-white/10 bg-white/[0.03] text-foreground/80 hover:border-white/25 hover:text-foreground",
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="mt-7 grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <p className="text-sm text-muted-foreground">{cat.note}</p>
              <div className="grid gap-2.5">
                {cat.options.map((opt) => {
                  const checked = Boolean(opt.included || selected[opt.id]);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggle(opt)}
                      aria-pressed={checked}
                      className={cn(
                        "flex w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 text-left transition-colors duration-150",
                        checked
                          ? "border-primary/45 bg-primary/10 text-foreground"
                          : "border-white/[0.08] bg-white/[0.02] text-foreground/85 hover:border-white/20",
                      )}
                    >
                      <span className="flex items-center gap-3 text-sm font-medium">
                        <span
                          className={cn(
                            "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
                            checked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-white/20 bg-transparent",
                          )}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        {opt.label}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {opt.included ? "включено" : `+${formatRub(opt.price)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-background/70 p-6 lg:col-span-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Calculator className="h-4 w-4 text-primary" />
                  Ориентир по проекту
                </div>
                <div className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {formatRub(summary.minPrice)}
                  <span className="text-xl font-medium text-muted-foreground"> - {formatRub(summary.maxPrice)}</span>
                </div>
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-foreground/85">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  Срок: {summary.minDays}-{summary.maxDays} дней
                </div>

                <div className="mt-5 border-t border-white/[0.08] pt-4 text-xs leading-relaxed text-muted-foreground">
                  <div className="font-semibold text-foreground/85">В расчёт входит:</div>
                  <ul className="mt-2 space-y-1.5">
                    <li>• Базовая реализация ({cat.label}): {formatRub(cat.basePrice)}</li>
                    {summary.picked.map((o) => (
                      <li key={o.id}>• {o.label}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <a
                  href={summary.tgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => reachGoal("telegram_click")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-transform duration-150 hover:opacity-95 active:scale-[0.98]"
                >
                  <TelegramIcon className="h-4 w-4" />
                  Отправить расчёт в Telegram
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <p className="text-center text-[11px] text-muted-foreground">
                  Сообщение подставится само. Без обязательств и спама.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
