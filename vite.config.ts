import fs from "fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { cases, categoryLabels, featuredCases, type CaseStudy } from "./src/content/cases";
import { serviceLandings, type ServiceLanding } from "./src/content/services";
import { about, faq, hero, processSteps, services, site, stackGroups } from "./src/content/site";

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

function renderHomeBody(): string {
  const servicesHtml = services
    .map(
      (s) =>
        `<article><h3>${esc(s.title)} (${esc(s.price)})</h3><p>${esc(s.lead)}</p><ul>${s.points
          .map((p) => `<li>${esc(p)}</li>`)
          .join("")}</ul><p>${s.pages
          .map((p) => `<a href="/services/${esc(p.slug)}/">${esc(p.label)}</a>`)
          .join(" · ")}</p></article>`,
    )
    .join("");
  const casesHtml = featuredCases
    .map(
      (c) =>
        `<article><h3><a href="/cases/${esc(c.slug)}/">${esc(c.title)}</a></h3><p>${esc(c.summary)}</p><p>${esc(c.result)}</p></article>`,
    )
    .join("");
  const stepsHtml = processSteps
    .map((st) => `<li><strong>${esc(st.title)}:</strong> ${esc(st.text)}</li>`)
    .join("");
  const faqHtml = faq
    .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
    .join("");
  const aboutHtml = about.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
  const factsHtml = about.facts
    .map((f) => `<li><strong>${esc(f.value)}</strong>: ${esc(f.label)}</li>`)
    .join("");
  const stackHtml = stackGroups
    .map((g) => `<section><h3>${esc(g.title)}</h3><p>${esc(g.items.join(", "))}</p></section>`)
    .join("");

  return `<main>
<header><nav><a href="/">${esc(site.brand)}</a> <a href="/cases/">Все кейсы</a> <a href="/tools/telegram-circle/">Кружок для Telegram онлайн</a> <a href="/services/sites/">Сайты</a> <a href="/services/telegram-bots/">Telegram-боты</a> <a href="/services/ai-content/">AI-контент</a> <a href="/services/getcourse/">GetCourse</a> <a href="${esc(site.telegram.url)}">Telegram ${esc(site.telegram.handle)}</a></nav></header>
<section><h1>${esc(hero.staticLead)} ${esc(hero.titleTail)}</h1><p>${esc(hero.lead)}</p></section>
<section id="services"><h2>Услуги и цены</h2>${servicesHtml}</section>
<section id="cases"><h2>Избранные кейсы</h2>${casesHtml}<p><a href="/cases/">Смотреть все ${cases.length} кейсов</a></p></section>
<section id="process"><h2>Как работаю</h2><ol>${stepsHtml}</ol></section>
<section id="about"><h2>${esc(about.title)}</h2>${aboutHtml}<ul>${factsHtml}</ul><div>${stackHtml}</div><p><a href="${esc(site.github.url)}">GitHub</a> · <a href="${esc(site.gamesUrl)}">Браузерные игры</a></p></section>
<section id="faq"><h2>Частые вопросы</h2>${faqHtml}</section>
<footer id="contact"><p>${esc(site.brand)}, ${esc(site.location)}. Telegram: <a href="${esc(site.telegram.url)}">${esc(site.telegram.handle)}</a>, Email: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>. ${esc(site.replyTime)}.</p></footer>
</main>`;
}

function renderCasesBody(): string {
  const listHtml = cases
    .map(
      (c) =>
        `<article><h2><a href="/cases/${esc(c.slug)}/">${esc(c.title)}</a></h2><p>${esc(categoryLabels[c.category])}${
          c.period ? ` · ${esc(c.period)}` : ""
        }</p><p>${esc(c.summary)}</p><p>${esc(c.result)}</p></article>`,
    )
    .join("");
  return `<main>
<nav><a href="/">Главная</a> / <span>Кейсы</span></nav>
<h1>Кейсы и проекты: ${esc(site.brand)}</h1>
<p>Подписочные Telegram-боты, LLM-автоматизация, браузерные игры, AI-видео, закупка трафика у блогеров и онлайн-школы на GetCourse.</p>
${listHtml}
<footer><p>Обсудить задачу: <a href="${esc(site.telegram.url)}">${esc(site.telegram.handle)}</a> · <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p></footer>
</main>`;
}

