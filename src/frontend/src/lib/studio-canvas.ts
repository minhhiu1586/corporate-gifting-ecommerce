import { readableInk } from "./card-contrast";
import { resolveMediaUrl } from "@/lib/api-client";
import type { CardTemplateResponse } from "@/types/design";

export const STUDIO_CANVAS_WIDTH = 1200;
export const STUDIO_CANVAS_HEIGHT = 750;
export const STUDIO_BLEED_MARGIN = 44;

export interface StudioFontOption {
  family: StudioFontFamily;
  label: string;
  category: "sans" | "serif" | "script";
  googleQuery: string;
}

export type StudioFontFamily =
  | "Be Vietnam Pro"
  | "Playfair Display"
  | "Lora"
  | "Merriweather"
  | "Dancing Script"
  | "Pacifico"
  | "Montserrat";

export const STUDIO_FONTS: ReadonlyArray<StudioFontOption> = [
  {
    family: "Be Vietnam Pro",
    label: "Be Vietnam Pro",
    category: "sans",
    googleQuery: "Be+Vietnam+Pro:wght@400;600;700",
  },
  {
    family: "Playfair Display",
    label: "Playfair Display",
    category: "serif",
    googleQuery: "Playfair+Display:wght@400;600;700",
  },
  {
    family: "Lora",
    label: "Lora",
    category: "serif",
    googleQuery: "Lora:wght@400;600;700",
  },
  {
    family: "Merriweather",
    label: "Merriweather",
    category: "serif",
    googleQuery: "Merriweather:wght@400;700",
  },
  {
    family: "Dancing Script",
    label: "Dancing Script",
    category: "script",
    googleQuery: "Dancing+Script:wght@500;700",
  },
  {
    family: "Pacifico",
    label: "Pacifico",
    category: "script",
    googleQuery: "Pacifico",
  },
  {
    family: "Montserrat",
    label: "Montserrat",
    category: "sans",
    googleQuery: "Montserrat:wght@400;600;700",
  },
];

const STUDIO_FONT_LINK_ID = "qua-tang-viet-studio-google-fonts";
const ISO_DATE_PREFIX_REGEX = /^(\d{4})-(\d{2})-(\d{2})/;

