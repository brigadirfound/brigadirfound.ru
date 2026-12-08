import { useEffect } from "react";
import { site } from "@/content/site";

const DEFAULT_TITLE = `${site.brand}: AI-продукты, Telegram-боты, сайты и AI-контент`;
const DEFAULT_DESCRIPTION =
  "Сайты под ключ, Telegram-боты с оплатами, LLM-автоматизация, браузерные игры, AI-видео и онлайн-школы на GetCourse. В веб-разработке с 2016 года.";

/** Заголовок вкладки и описание страницы. */
export function usePageMeta(title?: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${site.brand}` : DEFAULT_TITLE;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description ?? DEFAULT_DESCRIPTION);
  }, [title, description]);
}