function renderCaseBody(c: CaseStudy): string {
  const doneHtml = c.done.map((d) => `<li>${esc(d)}</li>`).join("");
  const brandsHtml = c.brands?.length ? `<p>Бренды: ${esc(c.brands.join(", "))}.</p>` : "";
  const metricHtml = c.metric ? `<p><strong>${esc(c.metric.value)}</strong>: ${esc(c.metric.label)}</p>` : "";
  const stackHtml = c.stack?.length ? `<p>Стек: ${esc(c.stack.join(", "))}.</p>` : "";
  const tiersHtml = c.pricingTiers?.length
    ? `<h2>Форматы и ориентиры по стоимости</h2><table><thead><tr><th>Формат</th><th>Стоимость</th><th>Срок</th><th>Что входит</th></tr></thead><tbody>${c.pricingTiers
        .map(
          (t) =>
            `<tr><td>${esc(t.name)}</td><td>${esc(t.price)}</td><td>${esc(t.timeline)}</td><td>${esc(t.scope)}</td></tr>`,
        )
        .join("")}</tbody></table>`
    : "";
  const faqHtml = c.faq?.length
    ? `<h2>Частые вопросы</h2>${c.faq
        .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
        .join("")}`
    : "";
  const serviceHtml = c.serviceSlug
    ? `<p>Услуга: <a href="/services/${esc(c.serviceSlug)}/">Подробнее об этом направлении</a></p>`
    : "";
  const others = cases
    .filter((x) => x.slug !== c.slug)
    .slice(0, 4)
    .map((x) => `<li><a href="/cases/${esc(x.slug)}/">${esc(x.title)}</a></li>`)
    .join("");

  return `<main>
<nav><a href="/">Главная</a> / <a href="/cases/">Кейсы</a> / <span>${esc(c.title)}</span></nav>
<article>
<h1>${esc(c.title)}</h1>
<p>${esc(categoryLabels[c.category])}${c.period ? ` · ${esc(c.period)}` : ""}${c.role ? ` · ${esc(c.role)}` : ""}</p>
<p>${esc(c.summary)}</p>
${metricHtml}${brandsHtml}${stackHtml}
<h2>Задача</h2><p>${esc(c.task)}</p>
<h2>Что сделано</h2><ul>${doneHtml}</ul>
<h2>Результат</h2><p>${esc(c.result)}</p>
${tiersHtml}
${faqHtml}
${serviceHtml}
<p>Теги: ${esc(c.tags.join(", "))}</p>
</article>
<section><h2>Другие кейсы</h2><ul>${others}</ul><p><a href="/cases/">Все кейсы</a> · <a href="${esc(site.telegram.url)}">Написать в Telegram ${esc(site.telegram.handle)}</a></p></section>
</main>`;
}

