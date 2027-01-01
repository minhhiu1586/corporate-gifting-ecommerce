import { ApiClientError, apiRequest } from "@/lib/api-client";
import type {
  EventTrackRequest,
  EventTrackResponse,
  TrackingDeviceType,
  TrackingEventType,
} from "@/types/tracking";

const SESSION_STORAGE_KEY = "qtv_tracking_session";
const TRACKED_PURCHASES_KEY = "qtv_tracked_purchases";

const SESSION_TTL_MS = 30 * 60 * 1000;
const RATE_LIMIT_PAUSE_MS = 60 * 1000;
const DEDUP_WINDOW_MS = 1500;
const MAX_PATH_LENGTH = 255;

const SESSION_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const ALPHANUM_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

interface TrackingSessionState {
  maPhien: string;
  userId: number | null;
  utmSource: string;
  utmMedium: string | null;
  utmCampaign: string | null;
  loaiThietBi: TrackingDeviceType;
  lastActiveAt: number;
}

let memorySession: TrackingSessionState | null = null;
let eventQueue: Promise<void> = Promise.resolve();
let rateLimitedUntil = 0;

const recentEventsMap = new Map<string, number>();
const pendingPurchaseIds = new Set<number>();
const memoryTrackedPurchaseIds = new Set<number>();

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidDeviceType(value: unknown): value is TrackingDeviceType {
  return value === "desktop" || value === "mobile" || value === "tablet";
}

function generateSessionId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    const uuid = crypto.randomUUID();
    if (SESSION_ID_REGEX.test(uuid)) {
      return uuid;
    }
  }

  const timestampPart = Date.now().toString(36);
  const randomChars: string[] = [];

  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      randomChars.push(ALPHANUM_CHARS[byte % ALPHANUM_CHARS.length]);
    }
  } else {
    for (let i = 0; i < 20; i += 1) {
      const idx = Math.floor(Math.random() * ALPHANUM_CHARS.length);
      randomChars.push(ALPHANUM_CHARS[idx]);
    }
  }

  return `s_${timestampPart}_${randomChars.join("")}`.slice(0, 64);
}

function normalizeUtmParam(
  rawValue: string | null,
  maxLength: number,
  toLowerCase: boolean
): string | null {
  if (!rawValue) {
    return null;
  }

  const filtered = rawValue
    .trim()
    .replace(/[^A-Za-z0-9 ._-]/g, "")
    .trim();

  if (filtered.length === 0) {
    return null;
  }

  const truncated = filtered.slice(0, maxLength).trim();
  if (truncated.length === 0) {
    return null;
  }

  return toLowerCase ? truncated.toLowerCase() : truncated;
}

function extractFirstTouchUtm(): {
  utmSource: string;
  utmMedium: string | null;
  utmCampaign: string | null;
} {
  if (!isBrowser()) {
    return {
      utmSource: "direct",
      utmMedium: null,
      utmCampaign: null,
    };
  }

  const searchParams = new URLSearchParams(window.location.search);
  const utmSource =
    normalizeUtmParam(searchParams.get("utm_source"), 50, true) ?? "direct";
  const utmMedium = normalizeUtmParam(searchParams.get("utm_medium"), 50, true);
  const utmCampaign = normalizeUtmParam(
    searchParams.get("utm_campaign"),
    80,
    false
  );

  return {
    utmSource,
    utmMedium,
    utmCampaign,
  };
}

function detectDeviceType(): TrackingDeviceType {
  if (!isBrowser()) {
    return "desktop";
  }

  const ua =
    typeof navigator !== "undefined" && typeof navigator.userAgent === "string"
      ? navigator.userAgent
      : "";
  const maxTouchPoints =
    typeof navigator !== "undefined" &&
    typeof navigator.maxTouchPoints === "number"
      ? navigator.maxTouchPoints
      : 0;
  const platform =
    typeof navigator !== "undefined" && typeof navigator.platform === "string"
      ? navigator.platform
      : "";

  if (
    /ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  ) {
    return "tablet";
  }

  if (
    /mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini|windows phone/i.test(
      ua
    )
  ) {
    return "mobile";
  }

  const width = window.innerWidth;
  if (width > 0 && width < 768) {
    return "mobile";
  }
  if (width >= 768 && width < 1024) {
    return "tablet";
  }

  return "desktop";
}

function parseSessionState(raw: string | null): TrackingSessionState | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObjectRecord(parsed)) {
      return null;
    }

    const maPhien = parsed.maPhien;
    const userId = parsed.userId;
    const utmSource = parsed.utmSource;
    const utmMedium = parsed.utmMedium;
    const utmCampaign = parsed.utmCampaign;
    const loaiThietBi = parsed.loaiThietBi;
    const lastActiveAt = parsed.lastActiveAt;

    if (
      typeof maPhien !== "string" ||
      !SESSION_ID_REGEX.test(maPhien) ||
      !(userId === null || (typeof userId === "number" && Number.isFinite(userId))) ||
      typeof utmSource !== "string" ||
      utmSource.length === 0 ||
      !(utmMedium === null || typeof utmMedium === "string") ||
      !(utmCampaign === null || typeof utmCampaign === "string") ||
      !isValidDeviceType(loaiThietBi) ||
      typeof lastActiveAt !== "number" ||
      !Number.isFinite(lastActiveAt)
    ) {
      return null;
    }

    return {
      maPhien,
      userId,
      utmSource,
      utmMedium,
      utmCampaign,
      loaiThietBi,
      lastActiveAt,
    };
  } catch {
    return null;
  }
}

