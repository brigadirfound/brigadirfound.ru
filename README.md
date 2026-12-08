# brigadirfound.ru

Личный сайт-портфолио Максима Бригадира: сайты под ключ, Telegram-боты, веб-приложения, AI-контент, монтаж и техническая поддержка онлайн-школ на GetCourse.

**Сайт:** https://brigadirfound.ru  
**Telegram:** [@brigadirfound](https://t.me/brigadirfound)

## Стек

- Vite 5, React 18, TypeScript
- Tailwind CSS, shadcn/ui, Framer Motion
- Локальные вариативные шрифты (`Unbounded`, `Manrope`, `JetBrains Mono`)
- Статический SEO-пререндеринг всех маршрутов (`/`, `/cases/`, `/cases/:slug/`), генерация `sitemap.xml`, `404.html` и JSON-LD при сборке
- Автоматическая публикация на GitHub Pages через GitHub Actions

## Локальный запуск

```bash
npm ci
npm run dev
```

## Сборка и проверка

```bash
npm run lint
npm run build
```