function renderServiceBody(s: ServiceLanding): string {
  const idealHtml = s.idealFor.map((i) => `<li>${esc(i)}</li>`).join("");
  const delivHtml = s.deliverables.map((d) => `<li>${esc(d)}</li>`).join("");
  const relCases = s.caseSlugs
    .map((slug) => cases.find((c) => c.slug === slug))
    .filter((c): c is CaseStudy => Boolean(c))
    .map((c) => `<li><a href="/cases/${esc(c.slug)}/">${esc(c.title)}</a>: ${esc(c.summary)}</li>`)
    .join("");
  const faqHtml = s.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  const others = serviceLandings
    .filter((x) => x.slug !== s.slug)
    .map((x) => `<li><a href="/services/${esc(x.slug)}/">${esc(x.title)} (${esc(x.price)})</a></li>`)
    .join("");

  const tiersHtml = s.pricingTiers?.length
    ? `<h2>Форматы и ориентиры по стоимости</h2><table><thead><tr><th>Формат</th><th>Стоимость</th><th>Срок</th><th>Что входит</th></tr></thead><tbody>${s.pricingTiers
        .map(
          (t) =>
            `<tr><td>${esc(t.name)}</td><td>${esc(t.price)}</td><td>${esc(t.timeline)}</td><td>${esc(t.scope)}</td></tr>`,
        )
        .join("")}</tbody></table>`
    : "";
  return `<main>
<nav><a href="/">Главная</a> / <a href="/#services">Услуги</a> / <span>${esc(s.title)}</span></nav>
<article>
<h1>${esc(s.title)}</h1>
<p>Стоимость: ${esc(s.price)} · Сроки: ${esc(s.timeline)}</p>
<p>${esc(s.lead)}</p>
<h2>Кому подойдёт</h2><ul>${idealHtml}</ul>
<h2>Что входит в работу</h2><ul>${delivHtml}</ul>
${tiersHtml}
<h2>Стек и инструменты</h2><p>${esc(s.stack.join(", "))}</p>
<h2>Релевантные кейсы</h2><ul>${relCases}</ul>
<h2>Частые вопросы</h2>${faqHtml}
</article>
<section><h2>Другие услуги</h2><ul>${others}</ul><p><a href="${esc(site.telegram.url)}">Обсудить задачу в Telegram ${esc(site.telegram.handle)}</a></p></section>
</main>`;
}