function readStoredSession(): TrackingSessionState | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    const parsed = parseSessionState(raw);
    if (parsed) {
      memorySession = parsed;
      return parsed;
    }
  } catch {
    // Bỏ qua lỗi quyền truy cập sessionStorage (Private Mode / iframe)
  }

  return memorySession;
}

function writeStoredSession(session: TrackingSessionState): void {
  memorySession = session;

  if (!isBrowser()) {
    return;
  }

  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Fallback lưu trong memorySession
  }
}

function createFreshSession(userId: number | null): TrackingSessionState {
  const firstTouchUtm = extractFirstTouchUtm();
  const session: TrackingSessionState = {
    maPhien: generateSessionId(),
    userId,
    utmSource: firstTouchUtm.utmSource,
    utmMedium: firstTouchUtm.utmMedium,
    utmCampaign: firstTouchUtm.utmCampaign,
    loaiThietBi: detectDeviceType(),
    lastActiveAt: Date.now(),
  };

  writeStoredSession(session);
  return session;
}

function getActiveSession(touchActivity = true): TrackingSessionState | null {
  if (!isBrowser()) {
    return null;
  }

  const now = Date.now();
  const existing = readStoredSession();

  if (!existing || now - existing.lastActiveAt > SESSION_TTL_MS) {
    return createFreshSession(existing ? existing.userId : null);
  }

  if (touchActivity) {
    const updated: TrackingSessionState = {
      ...existing,
      lastActiveAt: now,
    };
    writeStoredSession(updated);
    return updated;
  }

  return existing;
}

function normalizeUserId(userId: number | null): number | null {
  if (typeof userId === "number" && Number.isFinite(userId) && userId > 0) {
    return Math.floor(userId);
  }
  return null;
}

export function resetTrackingSession(userId: number | null = null): void {
  if (!isBrowser()) {
    return;
  }

  recentEventsMap.clear();
  createFreshSession(normalizeUserId(userId));
}

export function syncTrackingUser(userId: number | null): void {
  if (!isBrowser()) {
    return;
  }

  const nextUserId = normalizeUserId(userId);
  const now = Date.now();
  const existing = readStoredSession();

  if (!existing || now - existing.lastActiveAt > SESSION_TTL_MS) {
    createFreshSession(nextUserId);
    return;
  }

  if (existing.userId === nextUserId) {
    return;
  }

  // Guest (null) -> Đăng nhập (userId): giữ nguyên maPhien & UTM đầu phiên
  if (existing.userId === null && nextUserId !== null) {
    writeStoredSession({
      ...existing,
      userId: nextUserId,
      lastActiveAt: now,
    });
    return;
  }

  // Đang đăng nhập (A) -> Đăng xuất (null) hoặc đổi tài khoản (B): tạo phiên sạch mới
  resetTrackingSession(nextUserId);
}

export function getTrackingUtmSource(): string | null {
  if (!isBrowser()) {
    return null;
  }

  const session = getActiveSession(false);
  return session ? session.utmSource : null;
}

function normalizePagePath(rawPath?: string): string {
  let candidate =
    typeof rawPath === "string" && rawPath.trim().length > 0
      ? rawPath.trim()
      : isBrowser()
        ? window.location.pathname
        : "/";

  if (/^https?:\/\//i.test(candidate)) {
    try {
      candidate = new URL(candidate).pathname;
    } catch {
      candidate = "/";
    }
  }

  const queryIndex = candidate.indexOf("?");
  if (queryIndex !== -1) {
    candidate = candidate.slice(0, queryIndex);
  }

  const hashIndex = candidate.indexOf("#");
  if (hashIndex !== -1) {
    candidate = candidate.slice(0, hashIndex);
  }

  candidate = candidate.trim();
  if (candidate.length === 0) {
    return "/";
  }

  if (!candidate.startsWith("/")) {
    candidate = `/${candidate}`;
  }

  return candidate.slice(0, MAX_PATH_LENGTH);
}

function isDuplicateEvent(
  eventType: TrackingEventType,
  duongDanTrang: string,
  maDoiTuong?: number
): boolean {
  const now = Date.now();
  const key = `${eventType}|${duongDanTrang}|${maDoiTuong ?? "null"}`;
  const lastTrackedAt = recentEventsMap.get(key);

  if (lastTrackedAt !== undefined && now - lastTrackedAt < DEDUP_WINDOW_MS) {
    return true;
  }

  recentEventsMap.set(key, now);

  if (recentEventsMap.size > 60) {
    for (const [entryKey, timestamp] of recentEventsMap.entries()) {
      if (now - timestamp >= DEDUP_WINDOW_MS) {
        recentEventsMap.delete(entryKey);
      }
    }
  }

  return false;
}