export function ensureStudioFontsLoaded(): void {
  if (typeof document === "undefined") {
    return;
  }

  if (document.getElementById(STUDIO_FONT_LINK_ID)) {
    return;
  }

  const familiesQuery = STUDIO_FONTS.map(
    (font) => `family=${font.googleQuery}`
  ).join("&");

  const link = document.createElement("link");
  link.id = STUDIO_FONT_LINK_ID;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${familiesQuery}&display=swap&subset=vietnamese`;
  document.head.appendChild(link);
}

export function formatIsoDateOnly(iso: string | null): string {
  if (!iso) {
    return "";
  }

  const match = iso.trim().match(ISO_DATE_PREFIX_REGEX);
  if (!match) {
    return "";
  }

  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export type StudioLayerId = "title" | "body" | "logo" | "signature";
export type StudioTextAlign = "left" | "center" | "right";
export type StudioBorderStyle = "classic" | "double" | "minimal" | "none";

export interface StudioTextLayer {
  text: string;
  x: number;
  y: number;
  maxWidth: number;
  fontFamily: StudioFontFamily;
  fontSize: number;
  fontWeight: "normal" | "bold";
  fontStyle?: "normal" | "italic";
  underline?: boolean;
  lineHeight: number;
  color: string;
  align: StudioTextAlign;
}

export interface StudioImageLayer {
  url: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StudioCanvasState {
  width: number;
  height: number;
  templateId: number | null;
  backgroundColor: string;
  backgroundGradientTo: string | null;
  backgroundImageUrl: string | null;
  backgroundImageOpacity: number;
  borderColor: string;
  borderStyle: StudioBorderStyle;
  title: StudioTextLayer;
  body: StudioTextLayer;
  logo: StudioImageLayer;
  signature: StudioImageLayer;
}

export interface StudioLayerBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type StudioImageCache = ReadonlyMap<string, HTMLImageElement>;

export interface StudioRenderOptions {
  mode: "edit" | "export";
  selectedLayer: StudioLayerId | null;
  showBleedGuide: boolean;
}

export function createDefaultCanvasState(): StudioCanvasState {
  return {
    width: STUDIO_CANVAS_WIDTH,
    height: STUDIO_CANVAS_HEIGHT,
    templateId: null,
    backgroundColor: "#FFF9F0",
    backgroundGradientTo: "#F6E7CF",
    backgroundImageUrl: null,
    backgroundImageOpacity: 0.25,
    borderColor: "#B68942",
    borderStyle: "double",
    title: {
      text: "Trân Trọng Kính Tặng",
      x: 600,
      y: 235,
      maxWidth: 880,
      fontFamily: "Playfair Display",
      fontSize: 56,
      fontWeight: "bold",
      lineHeight: 1.25,
      color: "#7A1C1C",
      align: "center",
    },
    body: {
      text: "Kính chúc Quý đối tác và gia đình sức khỏe dồi dào, an khang thịnh vượng và gặt hái thật nhiều thành công rực rỡ.",
      x: 600,
      y: 355,
      maxWidth: 820,
      fontFamily: "Be Vietnam Pro",
      fontSize: 28,
      fontWeight: "normal",
      lineHeight: 1.55,
      color: "#3A2B20",
      align: "center",
    },
    logo: {
      url: null,
      x: 520,
      y: 78,
      width: 160,
      height: 110,
    },
    signature: {
      url: null,
      x: 840,
      y: 545,
      width: 220,
      height: 115,
    },
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(
  obj: Record<string, unknown> | null,
  keys: ReadonlyArray<string>
): string | null {
  if (!obj) {
    return null;
  }
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function readNumber(
  obj: Record<string, unknown> | null,
  keys: ReadonlyArray<string>,
  min: number,
  max: number
): number | null {
  if (!obj) {
    return null;
  }
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      return Math.min(max, Math.max(min, val));
    }
    if (typeof val === "string" && val.trim().length > 0) {
      const parsed = Number(val);
      if (Number.isFinite(parsed)) {
        return Math.min(max, Math.max(min, parsed));
      }
    }
  }
  return null;
}

function readRecord(
  obj: Record<string, unknown> | null,
  keys: ReadonlyArray<string>
): Record<string, unknown> | null {
  if (!obj) {
    return null;
  }
  for (const key of keys) {
    const val = obj[key];
    if (isPlainRecord(val)) {
      return val;
    }
  }
  return null;
}

export function normalizeStudioFont(
  rawFont: string | null | undefined,
  fallback: StudioFontFamily = "Be Vietnam Pro"
): StudioFontFamily {
  if (!rawFont) {
    return fallback;
  }
  const normalized = rawFont.trim().toLowerCase();
  const matched = STUDIO_FONTS.find(
    (item) => item.family.toLowerCase() === normalized
  );
  if (matched) {
    return matched.family;
  }
  const partial = STUDIO_FONTS.find((item) =>
    normalized.includes(item.family.toLowerCase())
  );
  return partial ? partial.family : fallback;
}

function normalizeTextAlign(
  rawAlign: string | null,
  fallback: StudioTextAlign
): StudioTextAlign {
  if (rawAlign === "left" || rawAlign === "center" || rawAlign === "right") {
    return rawAlign;
  }
  return fallback;
}

function normalizeBorderStyle(
  rawStyle: string | null,
  fallback: StudioBorderStyle
): StudioBorderStyle {
  if (
    rawStyle === "classic" ||
    rawStyle === "double" ||
    rawStyle === "minimal" ||
    rawStyle === "none"
  ) {
    return rawStyle;
  }
  return fallback;
}

function parseRawCanvasJson(raw: unknown): Record<string, unknown> | null {
  if (isPlainRecord(raw)) {
    return raw;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        return isPlainRecord(parsed) ? parsed : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function buildPaletteFallback(dipLe: string | null): {
  bg: string;
  grad: string;
  border: string;
  titleColor: string;
  bodyColor: string;
  defaultTitle: string;
} {
  const key = (dipLe ?? "").trim().toLowerCase();

  if (key.includes("tet") || key.includes("tết")) {
    return {
      bg: "#7F1416",
      grad: "#520A0D",
      border: "#E6C173",
      titleColor: "#FBE5A6",
      bodyColor: "#FFF5E1",
      defaultTitle: "Chúc Mừng Năm Mới",
    };
  }
  if (key.includes("noel") || key.includes("giang") || key.includes("christmas")) {
    return {
      bg: "#123828",
      grad: "#0A2118",
      border: "#DFC07C",
      titleColor: "#F6E2B3",
      bodyColor: "#F4F8F5",
      defaultTitle: "Giáng Sinh An Lành",
    };
  }
  if (key.includes("trung_thu") || key.includes("mid_autumn")) {
    return {
      bg: "#1D2847",
      grad: "#10182E",
      border: "#E8BA61",
      titleColor: "#F9D98C",
      bodyColor: "#F4F0E6",
      defaultTitle: "Trung Thu Đoàn Viên",
    };
  }
  if (key.includes("8_3") || key.includes("8/3") || key.includes("womens")) {
    return {
      bg: "#FFF5F7",
      grad: "#FCE4EC",
      border: "#C97A8E",
      titleColor: "#8C2D49",
      bodyColor: "#4A2C35",
      defaultTitle: "Chúc Mừng Ngày 8/3",
    };
  }

  return {
    bg: "#FFF9F0",
    grad: "#F6E7CF",
    border: "#B68942",
    titleColor: "#7A1C1C",
    bodyColor: "#3A2B20",
    defaultTitle: "Trân Trọng Kính Tặng",
  };
}

export function parseTemplateCanvas(
  template: CardTemplateResponse
): StudioCanvasState {
  const base = createDefaultCanvasState();
  const palette = buildPaletteFallback(template.dipLe);
  const root = parseRawCanvasJson(template.duLieuCanvasMau);

  const defaultFont = normalizeStudioFont(
    template.fontMacDinh ?? readString(root, ["fontMacDinh", "fontFamily", "font"]),
    "Playfair Display"
  );

  const bodyDefaultFont: StudioFontFamily =
    defaultFont === "Dancing Script" || defaultFont === "Pacifico"
      ? "Be Vietnam Pro"
      : defaultFont;

  const rawBgImage =
    readString(root, [
      "backgroundImageUrl",
      "backgroundImage",
      "bgImage",
      "imageUrl",
    ]) ?? template.anhXemTruocUrl;

  const titleObj = readRecord(root, ["title", "heading", "tieuDe"]);
  const bodyObj = readRecord(root, ["body", "message", "subtitle", "loiChuc"]);
  const logoObj = readRecord(root, ["logo", "brandLogo"]);
  const signatureObj = readRecord(root, ["signature", "chuKy"]);

  const backgroundColor =
    readString(root, ["backgroundColor", "background", "bgColor", "mauNen"]) ??
    palette.bg;

  const backgroundGradientTo =
    readString(root, ["backgroundGradientTo", "gradientTo", "bgGradientTo"]) ??
    (backgroundColor === palette.bg ? palette.grad : null);

  const borderColor =
    readString(root, ["borderColor", "frameColor", "mauVien"]) ?? palette.border;

  const borderStyle = normalizeBorderStyle(
    readString(root, ["borderStyle", "frameStyle"]),
    "double"
  );

  const resolvedBgUrl = resolveMediaUrl(rawBgImage);

  return {
    width: STUDIO_CANVAS_WIDTH,
    height: STUDIO_CANVAS_HEIGHT,
    templateId: template.maMauThiep,
    backgroundColor,
    backgroundGradientTo,
    backgroundImageUrl: resolvedBgUrl,
    backgroundImageOpacity:
      readNumber(root, ["backgroundImageOpacity", "bgOpacity"], 0.05, 1) ??
      (resolvedBgUrl ? 0.22 : 0.25),
    borderColor,
    borderStyle,
    title: {
      text:
        readString(titleObj, ["text", "content", "value"]) ??
        readString(root, ["titleText", "tieuDeMacDinh"]) ??
        palette.defaultTitle,
      x: readNumber(titleObj, ["x"], 60, STUDIO_CANVAS_WIDTH - 60) ?? base.title.x,
      y: readNumber(titleObj, ["y"], 60, STUDIO_CANVAS_HEIGHT - 80) ?? base.title.y,
      maxWidth:
        readNumber(titleObj, ["maxWidth", "width"], 240, 1080) ??
        base.title.maxWidth,
      fontFamily: normalizeStudioFont(
        readString(titleObj, ["fontFamily", "font"]),
        defaultFont
      ),
      fontSize:
        readNumber(titleObj, ["fontSize", "size"], 20, 110) ?? base.title.fontSize,
      fontWeight:
        readString(titleObj, ["fontWeight"]) === "normal" ? "normal" : "bold",
      lineHeight:
        readNumber(titleObj, ["lineHeight"], 1.0, 2.2) ?? base.title.lineHeight,
      color:
        readString(titleObj, ["color", "fill"]) ??
        readString(root, ["titleColor", "primaryColor"]) ??
        readableInk(backgroundColor, palette.titleColor),
      align: normalizeTextAlign(
        readString(titleObj, ["align", "textAlign"]),
        base.title.align
      ),
    },
    body: {
      text:
        readString(bodyObj, ["text", "content", "value"]) ??
        readString(root, ["bodyText", "loiChucMacDinh"]) ??
        base.body.text,
      x: readNumber(bodyObj, ["x"], 60, STUDIO_CANVAS_WIDTH - 60) ?? base.body.x,
      y: readNumber(bodyObj, ["y"], 60, STUDIO_CANVAS_HEIGHT - 80) ?? base.body.y,
      maxWidth:
        readNumber(bodyObj, ["maxWidth", "width"], 240, 1080) ?? base.body.maxWidth,
      fontFamily: normalizeStudioFont(
        readString(bodyObj, ["fontFamily", "font"]),
        bodyDefaultFont
      ),
      fontSize:
        readNumber(bodyObj, ["fontSize", "size"], 14, 72) ?? base.body.fontSize,
      fontWeight:
        readString(bodyObj, ["fontWeight"]) === "bold" ? "bold" : "normal",
      lineHeight:
        readNumber(bodyObj, ["lineHeight"], 1.1, 2.4) ?? base.body.lineHeight,
      color:
        readString(bodyObj, ["color", "fill"]) ??
        readString(root, ["bodyColor", "textColor"]) ??
        readableInk(backgroundColor, palette.bodyColor),
      align: normalizeTextAlign(
        readString(bodyObj, ["align", "textAlign"]),
        base.body.align
      ),
    },
    logo: {
      url: resolveMediaUrl(readString(logoObj, ["url", "src"])),
      x: readNumber(logoObj, ["x"], 0, STUDIO_CANVAS_WIDTH - 40) ?? base.logo.x,
      y: readNumber(logoObj, ["y"], 0, STUDIO_CANVAS_HEIGHT - 40) ?? base.logo.y,
      width: readNumber(logoObj, ["width"], 48, 460) ?? base.logo.width,
      height: readNumber(logoObj, ["height"], 48, 360) ?? base.logo.height,
    },
    signature: {
      url: resolveMediaUrl(readString(signatureObj, ["url", "src"])),
      x:
        readNumber(signatureObj, ["x"], 0, STUDIO_CANVAS_WIDTH - 40) ??
        base.signature.x,
      y:
        readNumber(signatureObj, ["y"], 0, STUDIO_CANVAS_HEIGHT - 40) ??
        base.signature.y,
      width:
        readNumber(signatureObj, ["width"], 80, 520) ?? base.signature.width,
      height:
        readNumber(signatureObj, ["height"], 48, 280) ?? base.signature.height,
    },
  };
}

export function serializeCanvasState(
  state: StudioCanvasState
): Record<string, unknown> {
  return {
    version: 1,
    width: state.width,
    height: state.height,
    templateId: state.templateId,
    backgroundColor: state.backgroundColor,
    backgroundGradientTo: state.backgroundGradientTo,
    backgroundImageUrl: state.backgroundImageUrl,
    backgroundImageOpacity: state.backgroundImageOpacity,
    borderColor: state.borderColor,
    borderStyle: state.borderStyle,
    title: { ...state.title },
    body: { ...state.body },
    logo: { ...state.logo },
    signature: { ...state.signature },
  };
}

function buildFontDeclaration(layer: StudioTextLayer): string {
  const style = layer.fontStyle === "italic" ? "italic " : "";
  const weight = layer.fontWeight === "bold" ? "700" : "400";
  return `${style}${weight} ${layer.fontSize}px "${layer.fontFamily}", sans-serif`;
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const normalized = text.replace(/\r\n/g, "\n");
  const paragraphs = normalized.split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    if (paragraph.trim().length === 0) {
      lines.push("");
      continue;
    }

    const words = paragraph.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine.length > 0 ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(candidate);

      if (metrics.width <= maxWidth || currentLine.length === 0) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [""];
}

export function getLayerBounds(
  ctx: CanvasRenderingContext2D | null,
  state: StudioCanvasState,
  layerId: StudioLayerId
): StudioLayerBounds | null {
  if (layerId === "logo") {
    if (!state.logo.url) {
      return null;
    }
    return {
      x: state.logo.x,
      y: state.logo.y,
      width: state.logo.width,
      height: state.logo.height,
    };
  }

  if (layerId === "signature") {
    if (!state.signature.url) {
      return null;
    }
    return {
      x: state.signature.x,
      y: state.signature.y,
      width: state.signature.width,
      height: state.signature.height,
    };
  }

  const layer = layerId === "title" ? state.title : state.body;
  const lineStep = layer.fontSize * layer.lineHeight;

  let lines: string[] = [layer.text || " "];
  let measuredMaxWidth = Math.min(layer.maxWidth, 320);

  if (ctx) {
    ctx.save();
    ctx.font = buildFontDeclaration(layer);
    lines = wrapTextLines(ctx, layer.text || " ", layer.maxWidth);
    measuredMaxWidth = lines.reduce((acc, line) => {
      const width = ctx.measureText(line).width;
      return Math.max(acc, width);
    }, 120);
    ctx.restore();
  }

  const boxWidth = Math.min(layer.maxWidth, Math.max(140, measuredMaxWidth + 24));
  const boxHeight = Math.max(layer.fontSize * 1.2, lines.length * lineStep);

  let boxX = layer.x;
  if (layer.align === "center") {
    boxX = layer.x - boxWidth / 2;
  } else if (layer.align === "right") {
    boxX = layer.x - boxWidth;
  }

  return {
    x: boxX - 8,
    y: layer.y - 8,
    width: boxWidth + 16,
    height: boxHeight + 16,
  };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawHeight = canvasHeight;
    drawWidth = canvasHeight * imgRatio;
    offsetX = (canvasWidth - drawWidth) / 2;
  } else {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    offsetY = (canvasHeight - drawHeight) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
}

function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxWidth: number,
  boxHeight: number
): void {
  const scale = Math.min(
    boxWidth / img.naturalWidth,
    boxHeight / img.naturalHeight
  );
  const targetWidth = img.naturalWidth * scale;
  const targetHeight = img.naturalHeight * scale;
  const offsetX = boxX + (boxWidth - targetWidth) / 2;
  const offsetY = boxY + (boxHeight - targetHeight) / 2;

  ctx.drawImage(img, offsetX, offsetY, targetWidth, targetHeight);
}

function drawDecorativeBorder(
  ctx: CanvasRenderingContext2D,
  state: StudioCanvasState
): void {
  if (state.borderStyle === "none") {
    return;
  }

  const { width, height, borderColor, borderStyle } = state;

  ctx.save();
  ctx.strokeStyle = borderColor;

  if (borderStyle === "minimal") {
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, width - 64, height - 64);
    ctx.restore();
    return;
  }

  if (borderStyle === "classic") {
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, width - 56, height - 56);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, 42, width - 84, height - 84);
    ctx.restore();
    return;
  }

  // "double" with corner accents
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, width - 52, height - 52);

  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.85;
  ctx.strokeRect(38, 38, width - 76, height - 76);

  const cornerSize = 22;
  const corners: ReadonlyArray<[number, number, number, number]> = [
    [26, 26, 1, 1],
    [width - 26, 26, -1, 1],
    [26, height - 26, 1, -1],
    [width - 26, height - 26, -1, -1],
  ];

  ctx.lineWidth = 4;
  ctx.globalAlpha = 1;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * cornerSize);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * cornerSize, cy);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: StudioTextLayer
): void {
  if (layer.text.trim().length === 0) {
    return;
  }

  ctx.save();
  ctx.font = buildFontDeclaration(layer);
  ctx.fillStyle = layer.color;
  ctx.textAlign = layer.align;
  ctx.textBaseline = "top";

  const lines = wrapTextLines(ctx, layer.text, layer.maxWidth);
  const lineStep = layer.fontSize * layer.lineHeight;

  lines.forEach((line, index) => {
    const y = layer.y + index * lineStep;
    ctx.fillText(line, layer.x, y);
    if (layer.underline && line.trim().length > 0) {
      const width = ctx.measureText(line).width;
      let startX = layer.x;
      if (layer.align === "center") {
        startX = layer.x - width / 2;
      } else if (layer.align === "right") {
        startX = layer.x - width;
      }
      const underlineY = y + layer.fontSize * 1.05;
      ctx.beginPath();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = Math.max(1.5, layer.fontSize * 0.06);
      ctx.moveTo(startX, underlineY);
      ctx.lineTo(startX + width, underlineY);
      ctx.stroke();
    }
  });

  ctx.restore();
}

function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: StudioImageLayer,
  imagesCache: StudioImageCache,
  mode: "edit" | "export",
  placeholderLabel: string
): void {
  const resolved = resolveMediaUrl(layer.url);
  if (!resolved) {
    return;
  }

  const cachedImage = imagesCache.get(resolved);
  if (
    cachedImage &&
    cachedImage.complete &&
    cachedImage.naturalWidth > 0 &&
    cachedImage.naturalHeight > 0
  ) {
    ctx.save();
    drawContainedImage(
      ctx,
      cachedImage,
      layer.x,
      layer.y,
      layer.width,
      layer.height
    );
    ctx.restore();
    return;
  }

  if (mode === "edit") {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
    ctx.strokeStyle = "rgba(100, 116, 139, 0.6)";
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.fillRect(layer.x, layer.y, layer.width, layer.height);
    ctx.strokeRect(layer.x, layer.y, layer.width, layer.height);
    ctx.setLineDash([]);
    ctx.fillStyle = "#475569";
    ctx.font = '600 14px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      placeholderLabel,
      layer.x + layer.width / 2,
      layer.y + layer.height / 2
    );
    ctx.restore();
  }
}

export function renderStudioCanvas(
  ctx: CanvasRenderingContext2D,
  state: StudioCanvasState,
  imagesCache: StudioImageCache,
  options: StudioRenderOptions
): void {
  const { width, height } = state;

  ctx.clearRect(0, 0, width, height);

  // 1. Nền màu hoặc gradient
  ctx.save();
  if (state.backgroundGradientTo) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, state.backgroundColor);
    gradient.addColorStop(1, state.backgroundGradientTo);
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = state.backgroundColor;
  }
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 2. Ảnh nền mẫu (nếu có và đã nạp thành công)
  const resolvedBg = resolveMediaUrl(state.backgroundImageUrl);
  if (resolvedBg) {
    const bgImg = imagesCache.get(resolvedBg);
    if (
      bgImg &&
      bgImg.complete &&
      bgImg.naturalWidth > 0 &&
      bgImg.naturalHeight > 0
    ) {
      ctx.save();
      ctx.globalAlpha = state.backgroundImageOpacity;
      drawCoverImage(ctx, bgImg, width, height);
      ctx.restore();
    }
  }

  // 3. Viền khung trang trí
  drawDecorativeBorder(ctx, state);

  // 4. Các lớp nội dung
  drawTextLayer(ctx, state.title);
  drawTextLayer(ctx, state.body);
  drawImageLayer(ctx, state.logo, imagesCache, options.mode, "Đang tải logo...");
  drawImageLayer(
    ctx,
    state.signature,
    imagesCache,
    options.mode,
    "Đang tải chữ ký..."
  );

  // 5. Đường bleed guide & khung chọn (chỉ hiển thị ở chế độ chỉnh sửa)
  if (options.mode === "edit") {
    if (options.showBleedGuide) {
      ctx.save();
      ctx.strokeStyle = "rgba(14, 165, 233, 0.78)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(
        STUDIO_BLEED_MARGIN,
        STUDIO_BLEED_MARGIN,
        width - STUDIO_BLEED_MARGIN * 2,
        height - STUDIO_BLEED_MARGIN * 2
      );
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(14, 165, 233, 0.9)";
      ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        "Vùng an toàn in ấn",
        STUDIO_BLEED_MARGIN + 8,
        STUDIO_BLEED_MARGIN - 6
      );
      ctx.restore();
    }

    if (options.selectedLayer) {
      const bounds = getLayerBounds(ctx, state, options.selectedLayer);
      if (bounds) {
        ctx.save();
        ctx.strokeStyle = "#2563EB";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
        ctx.setLineDash([]);

        const handleSize = 10;
        const handles: ReadonlyArray<[number, number]> = [
          [bounds.x, bounds.y],
          [bounds.x + bounds.width, bounds.y],
          [bounds.x, bounds.y + bounds.height],
          [bounds.x + bounds.width, bounds.y + bounds.height],
        ];

        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#2563EB";
        ctx.lineWidth = 2;
        for (const [hx, hy] of handles) {
          ctx.fillRect(
            hx - handleSize / 2,
            hy - handleSize / 2,
            handleSize,
            handleSize
          );
          ctx.strokeRect(
            hx - handleSize / 2,
            hy - handleSize / 2,
            handleSize,
            handleSize
          );
        }
        ctx.restore();
      }
    }
  }
}