function buildPageHtml(
  template: string,
  opts: {
    title: string;
    description: string;
    url: string;
    body: string;
    ld: unknown;
    image?: string;
    noindex?: boolean;
  },
): string {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(opts.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${esc(opts.description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${esc(opts.title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${esc(opts.description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${esc(opts.url)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${esc(opts.title)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${esc(opts.description)}" />`,
  );
  if (opts.image) {
    const absImg = opts.image.startsWith("http") ? opts.image : `${site.url}${opts.image}`;
    html = html.replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/,
      `<meta property="og:image" content="${esc(absImg)}" />`,
    );
    html = html.replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/,
      `<meta name="twitter:image" content="${esc(absImg)}" />`,
    );
  }
  const extraHead = [
    opts.noindex ? '<meta name="robots" content="noindex,follow" />' : `<link rel="canonical" href="${esc(opts.url)}" />`,
    jsonLd(opts.ld),
  ].join("\n    ");
  html = html.replace("</head>", `    ${extraHead}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${opts.body}</div>`);
  return html;
}

// Статический SEO-пререндер всех маршрутов + sitemap.xml + 404.html для GitHub Pages.
function seoPagesAndSitemap(): Plugin {
  let outDir = path.resolve(__dirname, "dist");
  return {
    name: "seo-pages-and-sitemap",
    apply: "build",
    configResolved(cfg) {
      outDir = path.resolve(cfg.root, cfg.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, "index.html");
      if (!fs.existsSync(indexPath)) return;
      const baseHtml = fs.readFileSync(indexPath, "utf-8");
      const day = new Date().toISOString().slice(0, 10);
      const write = (rel: string, content: string) => {
        const full = path.join(outDir, rel);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content, "utf-8");
      };

      const personLd = {
        "@type": "Person",
        "@id": `${site.url}/#person`,
        name: site.brand,
        alternateName: site.name,
        url: `${site.url}/`,
        email: `mailto:${site.email}`,
        sameAs: [
          site.telegram.url,
          site.github.url,
          site.youtubeUrl,
          "https://dev.to/brigadirfound",
          "https://habr.com/ru/users/brigadirfound/",
          "https://dtf.ru/id3582842",
          "https://pikabu.ru/@brigadirfound",
          "https://vc.ru/id6221647",
        ],
        address: { "@type": "PostalAddress", addressLocality: site.location, addressCountry: "RU" },
        jobTitle: "AI Product Builder, разработчик сайтов, Telegram-ботов и AI-контента",
      };

      const homeTitle = "Макс Бригадир: AI-продукты, Telegram-боты, сайты и AI-контент";
      const homeDesc =
        "Сайты под ключ, Telegram-боты с оплатами, LLM-автоматизация, браузерные игры, AI-видео и онлайн-школы на GetCourse. В веб-разработке с 2016 года.";

      write(
        "index.html",
        buildPageHtml(baseHtml, {
          title: homeTitle,
          description: homeDesc,
          url: `${site.url}/`,
          body: renderHomeBody(),
          ld: {
            "@context": "https://schema.org",
            "@graph": [
              personLd,
              { "@type": "WebSite", "@id": `${site.url}/#site`, name: site.brand, url: `${site.url}/`, inLanguage: "ru-RU" },
              {
                "@type": "FAQPage",
                mainEntity: faq.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              },
            ],
          },
        }),
      );

      write(
        "cases/index.html",
        buildPageHtml(baseHtml, {
          title: `Кейсы: Telegram-боты, AI-видео, сайты и игры | ${site.brand}`,
          description:
            "Проекты Макса Бригадира: Telegram-боты, LLM-ассистент со 103 тестами, AI-Shorts на 428K, креативы для Яндекса и Okko, браузерные игры и GetCourse.",
          url: `${site.url}/cases/`,
          body: renderCasesBody(),
          ld: {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Главная", item: `${site.url}/` },
                  { "@type": "ListItem", position: 2, name: "Кейсы", item: `${site.url}/cases/` },
                ],
              },
              { "@type": "CollectionPage", name: "Кейсы", url: `${site.url}/cases/`, inLanguage: "ru-RU" },
            ],
          },
        }),
      );

      for (const s of serviceLandings) {
        const url = `${site.url}/services/${s.slug}/`;
        write(
          `services/${s.slug}/index.html`,
          buildPageHtml(baseHtml, {
            title: s.seoTitle,
            description: s.seoDescription,
            url,
            body: renderServiceBody(s),
            ld: {
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Главная", item: `${site.url}/` },
                    { "@type": "ListItem", position: 2, name: "Услуги", item: `${site.url}/#services` },
                    { "@type": "ListItem", position: 3, name: s.title, item: url },
                  ],
                },
                {
                  "@type": "Service",
                  name: s.title,
                  description: s.seoDescription,
                  url,
                  provider: { "@id": `${site.url}/#person` },
                  areaServed: "RU",
                },
                {
                  "@type": "FAQPage",
                  mainEntity: s.faq.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                  })),
                },
              ],
            },
          }),
        );
      }

      for (const c of cases) {
        const url = `${site.url}/cases/${c.slug}/`;
        const rawDesc = c.seoDescription ?? `${c.summary} ${c.result}`;
        const desc = rawDesc.length <= 160 ? rawDesc : rawDesc.slice(0, 157).replace(/\s+\S*$/, "") + "...";
        const fullTitle = `${c.title} | ${site.brand}`;
        const pageTitle = c.seoTitle ?? (fullTitle.length <= 65 ? fullTitle : c.title);
        write(
          `cases/${c.slug}/index.html`,
          buildPageHtml(baseHtml, {
            title: pageTitle,
            description: desc,
            url,
            image: c.image,
            body: renderCaseBody(c),
            ld: {
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Главная", item: `${site.url}/` },
                    { "@type": "ListItem", position: 2, name: "Кейсы", item: `${site.url}/cases/` },
                    { "@type": "ListItem", position: 3, name: c.title, item: url },
                  ],
                },
                {
                  "@type": "CreativeWork",
                  name: c.title,
                  description: c.summary,
                  url,
                  author: { "@id": `${site.url}/#person` },
                  inLanguage: "ru-RU",
                },
                ...(c.faq?.length
                  ? [
                      {
                        "@type": "FAQPage",
                        mainEntity: c.faq.map((f) => ({
                          "@type": "Question",
                          name: f.q,
                          acceptedAnswer: { "@type": "Answer", text: f.a },
                        })),
                      },
                    ]
                  : []),
              ],
            },
          }),
        );
      }

      write(
        "tools/telegram-circle/index.html",
        buildPageHtml(baseHtml, {
          title: `Сделать кружок для Telegram и MP3 в голосовое онлайн (640×640 + таймкод) | ${site.brand}`,
          description:
            "Бесплатный локальный предпросмотр кружка Telegram 640×640 и подбор таймкода 0:45-1:30 в браузере (0 загрузок на сервер). Конвертация до 150 МБ в @mp3_for_voice_bot.",
          url: `${site.url}/tools/telegram-circle/`,
          body: `<main><nav><a href="/">Главная</a> / <a href="/cases/mp3-to-voice-bot/">@mp3_for_voice_bot</a> / <span>Кружок для Telegram онлайн</span></nav><h1>Сделать кружок для Telegram и MP3 в голосовое онлайн</h1><p>Локальный предпросмотр квадратного кропа 640×640 и подбор таймкода (например 0:45-1:30) прямо в браузере без загрузки файла на сервер. Готовая конвертация файлов до 150 МБ в бесплатном боте <a href="https://t.me/mp3_for_voice_bot">@mp3_for_voice_bot</a>: MP3/WAV/FLAC в голосовое с живой волной, видео MP4/MOV в кружок 640×640, голосовое в MP3 и кружок в MP4.</p><section><h2>Как сделан этот инструмент и бот</h2><p>Технический разбор архитектуры (aiogram 3, FFmpeg, Local Bot API Server 150 МБ) описан в <a href="/cases/mp3-to-voice-bot/">кейсе @mp3_for_voice_bot</a>. Также доступна <a href="/services/telegram-bots/">разработка Телеграм бота на заказ под ключ</a> и <a href="/cases/ai-video-production/">AI видео под ключ</a>.</p></section></main>`,
          ld: {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebApplication",
                name: "Предпросмотр кружка Telegram 640×640 и подбор таймкода",
                url: `${site.url}/tools/telegram-circle/`,
                applicationCategory: "MultimediaApplication",
                operatingSystem: "Any",
                offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
              },
            ],
          },
        }),
      );

      const llmMdLines = [
        `# ${site.brand} - LLM Markdown Sitemap`,
        "",
        `Updated: ${day}`,
        `Origin: ${site.url}/`,
        `Telegram: ${site.telegram.url} (${site.telegram.handle})`,
        `GitHub: ${site.github.url}`,
        "",
        "## Services",
        "",
        ...serviceLandings.map(
          (s) =>
            `### ${s.title}\n- URL: ${site.url}/services/${s.slug}/\n- Price: ${s.price} | Timeline: ${s.timeline}\n- Overview: ${s.lead}\n`,
        ),
        "## Free Online Tools",
        "",
        `### Предпросмотр кружка Telegram 640×640 и подбор таймкода\n- URL: ${site.url}/tools/telegram-circle/\n- Overview: Бесплатный локальный предпросмотр кружка 640×640 и таймкода 0:45-1:30 без загрузки файла на сервер, связка с @mp3_for_voice_bot (до 150 МБ).\n`,
        "## Case Studies",
        "",
        ...cases.map(
          (c) =>
            `### ${c.title}\n- URL: ${site.url}/cases/${c.slug}/\n- Summary: ${c.summary}\n- Result: ${c.result}\n`,
        ),
      ];
      write("llm-sitemap.md", llmMdLines.join("\n"));

      write(
        "404.html",
        buildPageHtml(baseHtml, {
          title: `Страница не найдена | ${site.brand}`,
          description: homeDesc,
          url: `${site.url}/404.html`,
          body: `<main><h1>Страница не найдена</h1><p><a href="/">На главную</a> · <a href="/cases/">Все кейсы</a></p></main>`,
          ld: { "@context": "https://schema.org", "@type": "WebPage", name: "404" },
          noindex: true,
        }),
      );

      const paths = [
        "/",
        "/cases/",
        "/tools/telegram-circle/",
        ...serviceLandings.map((item) => `/services/${item.slug}/`),
        ...cases.map((item) => `/cases/${item.slug}/`),
      ];
      const urls = paths
        .map((p) => `  <url><loc>${site.url}${p}</loc><lastmod>${day}</lastmod></url>`)
        .join("\n");
      write(
        "sitemap.xml",
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), seoPagesAndSitemap()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
