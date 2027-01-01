import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Film, Music, Pause, Play, Scissors, ShieldCheck, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { usePageMeta } from "@/hooks/usePageMeta";

const BOT_URL = "https://t.me/mp3_for_voice_bot";

function fmtSec(sec: number): string {
  const t = Math.max(0, Math.round(sec));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export default function TelegramCircleTool() {
  usePageMeta(
    "Сделать кружок для Telegram и MP3 в голосовое онлайн (640×640 + таймкод)",
    "Бесплатный локальный предпросмотр кружка Telegram 640×640 и подбор таймкода 0:45-1:30 прямо в браузере (0 загрузок на сервер). Конвертация до 150 МБ в @mp3_for_voice_bot.",
  );

  const [fileInfo, setFileInfo] = useState<{ name: string; sizeMb: number; kind: "video" | "audio"; url: string } | null>(null);
  const [duration, setDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (fileInfo?.url) URL.revokeObjectURL(fileInfo.url);
    };
  }, [fileInfo?.url]);

  const loadFile = (file: File | undefined) => {
    if (!file) return;
    if (fileInfo?.url) URL.revokeObjectURL(fileInfo.url);
    const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|mkv|m4v)$/i.test(file.name);
    const url = URL.createObjectURL(file);
    setPlaying(false);
    setDuration(0);
    setStartSec(0);
    setEndSec(60);
    setFileInfo({
      name: file.name,
      sizeMb: +(file.size / (1024 * 1024)).toFixed(1),
      kind: isVideo ? "video" : "audio",
      url,
    });
  };

  const onLoadedMeta = () => {
    const el = mediaRef.current;
    if (!el || !isFinite(el.duration)) return;
    const d = Math.max(1, Math.floor(el.duration));
    setDuration(d);
    setStartSec(0);
    setEndSec(fileInfo?.kind === "video" ? Math.min(60, d) : d);
  };

  const onTimeUpdate = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (endSec > startSec && el.currentTime >= endSec) {
      el.pause();
      el.currentTime = startSec;
      setPlaying(false);
    }
  };

  const togglePlay = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      if (el.currentTime < startSec || el.currentTime >= endSec) {
        el.currentTime = startSec;
      }
      el.play().then(() => setPlaying(true)).catch(() => {});
    }
  };

  const handleStartChange = (val: number) => {
    const nextStart = Math.min(val, Math.max(0, duration - 1));
    setStartSec(nextStart);
    if (endSec <= nextStart) {
      setEndSec(Math.min(duration, nextStart + (fileInfo?.kind === "video" ? 60 : 30)));
    } else if (fileInfo?.kind === "video" && endSec - nextStart > 60) {
      setEndSec(Math.min(duration, nextStart + 60));
    }
    if (mediaRef.current) mediaRef.current.currentTime = nextStart;
  };

  const handleEndChange = (val: number) => {
    let nextEnd = Math.max(val, startSec + 1);
    if (fileInfo?.kind === "video" && nextEnd - startSec > 60) {
      nextEnd = startSec + 60;
    }
    setEndSec(Math.min(duration, nextEnd));
  };

  const timecodeStr = `${fmtSec(startSec)}-${fmtSec(endSec)}`;
  const clipLen = Math.max(0, Math.round(endSec - startSec));

  const copyTimecode = () => {
    navigator.clipboard?.writeText(timecodeStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
      <nav className="mb-6 flex items-center gap-2 text-xs text-white/50">
        <Link to="/" className="hover:text-white">Главная</Link>
        <span>/</span>
        <Link to="/cases/mp3-to-voice-bot/" className="hover:text-white">@mp3_for_voice_bot</Link>
        <span>/</span>
        <span className="text-white/80">Предпросмотр кружка и таймкод</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8FF00]/30 bg-[#C8FF00]/10 px-3 py-1 text-xs font-medium text-[#C8FF00]">
          <ShieldCheck className="h-3.5 w-3.5" /> 100% локально в браузере · 0 загрузок на сервер
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
          Кружки 640×640 · Голосовые с волной · До 150 МБ
        </span>
      </div>

      <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
        Кружок для Telegram и MP3 в голосовое<span className="text-[#C8FF00]">.</span>
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
        Проверь прямо в браузере, как видео обрежется в квадратный кружок 640×640, и подбери точный таймкод нужного
        фрагмента или припева (например <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#C8FF00]">0:45-1:30</code>).
        Затем отправь файл с этой подписью в бесплатного бота{" "}
        <a href={BOT_URL} target="_blank" rel="noopener noreferrer" className="text-[#C8FF00] underline-offset-4 hover:underline">
          @mp3_for_voice_bot
        </a>{" "}
        (принимает до 150 МБ без сжатия).
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); loadFile(e.dataTransfer.files?.[0]); }}
            className={`rounded-2xl border p-6 transition ${
              dragOver ? "border-[#C8FF00] bg-[#C8FF00]/10" : "border-white/10 bg-white/[0.03]"
            }`}
          >
            {!fileInfo ? (
              <label className="flex cursor-pointer flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C8FF00]/15 text-[#C8FF00]">
                  <Upload className="h-6 w-6" />
                </div>
                <div className="text-base font-semibold text-white">Перетащи видео (MP4/MOV) или аудио (MP3/WAV)</div>
                <div className="mt-1 text-sm text-white/55">Файл открывается локально в браузере и никуда не отправляется</div>
                <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#C8FF00] px-5 py-2.5 text-sm font-semibold text-black">
                  Выбрать файл с устройства
                </span>
                <input
                  type="file"
                  accept="video/*,audio/*,.mp3,.wav,.flac,.m4a,.ogg,.mp4,.mov,.webm"
                  className="hidden"
                  onChange={(e) => loadFile(e.target.files?.[0])}
                />
              </label>
            ) : (
              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 truncate">
                    {fileInfo.kind === "video" ? (
                      <Film className="h-4 w-4 shrink-0 text-[#C8FF00]" />
                    ) : (
                      <Music className="h-4 w-4 shrink-0 text-[#C8FF00]" />
                    )}
                    <span className="truncate text-sm font-medium text-white">{fileInfo.name}</span>
                    <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/75">
                      {fileInfo.sizeMb} МБ
                    </span>
                  </div>
                  <label className="shrink-0 cursor-pointer text-xs text-[#C8FF00] hover:underline">
                    Другой файл
                    <input
                      type="file"
                      accept="video/*,audio/*,.mp3,.wav,.flac,.m4a,.ogg,.mp4,.mov,.webm"
                      className="hidden"
                      onChange={(e) => loadFile(e.target.files?.[0])}
                    />
                  </label>
                </div>

                {fileInfo.kind === "video" ? (
                  <div className="flex flex-col items-center py-3">
                    <div className="relative h-64 w-64 overflow-hidden rounded-full border-2 border-[#C8FF00]/60 bg-black shadow-[0_0_50px_rgba(200,255,0,0.14)] sm:h-72 sm:w-72">
                      <video
                        ref={(el) => { mediaRef.current = el; }}
                        src={fileInfo.url}
                        onLoadedMetadata={onLoadedMeta}
                        onTimeUpdate={onTimeUpdate}
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-3 text-xs text-white/55">
                      Точный кроп по центру 640×640, как в кружке Telegram
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-white/10 bg-black/40 p-5">
                    <audio
                      ref={(el) => { mediaRef.current = el; }}
                      src={fileInfo.url}
                      onLoadedMetadata={onLoadedMeta}
                      onTimeUpdate={onTimeUpdate}
                      controls
                      className="w-full"
                    />
                    <p className="mt-3 text-xs text-white/55">
                      Бот перекодирует трек в mono 48 kHz Opus, поэтому в Telegram отобразится живая звуковая волна даже на длинных записях.
                    </p>
                  </div>
                )}

                {duration > 0 && (
                  <div className="mt-5 space-y-4 rounded-xl border border-white/10 bg-black/30 p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white">
                        <Scissors className="h-4 w-4 text-[#C8FF00]" /> Фрагмент: {fmtSec(startSec)} – {fmtSec(endSec)} ({clipLen} сек)
                      </span>
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                      >
                        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {playing ? "Пауза" : "Прослушать отрезок"}
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs text-white/60">
                        Начало: <b className="text-white">{fmtSec(startSec)}</b>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, duration - 1)}
                          value={startSec}
                          onChange={(e) => handleStartChange(Number(e.target.value))}
                          className="mt-1.5 w-full accent-[#C8FF00]"
                        />
                      </label>
                      <label className="block text-xs text-white/60">
                        Конец{fileInfo.kind === "video" ? " (до 60 сек для кружка)" : ""}: <b className="text-white">{fmtSec(endSec)}</b>
                        <input
                          type="range"
                          min={Math.min(duration, startSec + 1)}
                          max={duration}
                          value={endSec}
                          onChange={(e) => handleEndChange(Number(e.target.value))}
                          className="mt-1.5 w-full accent-[#C8FF00]"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6 lg:col-span-5">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-[#C8FF00]">Шаг 2 · Конвертация в Telegram</div>
            <h2 className="mt-2 font-display text-xl font-bold text-white">Отправь файл в @mp3_for_voice_bot</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              Бот работает на собственном Local Bot API Server, поэтому принимает файлы до <b>150 МБ</b> (вместо
              стандартного лимита Telegram 20 МБ), не вешает рекламных подписей на кружки и сразу удаляет файлы после отправки.
            </p>

            {fileInfo && fileInfo.sizeMb > 20 && (
              <div className="mt-4 rounded-xl border border-[#C8FF00]/30 bg-[#C8FF00]/10 p-3 text-xs text-[#C8FF00]">
                Твой файл весит <b>{fileInfo.sizeMb} МБ</b>. Обычные боты его отклонят из-за лимита 20 МБ, а @mp3_for_voice_bot примет целиком (до 150 МБ).
              </div>
            )}

            <div className="mt-5 rounded-xl border border-white/10 bg-black/40 p-4">
              <div className="text-xs text-white/55">Подпись к файлу для обрезки в боте:</div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <code className="font-mono text-base font-semibold text-[#C8FF00]">{timecodeStr}</code>
                <button
                  type="button"
                  onClick={copyTimecode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#C8FF00]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Скопировано" : "Скопировать"}
                </button>
              </div>
            </div>

            <ol className="mt-5 space-y-2 text-sm text-white/70">
              <li>1. Скопируй таймкод <b>{timecodeStr}</b> выше (или не указывай, если нужен файл целиком).</li>
              <li>2. Открой <b>@mp3_for_voice_bot</b> и отправь видео или аудио с этим таймкодом в подписи.</li>
              <li>3. Через пару секунд получишь чистый кружок 640×640 или голосовое с живой волной.</li>
            </ol>
          </div>

          <a
            href={BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C8FF00] px-6 py-3.5 text-sm font-bold text-black transition hover:brightness-110"
          >
            Открыть @mp3_for_voice_bot <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <section className="mt-16 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <h3 className="text-base font-semibold text-white">Живая волна на длинных войсах</h3>
          <p className="mt-2 text-sm text-white/65">
            Многие конвертеры отдают плоскую полосу на треках длиннее 2 минут. Мы кодируем в честный mono 48 kHz Opus и передаём точную длительность.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <h3 className="text-base font-semibold text-white">Обход лимита 20 МБ</h3>
          <p className="mt-2 text-sm text-white/65">
            Стандартный Telegram Bot API режет файлы на 20 МБ. Наш бот работает через локальный сервер и принимает до 150 МБ одним файлом.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <h3 className="text-base font-semibold text-white">4 формата в одном боте</h3>
          <p className="mt-2 text-sm text-white/65">
            MP3/WAV/FLAC в голосовое, видео в кружок 640×640 или звук, чужое голосовое в MP3 и кружок обратно в обычное видео MP4.
          </p>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="font-display text-lg font-bold text-white">Как сделан этот инструмент и бот</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          Веб-предпросмотр работает целиком на стороне браузера без загрузки файлов, а серверная часть описана в{" "}
          <Link to="/cases/mp3-to-voice-bot/" className="text-[#C8FF00] underline-offset-4 hover:underline">
            техническом кейсе @mp3_for_voice_bot
          </Link>{" "}
          (Python, aiogram 3, FFmpeg и Local Bot API Server). Если вам нужна{" "}
          <Link to="/services/telegram-bots/" className="text-[#C8FF00] underline-offset-4 hover:underline">
            разработка Телеграм бота на заказ под ключ
          </Link>{" "}
          (с оплатами, LLM или обработкой медиа свыше 20 МБ) или{" "}
          <Link to="/cases/ai-video-production/" className="text-[#C8FF00] underline-offset-4 hover:underline">
            AI видео под ключ для рекламы и Shorts
          </Link>
          , напишите в Telegram{" "}
          <a href="https://t.me/brigadirfound" target="_blank" rel="noopener noreferrer" className="text-[#C8FF00] underline-offset-4 hover:underline">
            @brigadirfound
          </a>.
        </p>
      </section>
    </div>
  );
}
