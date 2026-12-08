# brigadirfound.ru

Личный сайт-портфолио и страницы услуг Максима Бригадира: AI-продукты, Telegram-боты, LLM-автоматизация, сайты под ключ, браузерные игры, AI-контент и GetCourse.

![brigadirfound.ru](docs/preview.png)

**Сайт:** https://brigadirfound.ru  
**Игры:** https://brigadirfound.github.io/games/  
**Telegram:** [@brigadirfound](https://t.me/brigadirfound)

## Стек

- Vite 5, React 18, TypeScript, Tailwind CSS
- Интерактивная 3D-сцена на Three.js (`MeshPhysicalMaterial` Liquid Glass, процедурная студийная environment-карта, ACESFilmicToneMapping)
- Локальные вариативные шрифты (`Unbounded`, `Manrope`, `JetBrains Mono`)
- Статический SEO-пререндеринг всех 19 маршрутов (`/`, `/cases/`, 5 `/services/:slug/`, 12 `/cases/:slug/`), генерация `sitemap.xml`, `404.html` и JSON-LD при сборке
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