function readTrackedPurchaseIds(): Set<number> {
  const result = new Set<number>(memoryTrackedPurchaseIds);

  if (!isBrowser()) {
    return result;
  }

  try {
    const raw = window.sessionStorage.getItem(TRACKED_PURCHASES_KEY);
    if (!raw) {
      return result;
    }

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === "number" && Number.isInteger(item) && item > 0) {
          result.add(item);
          memoryTrackedPurchaseIds.add(item);
        }
      }
    }
  } catch {
    // Bỏ qua lỗi đọc sessionStorage
  }

  return result;
}

function markPurchaseTracked(orderId: number): void {
  memoryTrackedPurchaseIds.add(orderId);

  if (!isBrowser()) {
    return;
  }

  try {
    const existing = readTrackedPurchaseIds();
    existing.add(orderId);
    window.sessionStorage.setItem(
      TRACKED_PURCHASES_KEY,
      JSON.stringify(Array.from(existing))
    );
  } catch {
    // Fallback lưu trong memoryTrackedPurchaseIds
  }
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

function enqueueTrackingEvent(
  eventType: TrackingEventType,
  pathname?: string,
  objectId?: number,
  callbacks?: {
    onSuccess?: () => void;
    onSettled?: () => void;
  }
): Promise<void> {
  if (!isBrowser()) {
    callbacks?.onSettled?.();
    return Promise.resolve();
  }

  if (Date.now() < rateLimitedUntil) {
    callbacks?.onSettled?.();
    return Promise.resolve();
  }

  const normalizedPath = normalizePagePath(pathname);

  if (isDuplicateEvent(eventType, normalizedPath, objectId)) {
    callbacks?.onSettled?.();
    return Promise.resolve();
  }

  const session = getActiveSession(true);
  if (!session) {
    callbacks?.onSettled?.();
    return Promise.resolve();
  }

  const payload: EventTrackRequest = {
    maPhien: session.maPhien,
    loaiSuKien: eventType,
    duongDanTrang: normalizedPath,
    utmSource: session.utmSource,
    utmMedium: session.utmMedium,
    utmCampaign: session.utmCampaign,
    loaiThietBi: session.loaiThietBi,
  };

  if (objectId !== undefined) {
    payload.maDoiTuong = objectId;
  }

  const task = eventQueue.then(async () => {
    try {
      if (Date.now() < rateLimitedUntil) {
        return;
      }

      const response = await apiRequest<EventTrackResponse>("/events/track", {
        method: "POST",
        body: payload,
        optionalAuth: true,
      });

      if (response.data?.tracked !== false) {
        callbacks?.onSuccess?.();
      }
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 429) {
        rateLimitedUntil = Date.now() + RATE_LIMIT_PAUSE_MS;
      }
      // Bắt trọn mọi lỗi mạng/HTTP để tuyệt đối không làm gián đoạn trải nghiệm mua hàng
    } finally {
      callbacks?.onSettled?.();
    }
  });

  eventQueue = task.catch(() => undefined);
  return task;
}

export function trackPageView(pathname?: string): Promise<void> {
  return enqueueTrackingEvent("page_view", pathname);
}

export function trackProductView(
  productId: number,
  pathname?: string
): Promise<void> {
  if (!isPositiveInteger(productId)) {
    return Promise.resolve();
  }
  return enqueueTrackingEvent("product_view", pathname, productId);
}

/**
 * Ghi nhận mở trình cá nhân hóa thiệp/hộp quà.
 * Lưu ý: `productId` là `maHopQua`, KHÔNG phải `maMauThiep`.
 */
export function trackOpenEditor(
  productId: number,
  pathname?: string
): Promise<void> {
  if (!isPositiveInteger(productId)) {
    return Promise.resolve();
  }
  return enqueueTrackingEvent("open_editor", pathname, productId);
}

export function trackAddToCart(
  productId: number,
  pathname?: string
): Promise<void> {
  if (!isPositiveInteger(productId)) {
    return Promise.resolve();
  }
  return enqueueTrackingEvent("add_to_cart", pathname, productId);
}

export function trackBeginCheckout(pathname?: string): Promise<void> {
  return enqueueTrackingEvent("begin_checkout", pathname);
}

export function trackPurchase(
  orderId: number,
  pathname?: string
): Promise<void> {
  if (!isBrowser() || !isPositiveInteger(orderId)) {
    return Promise.resolve();
  }

  const trackedIds = readTrackedPurchaseIds();
  if (trackedIds.has(orderId) || pendingPurchaseIds.has(orderId)) {
    return Promise.resolve();
  }

  pendingPurchaseIds.add(orderId);

  return enqueueTrackingEvent("purchase", pathname, orderId, {
    onSuccess: () => {
      markPurchaseTracked(orderId);
    },
    onSettled: () => {
      pendingPurchaseIds.delete(orderId);
    },
  });
}