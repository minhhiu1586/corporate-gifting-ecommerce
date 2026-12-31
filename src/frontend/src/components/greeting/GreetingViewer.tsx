"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ExternalLink,
  Gift,
  MailOpen,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api-client";
import { recordGreetingScan } from "@/services/design-service";
import type { GreetingDetailResponse } from "@/types/design";

export interface GreetingViewerProps {
  greeting: GreetingDetailResponse;
  code: string;
}

type VideoPresentation =
  | { kind: "iframe"; embedUrl: string; providerLabel: string }
  | { kind: "video"; directUrl: string }
  | { kind: "external"; url: string };

function detectDeviceType(): "MOBILE" | "TABLET" | "DESKTOP" {
  if (typeof navigator === "undefined") {
    return "DESKTOP";
  }
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return "TABLET";
  }
  if (
    /mobi|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(ua)
  ) {
    return "MOBILE";
  }
  if (typeof window !== "undefined" && window.innerWidth <= 640) {
    return "MOBILE";
  }
  if (typeof window !== "undefined" && window.innerWidth <= 1024) {
    return "TABLET";
  }
  return "DESKTOP";
}

function parseSafeHttpsUrl(raw: string | null | undefined): URL | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://")) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname.length > 0
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (host === "youtube.com" || host === "m.youtube.com") {
    if (url.pathname === "/watch") {
      candidate = url.searchParams.get("v");
    } else if (
      url.pathname.startsWith("/embed/") ||
      url.pathname.startsWith("/shorts/")
    ) {
      candidate = url.pathname.split("/").filter(Boolean)[1] ?? null;
    }
  }

  if (candidate && /^[a-zA-Z0-9_-]{6,20}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

function extractVimeoVideoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  let candidate: string | null = null;

  if (host === "vimeo.com") {
    candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (host === "player.vimeo.com" && url.pathname.startsWith("/video/")) {
    candidate = url.pathname.split("/").filter(Boolean)[1] ?? null;
  }

  if (candidate && /^\d{4,15}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

function resolveVideoPresentation(
  rawUrl: string | null
): VideoPresentation | null {
  const parsed = parseSafeHttpsUrl(rawUrl);
  if (!parsed) {
    return null;
  }

  const youtubeId = extractYouTubeVideoId(parsed);
  if (youtubeId) {
    return {
      kind: "iframe",
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?rel=0`,
      providerLabel: "YouTube",
    };
  }

  const vimeoId = extractVimeoVideoId(parsed);
  if (vimeoId) {
    return {
      kind: "iframe",
      embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(vimeoId)}`,
      providerLabel: "Vimeo",
    };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  if (lowerPath.endsWith(".mp4") || lowerPath.endsWith(".webm")) {
    return {
      kind: "video",
      directUrl: parsed.toString(),
    };
  }

  return {
    kind: "external",
    url: parsed.toString(),
  };
}

export function GreetingViewer({ greeting, code }: GreetingViewerProps) {
  const hasRecordedScanRef = useRef<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isOpened, setIsOpened] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [cardImageBroken, setCardImageBroken] = useState<boolean>(false);

  const safeMusicUrl = useMemo(() => {
    const parsed = parseSafeHttpsUrl(greeting.nhacNenUrl);
    return parsed ? parsed.toString() : null;
  }, [greeting.nhacNenUrl]);

  const videoPresentation = useMemo(
    () => resolveVideoPresentation(greeting.duongDanVideo),
    [greeting.duongDanVideo]
  );

  const cardImageUrl = useMemo(
    () => resolveMediaUrl(greeting.anhThiepUrl),
    [greeting.anhThiepUrl]
  );

  // Ghi nhận lượt quét QR đúng 1 lần duy nhất khi mount (chống StrictMode gọi 2 lần)
  useEffect(() => {
    if (hasRecordedScanRef.current) {
      return;
    }
    hasRecordedScanRef.current = true;

    const userAgent =
      typeof navigator !== "undefined"
        ? navigator.userAgent.slice(0, 255)
        : undefined;

    void recordGreetingScan(code, {
      loaiThietBi: detectDeviceType(),
      userAgent,
    }).catch(() => {
      // Bỏ qua âm thầm mọi lỗi mạng hoặc 429 để vẫn hiển thị trọn vẹn tấm thiệp
    });
  }, [code]);

  const handleOpenEnvelope = useCallback(() => {
    setIsOpened(true);

    if (safeMusicUrl && audioRef.current) {
      audioRef.current.volume = 0.65;
      void audioRef.current
        .play()
        .then(() => {
          setIsPlayingAudio(true);
        })
        .catch(() => {
          setIsPlayingAudio(false);
        });
    }
  }, [safeMusicUrl]);

  const handleToggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !safeMusicUrl) {
      return;
    }

    if (isPlayingAudio) {
      audio.pause();
      setIsPlayingAudio(false);
    } else {
      void audio
        .play()
        .then(() => {
          setIsPlayingAudio(true);
        })
        .catch(() => {
          setIsPlayingAudio(false);
        });
    }
  }, [isPlayingAudio, safeMusicUrl]);

  const recipientLabel = greeting.tenNguoiNhan?.trim() || "Người nhận đặc biệt";
  const senderLabel = greeting.tenNguoiGui?.trim() || null;
  const greetingMessage = greeting.loiChuc?.trim() || null;

  return (
    <div className="relative mx-auto w-full max-w-3xl">
      {safeMusicUrl && (
        <audio
          ref={audioRef}
          src={safeMusicUrl}
          loop
          preload="none"
          onEnded={() => setIsPlayingAudio(false)}
          onPause={() => setIsPlayingAudio(false)}
          onPlay={() => setIsPlayingAudio(true)}
        />
      )}

      {/* Giai đoạn 1: Phong bì chúc mừng trước khi mở */}
      {!isOpened ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-amber-500/35 bg-card/95 p-7 text-center shadow-2xl backdrop-blur-xs sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
            <MailOpen className="h-8 w-8" />
          </div>

          <p className="mt-5 text-xs font-semibold tracking-[0.22em] text-amber-700 uppercase dark:text-amber-300">
            Thiệp chúc mừng điện tử
          </p>

          <h1 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
            Gửi đến: {recipientLabel}
          </h1>

          {senderLabel && (
            <p className="mt-2 text-sm text-muted-foreground">
              Từ:{" "}
              <span className="font-medium text-foreground">{senderLabel}</span>
            </p>
          )}

          <div className="mx-auto my-6 h-px w-24 bg-gradient-to-r from-transparent via-amber-500/60 to-transparent" />

          <p className="text-sm leading-relaxed text-muted-foreground">
            Bạn vừa nhận được một tấm thiệp kèm lời chúc chân thành được gửi kèm
            hộp quà Quà Tặng Việt.
          </p>

          <div className="mt-7">
            <Button
              type="button"
              size="lg"
              onClick={handleOpenEnvelope}
              className="h-11 rounded-full px-7 text-sm font-semibold shadow-md"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Mở thiệp chúc mừng
            </Button>
          </div>
        </div>
      ) : (
        /* Giai đoạn 2: Nội dung thiệp sau khi mở */
        <article className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-card/95 shadow-2xl backdrop-blur-xs">
          {/* Nút bật/tắt nhạc nền ở góc trên phải */}
          {safeMusicUrl && (
            <div className="absolute top-4 right-4 z-10">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleToggleAudio}
                className="h-8 rounded-full px-3 text-xs shadow-sm"
                aria-label={
                  isPlayingAudio ? "Tắt nhạc nền thiệp" : "Bật nhạc nền thiệp"
                }
              >
                {isPlayingAudio ? (
                  <>
                    <Volume2 className="mr-1.5 h-3.5 w-3.5 text-primary" />
                    Đang phát nhạc
                  </>
                ) : (
                  <>
                    <VolumeX className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                    Bật nhạc nền
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Ảnh thiệp độ nét cao */}
          {cardImageUrl && !cardImageBroken ? (
            <div className="border-b border-border bg-muted/30 p-3 sm:p-5">
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cardImageUrl}
                  alt={`Thiệp chúc mừng gửi ${recipientLabel}`}
                  className="block aspect-[16/10] w-full object-contain"
                  onError={() => setCardImageBroken(true)}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 border-b border-border bg-amber-500/10 px-6 py-8 text-amber-800 dark:text-amber-300">
              <Gift className="h-6 w-6" />
              <span className="text-base font-semibold">
                Thiệp chúc mừng Quà Tặng Việt
              </span>
            </div>
          )}

          {/* Phần lời chúc và video */}
          <div className="space-y-6 p-6 sm:p-9">
            <div className="space-y-1 border-b border-border/70 pb-4">
              <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase dark:text-amber-300">
                Gửi đến
              </p>
              <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                {recipientLabel}
              </h1>
              {senderLabel && (
                <p className="pt-1 text-sm text-muted-foreground">
                  Từ:{" "}
                  <span className="font-semibold text-foreground">
                    {senderLabel}
                  </span>
                </p>
              )}
            </div>

            {greetingMessage && (
              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5 sm:p-6">
                <p className="whitespace-pre-line text-base leading-relaxed text-foreground">
                  {greetingMessage}
                </p>
              </div>
            )}

            {videoPresentation && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Play className="h-4 w-4 text-primary" />
                  <span>Video lời chúc đính kèm</span>
                </div>

                {videoPresentation.kind === "iframe" && (
                  <div className="overflow-hidden rounded-2xl border border-border bg-black shadow-sm">
                    <iframe
                      src={videoPresentation.embedUrl}
                      title={`Video lời chúc từ ${videoPresentation.providerLabel}`}
                      className="aspect-video w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                )}

                {videoPresentation.kind === "video" && (
                  <div className="overflow-hidden rounded-2xl border border-border bg-black shadow-sm">
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={videoPresentation.directUrl}
                      className="aspect-video w-full"
                    />
                  </div>
                )}

                {videoPresentation.kind === "external" && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
                    <p className="text-sm text-muted-foreground">
                      Người gửi đã đính kèm một liên kết video bên ngoài.
                    </p>
                    <a
                      href={videoPresentation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({
                        variant: "default",
                        size: "sm",
                      })}
                    >
                      <ExternalLink className="mr-1.5 h-4 w-4" />
                      Mở video lời chúc
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}