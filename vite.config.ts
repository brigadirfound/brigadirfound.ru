import fs from "fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { cases, categoryLabels, featuredCases, type CaseStudy } from "./src/content/cases";
import { about, faq, hero, processSteps, services, site } from "./src/content/site";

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
          .join("")}</ul></article>`,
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
    .map((f) => `<li><strong>${esc(f.value)}</strong> — ${esc(f.label)}</li>`)
    .join("");

  return `<main>
<header><nav><a href="/">${esc(site.brand)}</a> <a href="/cases/">Все кейсы</a> <a href="${esc(site.telegram.url)}">Telegram ${esc(site.telegram.handle)}</a></nav></header>
<section><h1>${esc(hero.staticLead)} ${esc(hero.titleTail)}</h1><p>${esc(hero.lead)}</p></section>
<section id="services"><h2>Услуги и цены</h2>${servicesHtml}</section>
<section id="cases"><h2>Избранные кейсы</h2>${casesHtml}<p><a href="/cases/">Смотреть все ${cases.length} кейсов</a></p></section>
<section id="process"><h2>Как работаю</h2><ol>${stepsHtml}</ol></section>
<section id="about"><h2>${esc(about.title)}</h2>${aboutHtml}<ul>${factsHtml}</ul></section>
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
<h1>Кейсы и проекты — ${esc(site.brand)}</h1>
<p>Сайты под ключ, Telegram-боты, AI-контент, монтаж и техподдержка онлайн-школ на GetCourse.</p>
${listHtml}
<footer><p>Обсудить задачу: <a href="${esc(site.telegram.url)}">${esc(site.telegram.handle)}</a> · <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p></footer>
</main>`;
}

function renderCaseBody(c: CaseStudy): string {
  const doneHtml = c.done.map((d) => `<li>${esc(d)}</li>`).join("");
  const brandsHtml = c.brands?.length ? `<p>Бренды: ${esc(c.brands.join(", "))}.</p>` : "";
  const metricHtml = c.metric ? `<p><strong>${esc(c.metric.value)}</strong> — ${esc(c.metric.label)}</p>` : "";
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
${metricHtml}${brandsHtml}
<h2>Задача</h2><p>${esc(c.task)}</p>
<h2>Что сделано</h2><ul>${doneHtml}</ul>
<h2>Результат</h2><p>${esc(c.result)}</p>
<p>Теги: ${esc(c.tags.join(", "))}</p>
</article>
<section><h2>Другие кейсы</h2><ul>${others}</ul><p><a href="/cases/">Все кейсы</a> · <a href="${esc(site.telegram.url)}">Написать в Telegram ${esc(site.telegram.handle)}</a></p></section>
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
        sameAs: [site.telegram.url],
        address: { "@type": "PostalAddress", addressLocality: site.location, addressCountry: "RU" },
        jobTitle: "Разработчик сайтов, Telegram-ботов и AI-контента",
      };

      const homeTitle = "Макс Бригадир — сайты, боты и AI-контент на скорости нейросетей";
      const homeDesc =
        "Делаю сайты, приложения, игры, Telegram-ботов, AI-контент и монтаж под ключ. В разработке с 2016 года. Сайты — от 15 000 ₽, контент и монтаж — от 1 000 ₽.";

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
          title: `Кейсы: сайты, Telegram-боты, AI-контент и GetCourse | ${site.brand}`,
          description:
            "Портфолио Макса Бригадира: сайты под ключ, Telegram-боты на нейросетях, креативы для Яндекса и Okko, AI-видео и техподдержка онлайн-школ на GetCourse.",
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

      for (const c of cases) {
        const url = `${site.url}/cases/${c.slug}/`;
        const desc = `${c.summary} ${c.result}`.slice(0, 160);
        write(
          `cases/${c.slug}/index.html`,
          buildPageHtml(baseHtml, {
            title: `${c.title} | ${site.brand}`,
            description: desc,
            url,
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
              ],
            },
          }),
        );
      }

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

      const paths = ["/", "/cases/", ...cases.map((item) => `/cases/${item.slug}/`)];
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
