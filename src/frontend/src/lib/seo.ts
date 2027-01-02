const RAW_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const SITE_URL = RAW_SITE_URL.replace(/\/+$/, "");
export const SITE_NAME = "Quà Tặng Việt";
export const HOME_TITLE = "Quà Tặng Việt | Hộp quà cho cá nhân và doanh nghiệp";
export const DEFAULT_SITE_DESCRIPTION =
  "Dù mỗi người ở một nơi, bạn vẫn có thể đặt quà chỉ một lần. Chúng mình sẽ gửi từng hộp quà kèm lời chúc bạn viết riêng cho người nhận.";

export function absoluteUrl(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) {
    return SITE_URL;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const prefixed = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${SITE_URL}${prefixed}`;
}

export function buildCanonical(path: string): string {
  return absoluteUrl(path);
}

export function resolveOgImageUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl) {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return absoluteUrl(trimmed);
  }
  return null;
}

export function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}