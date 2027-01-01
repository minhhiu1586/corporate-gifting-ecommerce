"use client";

import { Activity } from "@/components/store/Activity";

import Link from "next/link";
import { readableInk } from "@/lib/card-contrast";
import { flushSync } from "react-dom";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Crown,
  Eye,
  ImagePlus,
  Italic,
  Layers,
  Loader2,
  PenTool,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  ShoppingCart,
  Sparkles,
  Trash2,
  Type,
  Underline,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CardCanvasStage,
  type CardCanvasStageHandle,
  type StudioZoomLevel,
} from "@/components/studio/CardCanvasStage";
import { DesignResultModal } from "@/components/studio/DesignResultModal";
import { PremiumUpgradeModal } from "@/components/studio/PremiumUpgradeModal";
import { SavedDesignsTab } from "@/components/studio/SavedDesignsTab";
import { SignaturePadModal } from "@/components/studio/SignaturePadModal";
import { useAuth } from "@/contexts/AuthContext";
import {
  ApiClientError,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import {
  FREE_PREMIUM_THRESHOLD_VND,
  formatOccasionLabel,
  formatVnd,
} from "@/lib/catalog-utils";
import {
  STUDIO_FONTS,
  createDefaultCanvasState,
  formatIsoDateOnly,
  parseTemplateCanvas,
  serializeCanvasState,
  type StudioBorderStyle,
  type StudioCanvasState,
  type StudioFontFamily,
  type StudioLayerId,
  type StudioTextAlign,
} from "@/lib/studio-canvas";
import { cn } from "@/lib/utils";
import { dispatchCartUpdated } from "@/lib/cart-events";
import { addItemToCart } from "@/services/cart-quick-service";
import { catalogService } from "@/services/catalog-service";
import {
  createDesign,
  getCardTemplates,
  uploadDesignMedia,
} from "@/services/design-service";
import { getPremiumStatus } from "@/services/premium-service";
import type {
  CardTemplateResponse,
  DesignCreateRequest,
  DesignCreateResponse,
} from "@/types/design";
import type { PremiumStatus } from "@/types/premium";

export interface StudioWorkbenchProps {
  initialProductSlug: string | null;
  initialQty: number;
  onRequestPremiumUpgrade?: () => void;
}

interface StudioGiftBoxOption {
  maHopQua: number;
  duongDanSlug: string;
  tenHopQua: string;
  giaBan: number | null;
  choPhepCaNhanHoa: boolean;
  trangThai: string | null;
  dipLe: string | null;
}

type TemplateTierFilter = "all" | "free" | "premium";
type TextTargetKey = "title" | "body";
type MobileSectionTab = "tools" | "canvas" | "greeting";

const MAX_HISTORY_STACK = 20;
const MAX_LOGO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES: ReadonlyArray<string> = [
  "image/png",
  "image/jpeg",
];
const ZOOM_MIN = 50;
const ZOOM_MAX = 150;
const ZOOM_STEP = 10;

const BACKGROUND_SWATCHES: ReadonlyArray<{
  label: string;
  bg: string;
  grad: string | null;
  border: string;
}> = [
  { label: "Kem cổ điển", bg: "#FFF9F0", grad: "#F6E7CF", border: "#B68942" },
  { label: "Đỏ son", bg: "#7F1416", grad: "#520A0D", border: "#E6C173" },
  { label: "Xanh Ngọc", bg: "#123828", grad: "#0A2118", border: "#DFC07C" },
  { label: "Xanh Đêm", bg: "#1D2847", grad: "#10182E", border: "#E8BA61" },
  { label: "Hồng Phấn", bg: "#FFF5F7", grad: "#FCE4EC", border: "#C97A8E" },
  { label: "Trắng Tối Giản", bg: "#FFFFFF", grad: null, border: "#CBD5E1" },
];

const TEXT_COLOR_PRESETS: ReadonlyArray<string> = [
  "#FBE5A6",
  "#FFFFFF",
  "#FFF8E7",
  "#8B1E24",
  "#1D2847",
  "#222222",
];

const CARD_BG_PHOTO_PRESETS: ReadonlyArray<{ label: string; url: string | null }> = [
  { label: "Không dùng ảnh", url: null },
  { label: "Họa tiết Lễ hội", url: "/assets/shop/festive.webp" },
  { label: "Hoa sen cổ điển", url: "/assets/shop/lotus.webp" },
  { label: "Hoa tươi tri ân", url: "/assets/shop/flowers.webp" },
  { label: "Giáng sinh ấm áp", url: "/assets/shop/christmas.webp" },
];

const BORDER_STYLE_OPTIONS: ReadonlyArray<{
  value: StudioBorderStyle;
  label: string;
}> = [
  { value: "double", label: "Viền đôi" },
  { value: "classic", label: "Cổ điển" },
  { value: "minimal", label: "Tối giản" },
  { value: "none", label: "Không viền" },
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPositiveNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function readNonEmptyString(
  record: Record<string, unknown>,
  keys: ReadonlyArray<string>
): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function normalizeGiftBoxOption(raw: unknown): StudioGiftBoxOption | null {
  if (!isPlainRecord(raw)) {
    return null;
  }

  // Hỗ trợ cả đối tượng hộp quà phẳng lẫn DTO chi tiết có bọc { hopQua: { ... } }
  const target: Record<string, unknown> = isPlainRecord(raw.hopQua)
    ? raw.hopQua
    : raw;

  const maHopQua = readPositiveNumber(target.maHopQua);
  const tenHopQua = readNonEmptyString(target, ["tenHopQua", "ten"]);

  if (maHopQua === null || tenHopQua === null) {
    return null;
  }

  const duongDanSlug =
    readNonEmptyString(target, ["duongDanSlug", "slug"]) ??
    readNonEmptyString(raw, ["duongDanSlug", "slug"]) ??
    "";

  const priceCandidates = [
    target.giaBan,
    target.giaCoBan,
    target.giaNiemYet,
    target.giaGoc,
    target.gia,
    raw.giaBan,
    raw.giaCoBan,
  ];
  let giaBan: number | null = null;
  for (const candidate of priceCandidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      giaBan = candidate;
      break;
    }
  }

  const choPhepCaNhanHoa = target.choPhepCaNhanHoa === true;

  const trangThai = readNonEmptyString(target, ["trangThai", "status"]);
  const dipLe =
    readNonEmptyString(target, ["dipLe"]) ?? readNonEmptyString(raw, ["dipLe"]);

  return {
    maHopQua,
    duongDanSlug,
    tenHopQua,
    giaBan,
    choPhepCaNhanHoa,
    trangThai,
    dipLe,
  };
}

function isEligibleCustomizableGiftBox(item: StudioGiftBoxOption): boolean {
  if (item.choPhepCaNhanHoa !== true) {
    return false;
  }
  if (item.trangThai !== null) {
    return item.trangThai.trim().toUpperCase() === "ACTIVE";
  }
  return true;
}

function cloneCanvasState(state: StudioCanvasState): StudioCanvasState {
  return {
    ...state,
    title: { ...state.title },
    body: { ...state.body },
    logo: { ...state.logo },
    signature: { ...state.signature },
  };
}

function isValidHttpsUrl(raw: string): boolean {
  if (!raw.startsWith("https://")) {
    return false;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function StudioWorkbench({
  initialProductSlug,
  initialQty,
  onRequestPremiumUpgrade,
}: StudioWorkbenchProps) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const stageRef = useRef<CardCanvasStageHandle | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const dragBeforeStateRef = useRef<StudioCanvasState | null>(null);

  // Dữ liệu từ Backend
  const [giftBoxes, setGiftBoxes] = useState<StudioGiftBoxOption[]>([]);
  const [selectedGiftBoxId, setSelectedGiftBoxId] = useState<number | null>(
    null
  );
  const [nonCustomizableWarning, setNonCustomizableWarning] =
    useState<StudioGiftBoxOption | null>(null);
  const [templates, setTemplates] = useState<CardTemplateResponse[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(
    null
  );
  const [membership, setPremiumStatus] = useState<PremiumStatus | null>(null);
  const premiumStatus = isAuthenticated ? membership : null;
  const [isLoadingInitial, setIsLoadingInitial] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [productsFetchError, setProductsFetchError] = useState<string | null>(
    null
  );

  // Bộ lọc mẫu thiệp
  const [occasionFilter, setOccasionFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<TemplateTierFilter>("all");

  // Trạng thái thiết kế & lịch sử Undo/Redo
  const [canvasState, setCanvasState] = useState<StudioCanvasState>(
    createDefaultCanvasState
  );
  const [pastHistory, setPastHistory] = useState<StudioCanvasState[]>([]);
  const [futureHistory, setFutureHistory] = useState<StudioCanvasState[]>([]);
  const [selectedLayer, setSelectedLayer] = useState<StudioLayerId | null>(
    "title"
  );
  const [textTarget, setTextTarget] = useState<TextTargetKey>("title");
  const [zoom, setZoom] = useState<StudioZoomLevel>(100);
  const [showBleedGuide, setShowBleedGuide] = useState<boolean>(false);
  const [tool, setTool] = useState("templates");
  const [quickEdit, setQuickEdit] = useState(false);
  const desktopEditor = useRef<HTMLTextAreaElement>(null);
  const mobileEditor = useRef<HTMLTextAreaElement>(null);
  const [mobileTab, setMobileTab] = useState<MobileSectionTab>("canvas");

  // Form metadata & lời chúc QR
  const [qty, setQty] = useState<number>(initialQty >= 1 ? initialQty : 1);
  const [tenThietKe, setTenThietKe] = useState<string>("");
  const [dungGoiPremium, setDungGoiPremium] = useState<boolean>(false);
  const [tenNguoiGui, setTenNguoiGui] = useState<string>("");
  const [tenNguoiNhan, setTenNguoiNhan] = useState<string>("");
  const [loiChuc, setLoiChuc] = useState<string>("");
  const [duongDanVideo, setDuongDanVideo] = useState<string>("");
  const [nhacNenUrl, setNhacNenUrl] = useState<string>("");

  // Upload logo & Modal chữ ký / Premium
  const [isUploadingLogo, setIsUploadingLogo] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [signatureModalOpen, setSignatureModalOpen] = useState<boolean>(false);
  const [premiumModalOpen, setPremiumModalOpen] = useState<boolean>(false);
  const [savedDesignsRefreshKey, setSavedDesignsRefreshKey] =
    useState<number>(0);

  // Lưu thiết kế & Modal kết quả
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [savingMode, setSavingMode] = useState<"save" | "save-cart" | null>(
    null
  );
  const [saveFeedbackError, setSaveFeedbackError] = useState<string | null>(
    null
  );
  const [authWarningVisible, setAuthWarningVisible] = useState<boolean>(false);

  const [resultModalOpen, setResultModalOpen] = useState<boolean>(false);
  const [savedResult, setSavedResult] = useState<DesignCreateResponse | null>(
    null
  );
  const [resultAddedToCart, setResultAddedToCart] = useState<boolean>(false);
  const [resultCartError, setResultCartError] = useState<string | null>(null);

  const loadStudioBootstrap = useCallback(async () => {
    setIsLoadingInitial(true);
    setLoadError(null);
    setProductsFetchError(null);
    setNonCustomizableWarning(null);

    const normalizedSlugParam = initialProductSlug?.trim().toLowerCase() ?? "";

    const fetchCustomizableBoxes = async (): Promise<StudioGiftBoxOption[]> => {
      const primaryPage = await catalogService.getProducts({
        customizable: true,
        limit: 12,
      });

      let eligibleBoxes = primaryPage.items
        .map((item) => normalizeGiftBoxOption(item))
        .filter((item): item is StudioGiftBoxOption => item !== null)
        .filter(isEligibleCustomizableGiftBox);

      if (eligibleBoxes.length === 0) {
        const fallbackPage = await catalogService.getProducts({ limit: 12 });
        eligibleBoxes = fallbackPage.items
          .map((item) => normalizeGiftBoxOption(item))
          .filter((item): item is StudioGiftBoxOption => item !== null)
          .filter(isEligibleCustomizableGiftBox);
      }

      return eligibleBoxes;
    };

    const fetchProductBySlugTask =
      async (): Promise<StudioGiftBoxOption | null> => {
        if (normalizedSlugParam.length === 0 || !initialProductSlug) {
          return null;
        }
        const detail = await catalogService.getProductBySlug(
          initialProductSlug.trim()
        );
        return normalizeGiftBoxOption(detail);
      };

    // Tách độc lập 3 request để 1 request lỗi không làm rỗng các phần còn lại
    const [boxesResult, slugDetailResult, templatesResult] =
      await Promise.allSettled([
        fetchCustomizableBoxes(),
        fetchProductBySlugTask(),
        getCardTemplates(),
      ]);

    const errors: string[] = [];

    const normalizedBoxes: StudioGiftBoxOption[] =
      boxesResult.status === "fulfilled" ? boxesResult.value.slice() : [];

    if (boxesResult.status === "rejected") {
      const message = getFriendlyErrorMessage(boxesResult.reason);
      setProductsFetchError(message);
      errors.push(`Không thể tải danh sách hộp quà: ${message}`);
    }

    let targetBoxId: number | null = null;

    // Kiểm tra chi tiết sản phẩm theo ?product=
    if (slugDetailResult.status === "fulfilled" && slugDetailResult.value) {
      const detailBox = slugDetailResult.value;
      if (!detailBox.choPhepCaNhanHoa) {
        setNonCustomizableWarning(detailBox);
      } else if (isEligibleCustomizableGiftBox(detailBox)) {
        const existingIndex = normalizedBoxes.findIndex(
          (box) => box.maHopQua === detailBox.maHopQua
        );
        if (existingIndex === -1) {
          normalizedBoxes.unshift(detailBox);
        }
        targetBoxId = detailBox.maHopQua;
      }
    }

    // Nếu chưa chọn từ detail, tìm khớp initialProductSlug ngay trong danh sách products
    if (targetBoxId === null && normalizedSlugParam.length > 0) {
      const matchedBySlug = normalizedBoxes.find(
        (box) => box.duongDanSlug.toLowerCase() === normalizedSlugParam
      );
      if (matchedBySlug) {
        targetBoxId = matchedBySlug.maHopQua;
      }
    }

    // Nếu vẫn chưa khớp nhưng danh sách có phần tử -> chọn ngay phần tử đầu tiên
    if (targetBoxId === null && normalizedBoxes.length > 0) {
      targetBoxId = normalizedBoxes[0].maHopQua;
    }

    setGiftBoxes(normalizedBoxes);
    setSelectedGiftBoxId(targetBoxId);

    if (templatesResult.status === "fulfilled") {
      const templateList = Array.isArray(templatesResult.value)
        ? templatesResult.value
        : [];
      setTemplates(templateList);

      if (templateList.length > 0) {
        const defaultTemplate =
          templateList.find((tpl) => !tpl.goiPremium && /doanh_nghiep|corporate|default/i.test(tpl.dipLe ?? "")) ??
          templateList.find((tpl) => !tpl.goiPremium && !tpl.dipLe) ??
          templateList.find((tpl) => !tpl.goiPremium) ?? templateList[0];
        setSelectedTemplateId((prev) => {
          if (
            prev !== null &&
            templateList.some((tpl) => tpl.maMauThiep === prev)
          ) {
            return prev;
          }
          setDungGoiPremium(defaultTemplate.goiPremium);
          setCanvasState(parseTemplateCanvas(defaultTemplate));
          return defaultTemplate.maMauThiep;
        });
      }
    } else {
      const message = getFriendlyErrorMessage(templatesResult.reason);
      errors.push(`Không thể tải thư viện mẫu thiệp: ${message}`);
    }

    if (errors.length > 0) {
      setLoadError(errors.join(" "));
    }

    setIsLoadingInitial(false);
  }, [initialProductSlug]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadStudioBootstrap(), 0);
    return () => window.clearTimeout(timer);
  }, [loadStudioBootstrap]);

  // Chỉ gọi GET /premium khi người dùng đã đăng nhập
  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      return;
    }

    let active = true;
    void getPremiumStatus()
      .then((status) => {
        if (active) {
          setPremiumStatus(status);
        }
      })
      .catch(() => {
        if (active) {
          setPremiumStatus(null);
        }
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated]);

  const handleOpenPremiumUpgrade = useCallback(() => {
    setPremiumModalOpen(true);
    onRequestPremiumUpgrade?.();
  }, [onRequestPremiumUpgrade, setPremiumModalOpen]);

  // Lịch sử Undo / Redo (tối đa 20 trạng thái)
  const commitCanvasChange = useCallback(
    (updater: (prev: StudioCanvasState) => StudioCanvasState) => {
      setCanvasState((prev) => {
        const next = updater(prev);
        setPastHistory((history) => {
          const trimmed =
            history.length >= MAX_HISTORY_STACK
              ? history.slice(history.length - MAX_HISTORY_STACK + 1)
              : history;
          return [...trimmed, cloneCanvasState(prev)];
        });
        setFutureHistory([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setPastHistory((history) => {
      if (history.length === 0) {
        return history;
      }
      const previous = history[history.length - 1];
      setCanvasState((current) => {
        setFutureHistory((future) =>
          [cloneCanvasState(current), ...future].slice(0, MAX_HISTORY_STACK)
        );
        return previous;
      });
      return history.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFutureHistory((future) => {
      if (future.length === 0) {
        return future;
      }
      const nextState = future[0];
      setCanvasState((current) => {
        setPastHistory((history) =>
          [...history, cloneCanvasState(current)].slice(-MAX_HISTORY_STACK)
        );
        return nextState;
      });
      return future.slice(1);
    });
  }, []);

  const handleLayerDragStart = useCallback(() => {
    dragBeforeStateRef.current = cloneCanvasState(canvasState);
  }, [canvasState]);

  const handleMoveLayer = useCallback(
    (layer: StudioLayerId, x: number, y: number) => {
      setCanvasState((prev) => {
        if (layer === "title") {
          return { ...prev, title: { ...prev.title, x, y } };
        }
        if (layer === "body") {
          return { ...prev, body: { ...prev.body, x, y } };
        }
        if (layer === "logo") {
          return { ...prev, logo: { ...prev.logo, x, y } };
        }
        return { ...prev, signature: { ...prev.signature, x, y } };
      });
    },
    []
  );

  const handleLayerDragEnd = useCallback(() => {
    const snapshot = dragBeforeStateRef.current;
    dragBeforeStateRef.current = null;
    if (!snapshot) {
      return;
    }
    setPastHistory((history) => {
      const trimmed =
        history.length >= MAX_HISTORY_STACK
          ? history.slice(history.length - MAX_HISTORY_STACK + 1)
          : history;
      return [...trimmed, snapshot];
    });
    setFutureHistory([]);
  }, []);

  const handleSelectLayer = useCallback((layer: StudioLayerId | null) => {
    setSelectedLayer(layer);
    if (layer === "title" || layer === "body") {
      setTextTarget(layer);
    }
  }, []);

  function editLayer(layer: StudioLayerId) {
    const text = layer === "title" || layer === "body";
    const mobile = window.matchMedia("(width < 64rem)").matches;
    flushSync(() => {
      handleSelectLayer(layer);
      setTool(text ? "text" : "media");
      setQuickEdit(text);
      setMobileTab(text ? "canvas" : "tools");
    });
    if (!text) return;
    const editor = mobile ? mobileEditor.current : desktopEditor.current;
    editor?.focus({ preventScroll: true });
    editor?.select();
    editor?.scrollIntoView({ block: "nearest" });
  }

  const selectedTemplate = useMemo(
    () =>
      templates.find((tpl) => tpl.maMauThiep === selectedTemplateId) ?? null,
    [templates, selectedTemplateId]
  );

  const selectedGiftBox = useMemo(
    () =>
      giftBoxes.find((box) => box.maHopQua === selectedGiftBoxId) ?? null,
    [giftBoxes, selectedGiftBoxId]
  );

  const availableOccasions = useMemo(() => {
    const set = new Set<string>();
    for (const tpl of templates) {
      if (tpl.dipLe && tpl.dipLe.trim().length > 0) {
        set.add(tpl.dipLe.trim());
      }
    }
    return Array.from(set);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((tpl) => {
      if (occasionFilter !== "all") {
        const tplDipLe = tpl.dipLe?.trim() ?? "";
        if (tplDipLe !== occasionFilter) {
          return false;
        }
      }
      if (tierFilter === "free" && tpl.goiPremium) {
        return false;
      }
      if (tierFilter === "premium" && !tpl.goiPremium) {
        return false;
      }
      return true;
    });
  }, [templates, occasionFilter, tierFilter]);

  const handleSelectTemplate = useCallback(
    (template: CardTemplateResponse) => {
      setMobileTab("canvas");
      setTool("templates");
      setQuickEdit(false);
      setSelectedTemplateId(template.maMauThiep);
      setDungGoiPremium(template.goiPremium);
      commitCanvasChange((prev) => {
        const parsed = parseTemplateCanvas(template);
        const original = selectedTemplate && parseTemplateCanvas(selectedTemplate);
        if (original && prev.title.text !== original.title.text) parsed.title.text = prev.title.text;
        if (original && prev.body.text !== original.body.text) parsed.body.text = prev.body.text;
        return {
          ...parsed,
          logo: prev.logo.url ? { ...prev.logo } : parsed.logo,
          signature: prev.signature.url ? { ...prev.signature } : parsed.signature,
        };
      });
    },
    [commitCanvasChange, selectedTemplate, setMobileTab]
  );

  const handleResetLayout = useCallback(() => {
    if (selectedTemplate) {
      commitCanvasChange(() => parseTemplateCanvas(selectedTemplate));
    } else {
      commitCanvasChange(() => createDefaultCanvasState());
    }
    handleSelectLayer("title");
  }, [commitCanvasChange, selectedTemplate, handleSelectLayer]);

  const handleLogoFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) {
        return;
      }

      setLogoError(null);

      if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
        setLogoError("Chỉ hỗ trợ ảnh logo định dạng PNG hoặc JPG.");
        return;
      }

      if (file.size > MAX_LOGO_SIZE_BYTES) {
        setLogoError("Dung lượng ảnh logo không được vượt quá 5MB.");
        return;
      }

      if (!isAuthenticated) {
        setLogoError("Vui lòng đăng nhập trước khi tải logo lên máy chủ.");
        return;
      }

      setIsUploadingLogo(true);
      try {
        const uploaded = await uploadDesignMedia(file, "logo");
        commitCanvasChange((prev) => ({
          ...prev,
          logo: {
            ...prev.logo,
            url: uploaded.url,
          },
        }));
        setSelectedLayer("logo");
      } catch (error: unknown) {
        if (error instanceof ApiClientError) {
          setLogoError(error.message);
        } else {
          setLogoError(getFriendlyErrorMessage(error));
        }
      } finally {
        setIsUploadingLogo(false);
      }
    },
    [commitCanvasChange, isAuthenticated]
  );

  const handleApplySignature = useCallback(
    (uploadedUrl: string) => {
      commitCanvasChange((prev) => ({
        ...prev,
        signature: {
          ...prev.signature,
          url: uploadedUrl,
        },
      }));
      setSelectedLayer("signature");
    },
    [commitCanvasChange]
  );

  const isMusicDisabled =
    loiChuc.trim().length === 0 && duongDanVideo.trim().length === 0;

  const isPremiumActive = premiumStatus?.conHieuLuc === true;
  const templateUnitSurcharge = selectedTemplate?.phuPhiPremium ?? 0;
  const effectiveUnitSurcharge =
    !dungGoiPremium || isPremiumActive ? 0 : templateUnitSurcharge;
  const estimatedTotalSurcharge = effectiveUnitSurcharge * qty;

  const isSaveDisabled = isSaving || !selectedGiftBox || !selectedTemplate;

  const saveActionHint = useMemo(() => {
    if (isSaving) {
      return "Đang lưu thiệp...";
    }
    if (!selectedGiftBox && !selectedTemplate) {
      return "Vui lòng chọn hộp quà và mẫu thiệp để lưu thiết kế.";
    }
    if (!selectedGiftBox) {
      return productsFetchError
        ? "Chưa tải được hộp quà hỗ trợ cá nhân hóa. Nhấn 'Thử tải lại' phía trên."
        : "Vui lòng chọn hộp quà hỗ trợ cá nhân hóa trước khi lưu.";
    }
    if (!selectedTemplate) {
      return "Vui lòng chọn một mẫu thiệp trước khi lưu.";
    }
    if (!authLoading && !isAuthenticated) {
      return "Đăng nhập để lưu thiết kế và tạo mã QR lời chúc.";
    }
    return null;
  }, [
    authLoading,
    isAuthenticated,
    isSaving,
    productsFetchError,
    selectedGiftBox,
    selectedTemplate,
  ]);

  const handleSaveDesign = useCallback(
    async (alsoAddToCart: boolean) => {
      setSaveFeedbackError(null);
      setAuthWarningVisible(false);

      if (!isAuthenticated) {
        setAuthWarningVisible(true);
        return;
      }

      if (!selectedGiftBox) {
        setSaveFeedbackError(
          "Vui lòng chọn một hộp quà hỗ trợ cá nhân hóa trước khi lưu."
        );
        return;
      }

      if (!selectedTemplate) {
        setSaveFeedbackError("Vui lòng chọn một mẫu thiệp trước khi lưu.");
        return;
      }

      const trimmedName = tenThietKe.trim();
      const trimmedSender = tenNguoiGui.trim();
      const trimmedReceiver = tenNguoiNhan.trim();
      const trimmedGreeting = loiChuc.trim();
      const trimmedVideo = duongDanVideo.trim();
      const trimmedMusic = isMusicDisabled ? "" : nhacNenUrl.trim();

      if (trimmedName.length > 150) {
        setSaveFeedbackError("Tên thiết kế không được vượt quá 150 ký tự.");
        return;
      }

      if (trimmedSender.length > 120) {
        setSaveFeedbackError("Tên người gửi không được vượt quá 120 ký tự.");
        return;
      }

      if (trimmedReceiver.length > 120) {
        setSaveFeedbackError("Tên người nhận không được vượt quá 120 ký tự.");
        return;
      }

      if (trimmedGreeting.length > 2000) {
        setSaveFeedbackError("Lời chúc QR không được vượt quá 2.000 ký tự.");
        return;
      }

      if (trimmedVideo.length > 0) {
        if (trimmedVideo.length > 255) {
          setSaveFeedbackError(
            "Liên kết video không được vượt quá 255 ký tự."
          );
          return;
        }
        if (!isValidHttpsUrl(trimmedVideo)) {
          setSaveFeedbackError(
            "Liên kết video phải là đường dẫn HTTPS hợp lệ (bắt đầu bằng https://)."
          );
          return;
        }
      }

      if (trimmedMusic.length > 0) {
        if (trimmedMusic.length > 255) {
          setSaveFeedbackError(
            "Đường dẫn nhạc nền không được vượt quá 255 ký tự."
          );
          return;
        }
        if (!isValidHttpsUrl(trimmedMusic)) {
          setSaveFeedbackError(
            "Đường dẫn nhạc nền phải là liên kết HTTPS hợp lệ (bắt đầu bằng https://)."
          );
          return;
        }
      }

      setIsSaving(true);
      setSavingMode(alsoAddToCart ? "save-cart" : "save");

      try {
        let previewUrl: string | null = null;
        const previewBlob = await stageRef.current?.exportPreviewBlob();

        if (previewBlob) {
            try {
                const previewFile = new File([previewBlob], "thiep-xem-truoc.png", {
                    type: "image/png",
                });
                const uploadedPreview = await uploadDesignMedia(
                    previewFile,
                    "preview"
                );
                previewUrl = uploadedPreview.url;
            } catch (uploadError: unknown) {
                const isUploadUnavailable =
                    uploadError instanceof ApiClientError &&
                    (uploadError.status === 503 ||
                        uploadError.code === "UPLOAD_UNAVAILABLE");

                if (!isUploadUnavailable) {
                    throw uploadError;
                }
                previewUrl = null;
             }
         }

         const payload: DesignCreateRequest = {
             maHopQua: selectedGiftBox.maHopQua,
             maMauThiep: selectedTemplate.maMauThiep,
             tenThietKe: trimmedName.length > 0 ? trimmedName : null,
             duLieuCanvas: serializeCanvasState(canvasState),
             urlLogo: canvasState.logo.url,
             urlChuKy: canvasState.signature.url,
             anhXemTruocUrl: previewUrl,
             dungGoiPremium,
             tenNguoiGui: trimmedSender.length > 0 ? trimmedSender : null,
             tenNguoiNhan: trimmedReceiver.length > 0 ? trimmedReceiver : null,
             loiChuc: trimmedGreeting.length > 0 ? trimmedGreeting : null,
             duongDanVideo: trimmedVideo.length > 0 ? trimmedVideo : null,
             nhacNenUrl: trimmedMusic.length > 0 ? trimmedMusic : null,
         };

        const createdDesign = await createDesign(payload);
        setSavedDesignsRefreshKey((prev) => prev + 1);

        let addedToCart = false;
        let cartErr: string | null = null;

        if (alsoAddToCart) {
          try {
            const added = await addItemToCart({
              maHopQua: selectedGiftBox.maHopQua,
              maThietKe: createdDesign.maThietKe,
              soLuong: qty,
            });
            dispatchCartUpdated(added.tongSoLuongGio);
            addedToCart = true;
          } catch (cartErrorUnknown: unknown) {
            if (cartErrorUnknown instanceof ApiClientError) {
              cartErr = cartErrorUnknown.message;
            } else {
              cartErr = getFriendlyErrorMessage(cartErrorUnknown);
            }
          }
        }

        setSavedResult(createdDesign);
        setResultAddedToCart(addedToCart);
        setResultCartError(cartErr);
        setResultModalOpen(true);
      } catch (error: unknown) {
        if (error instanceof ApiClientError) {
          if (error.status === 401) {
            setAuthWarningVisible(true);
          } else {
            setSaveFeedbackError(error.message);
          }
        } else {
          setSaveFeedbackError(getFriendlyErrorMessage(error));
        }
      } finally {
        setIsSaving(false);
        setSavingMode(null);
      }
    },
    [
      canvasState,
      dungGoiPremium,
      duongDanVideo,
      isAuthenticated,
      isMusicDisabled,
      loiChuc,
      nhacNenUrl,
      qty,
      selectedGiftBox,
      selectedTemplate,
      setResultModalOpen,
      tenNguoiGui,
      tenNguoiNhan,
      tenThietKe,
    ]
  );

  const activeTextLayer = canvasState[textTarget];
  const premiumExpiryLabel = formatIsoDateOnly(premiumStatus?.hetHanLuc ?? null);

  const updateActiveTextLayer = useCallback(
    (patch: Partial<StudioCanvasState["title"]>) => {
      commitCanvasChange((prev) => ({
        ...prev,
        [textTarget]: {
          ...prev[textTarget],
          ...patch,
        },
      }));
    },
    [commitCanvasChange, textTarget]
  );

  const leftPanelContent = (
    <Card className="h-fit border-border">
      <CardContent className="p-3 sm:p-4">
        <Tabs value={tool} onValueChange={value => setTool(String(value))} className="w-full">
          <TabsList className="grid min-h-11 w-full grid-cols-5">
            <TabsTrigger value="templates" className="px-1 text-xs">
              Mẫu
            </TabsTrigger>
            <TabsTrigger value="text" className="px-1 text-xs">
              Chữ
            </TabsTrigger>
            <TabsTrigger value="media" className="px-1 text-xs">
              Logo/Ký
            </TabsTrigger>
            <TabsTrigger value="qr" className="px-1 text-xs">
              Mã QR
            </TabsTrigger>
            <TabsTrigger value="saved" className="px-1 text-xs">
              Đã lưu
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: MẪU THIỆP */}
          <TabsContent value="templates" className="mt-4 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="studio-occasion-filter" className="text-xs">
                Lọc theo dịp lễ
              </Label>
              <select
                id="studio-occasion-filter"
                value={occasionFilter}
                onChange={(e) => setOccasionFilter(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">Tất cả dịp lễ</option>
                {availableOccasions.map((dipLe) => (
                  <option key={dipLe} value={dipLe}>
                    {formatOccasionLabel(dipLe)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "all", label: "Tất cả" },
                  { id: "free", label: "Miễn phí" },
                  { id: "premium", label: "Premium" },
                ] as const
              ).map((option) => (
                <Button
                  key={option.id}
                  type="button"
                  size="sm"
                  variant={tierFilter === option.id ? "default" : "outline"}
                  onClick={() => setTierFilter(option.id)}
                  className="h-8 text-xs"
                >
                  {option.label}
                </Button>
              ))}
            </div>

            <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {filteredTemplates.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Chưa có mẫu phù hợp.
                </p>
              ) : (
                filteredTemplates.map((template) => {
                  const isSelected = template.maMauThiep === selectedTemplateId;
                  const previewSrc = resolveMediaUrl(template.anhXemTruocUrl);
                  const sample = previewSrc ? null : parseTemplateCanvas(template);

                  return (
                    <button
                      key={template.maMauThiep}
                      type="button"
                      onClick={() => handleSelectTemplate(template)}
                      className={cn(
                        "group w-full rounded-lg border p-2.5 text-left transition-all",
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card hover:border-primary/50"
                      )}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-muted">
                        {previewSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={previewSrc}
                            alt={template.tenMauThiep}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        ) : (
                          <div className="template-sample" style={{backgroundColor:sample?.backgroundColor,color:sample?.title.color,borderColor:sample?.borderColor}}><span>{sample?.title.text}</span></div>
                        )}

                        {template.goiPremium && (
                          <Badge className="absolute top-1.5 right-1.5 gap-1 bg-amber-500 text-[10px] text-white hover:bg-amber-600">
                            <Crown className="h-3 w-3" />
                            Premium
                          </Badge>
                        )}
                      </div>

                      <div className="mt-2">
                        <p className="line-clamp-1 text-sm font-medium text-foreground">
                          {template.tenMauThiep}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                          <span className="text-muted-foreground">
                            {formatOccasionLabel(template.dipLe)}
                          </span>
                          {template.goiPremium ? (
                            isPremiumActive ? (
                              <span className="font-semibold text-emerald-600">
                                0₫ với gói Premium
                              </span>
                            ) : (
                              <span className="font-semibold text-amber-600">
                                +{formatVnd(template.phuPhiPremium)}/hộp
                              </span>
                            )
                          ) : (
                            <span className="font-medium text-emerald-600">
                              Miễn phí
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </TabsContent>

          {/* TAB 2: CHỮ & FONT */}
          <TabsContent value="text" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={textTarget === "title" ? "default" : "outline"}
                onClick={() => {
                  setTextTarget("title");
                  setSelectedLayer("title");
                }}
              >
                <Type className="mr-1.5 h-3.5 w-3.5" />
                Tiêu đề
              </Button>
              <Button
                type="button"
                size="sm"
                variant={textTarget === "body" ? "default" : "outline"}
                onClick={() => {
                  setTextTarget("body");
                  setSelectedLayer("body");
                }}
              >
                <Layers className="mr-1.5 h-3.5 w-3.5" />
                Lời chúc
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-text-content" className="text-xs">
                {textTarget === "title"
                  ? "Tiêu đề trên thiệp"
                  : "Lời chúc trên thiệp"}
              </Label>
              <textarea
                ref={desktopEditor}
                id="studio-text-content"
                rows={textTarget === "title" ? 2 : 4}
                value={activeTextLayer.text}
                onChange={(e) => updateActiveTextLayer({ text: e.target.value })}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Nhập nội dung hiển thị trên mặt thiệp..."
              />
            </div>

            <div className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-2.5">
              <div className="grid grid-cols-[minmax(0,1fr)_82px] gap-2">
                <select
                  id="studio-font-family"
                  aria-label="Phông chữ"
                  value={activeTextLayer.fontFamily}
                  onChange={(e) =>
                    updateActiveTextLayer({
                      fontFamily: e.target.value as StudioFontFamily,
                    })
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {STUDIO_FONTS.map((font) => (
                    <option key={font.family} value={font.family}>
                      {font.label}
                    </option>
                  ))}
                </select>

                <select
                  id="studio-font-size"
                  aria-label="Cỡ chữ"
                  value={activeTextLayer.fontSize}
                  onChange={(e) =>
                    updateActiveTextLayer({ fontSize: Number(e.target.value) })
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-background px-2 py-1 text-sm font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {[16, 18, 20, 22, 24, 28, 32, 36, 42, 48, 56, 64, 72, 84, 96]
                    .concat(
                      [16, 18, 20, 22, 24, 28, 32, 36, 42, 48, 56, 64, 72, 84, 96].includes(activeTextLayer.fontSize)
                        ? []
                        : [activeTextLayer.fontSize]
                    )
                    .sort((a, b) => a - b)
                    .map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant={activeTextLayer.fontWeight === "bold" ? "default" : "outline"}
                  onClick={() =>
                    updateActiveTextLayer({
                      fontWeight: activeTextLayer.fontWeight === "bold" ? "normal" : "bold",
                    })
                  }
                  aria-label="In đậm"
                  title="In đậm"
                  className="h-8 w-8"
                >
                  <Bold className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant={activeTextLayer.fontStyle === "italic" ? "default" : "outline"}
                  onClick={() =>
                    updateActiveTextLayer({
                      fontStyle: activeTextLayer.fontStyle === "italic" ? "normal" : "italic",
                    })
                  }
                  aria-label="In nghiêng"
                  title="In nghiêng"
                  className="h-8 w-8"
                >
                  <Italic className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant={activeTextLayer.underline ? "default" : "outline"}
                  onClick={() =>
                    updateActiveTextLayer({
                      underline: !activeTextLayer.underline,
                    })
                  }
                  aria-label="Gạch chân"
                  title="Gạch chân"
                  className="h-8 w-8"
                >
                  <Underline className="h-3.5 w-3.5" />
                </Button>

                <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

                {(
                  [
                    { value: "left", icon: AlignLeft, label: "Căn trái" },
                    { value: "center", icon: AlignCenter, label: "Căn giữa" },
                    { value: "right", icon: AlignRight, label: "Căn phải" },
                  ] as ReadonlyArray<{
                    value: StudioTextAlign;
                    icon: typeof AlignLeft;
                    label: string;
                  }>
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <Button
                      key={item.value}
                      type="button"
                      size="icon"
                      variant={
                        activeTextLayer.align === item.value
                          ? "default"
                          : "outline"
                      }
                      onClick={() =>
                        updateActiveTextLayer({ align: item.value })
                      }
                      aria-label={item.label}
                      title={item.label}
                      className="h-8 w-8"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </Button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <input
                    id="studio-text-color"
                    type="color"
                    aria-label="Chọn màu chữ"
                    value={activeTextLayer.color}
                    onChange={(e) =>
                      updateActiveTextLayer({ color: e.target.value })
                    }
                    className="h-7 w-7 cursor-pointer rounded border border-input bg-background p-0.5"
                  />
                  {TEXT_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateActiveTextLayer({ color: hex })}
                      aria-label={`Màu chữ ${hex}`}
                      className={cn(
                        "h-5 w-5 rounded-full border border-black/20 transition",
                        activeTextLayer.color.toUpperCase() === hex
                          ? "ring-2 ring-primary ring-offset-1"
                          : "hover:scale-110"
                      )}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-border/60 pt-2">
                <Label htmlFor="studio-line-height" className="shrink-0 text-xs text-muted-foreground">
                  Giãn dòng ({activeTextLayer.lineHeight.toFixed(1)})
                </Label>
                <input
                  id="studio-line-height"
                  type="range"
                  min={1.0}
                  max={2.0}
                  step={0.1}
                  value={activeTextLayer.lineHeight}
                  onChange={(e) =>
                    updateActiveTextLayer({ lineHeight: Number(e.target.value) })
                  }
                  className="w-full accent-primary"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="studio-bg-color" className="text-xs">
                  Màu nền thiệp
                </Label>
                <input
                  id="studio-bg-color"
                  type="color"
                  value={canvasState.backgroundColor}
                  onChange={(e) =>
                    commitCanvasChange((prev) => ({
                      ...prev,
                      backgroundColor: e.target.value,
                      backgroundGradientTo: null,
                    }))
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-input bg-background p-0.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BACKGROUND_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() =>
                      commitCanvasChange((prev) => ({
                        ...prev,
                        backgroundColor: swatch.bg,
                        backgroundGradientTo: swatch.grad,
                        borderColor: swatch.border,
                        title: { ...prev.title, color: readableInk(swatch.bg, prev.title.color) },
                        body: { ...prev.body, color: readableInk(swatch.bg, prev.body.color) },
                      }))
                    }
                    className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1.5 min-h-10 text-xs text-foreground hover:border-primary"
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.bg }}
                    />
                    <span className="truncate">{swatch.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Kiểu &amp; màu khung viền</Label>
                <input
                  id="studio-border-color"
                  type="color"
                  aria-label="Màu khung viền"
                  value={canvasState.borderColor}
                  onChange={(e) =>
                    commitCanvasChange((prev) => ({
                      ...prev,
                      borderColor: e.target.value,
                    }))
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-input bg-background p-0.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BORDER_STYLE_OPTIONS.map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={
                      canvasState.borderStyle === opt.value
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      commitCanvasChange((prev) => ({
                        ...prev,
                        borderStyle: opt.value,
                      }))
                    }
                    className="h-8 text-xs"
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <Label className="text-xs">Ảnh nền họa tiết</Label>
              <div className="grid grid-cols-3 gap-1.5">
                {CARD_BG_PHOTO_PRESETS.map((preset) => {
                  const selected = (canvasState.backgroundImageUrl ?? null) === preset.url;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        commitCanvasChange((prev) => ({
                          ...prev,
                          backgroundImageUrl: preset.url,
                          backgroundImageOpacity: preset.url
                            ? Math.max(0.3, prev.backgroundImageOpacity || 0.4)
                            : 0.3,
                        }))
                      }
                      className={cn(
                        "relative h-12 overflow-hidden rounded-md border text-[11px] font-medium transition",
                        selected
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border hover:border-primary/60"
                      )}
                    >
                      {preset.url ? (
                        <>
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-1 text-left leading-tight text-white">
                            {preset.label}
                          </span>
                        </>
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-muted/40 text-muted-foreground">
                          Không ảnh
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {canvasState.backgroundImageUrl && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="studio-bg-opacity">Độ rõ ảnh nền</Label>
                    <span className="text-muted-foreground">
                      {Math.round(canvasState.backgroundImageOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    id="studio-bg-opacity"
                    type="range"
                    min={0.1}
                    max={0.85}
                    step={0.05}
                    value={canvasState.backgroundImageOpacity}
                    onChange={(e) =>
                      commitCanvasChange((prev) => ({
                        ...prev,
                        backgroundImageOpacity: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-primary"
                  />
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 3: LOGO & CHỮ KÝ */}
          <TabsContent value="media" className="mt-4 space-y-5">
            {/* Logo doanh nghiệp */}
            <div className="space-y-2.5 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">
                  Logo doanh nghiệp
                </span>
                {canvasState.logo.url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      commitCanvasChange((prev) => ({
                        ...prev,
                        logo: { ...prev.logo, url: null },
                      }))
                    }
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Gỡ logo
                  </Button>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                Hỗ trợ PNG, JPG tối đa 5MB. Kéo trực tiếp logo trên thiệp để đổi
                vị trí.
              </p>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => void handleLogoFileChange(e)}
                className="hidden"
              />

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                disabled={isUploadingLogo}
                onClick={() => logoInputRef.current?.click()}
              >
                {isUploadingLogo ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang tải logo...
                  </>
                ) : (
                  <>
                    <ImagePlus className="mr-2 h-4 w-4" />
                    {canvasState.logo.url ? "Đổi ảnh logo" : "Tải lên logo"}
                  </>
                )}
              </Button>

              {logoError && (
                <p role="alert" className="text-xs text-destructive">
                  {logoError}
                </p>
              )}

              {canvasState.logo.url && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="studio-logo-size">Kích thước logo</Label>
                    <span className="text-muted-foreground">
                      {canvasState.logo.width}px
                    </span>
                  </div>
                  <input
                    id="studio-logo-size"
                    type="range"
                    min={64}
                    max={380}
                    value={canvasState.logo.width}
                    onChange={(e) => {
                      const nextWidth = Number(e.target.value);
                      const nextHeight = Math.round(nextWidth * 0.7);
                      commitCanvasChange((prev) => ({
                        ...prev,
                        logo: {
                          ...prev.logo,
                          width: nextWidth,
                          height: nextHeight,
                        },
                      }));
                    }}
                    className="w-full accent-primary"
                  />
                </div>
              )}
            </div>

            {/* Chữ ký điện tử */}
            <div className="space-y-2.5 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">
                  Chữ ký điện tử
                </span>
                {canvasState.signature.url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      commitCanvasChange((prev) => ({
                        ...prev,
                        signature: { ...prev.signature, url: null },
                      }))
                    }
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Gỡ chữ ký
                  </Button>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                Ký trực tiếp trên bảng ký điện tử và gắn lên thiệp với nền trong
                suốt.
              </p>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setSignatureModalOpen(true)}
              >
                <PenTool className="mr-2 h-4 w-4" />
                {canvasState.signature.url ? "Ký lại chữ ký" : "Mở bảng ký tên"}
              </Button>

              {canvasState.signature.url && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="studio-signature-size">
                      Kích thước chữ ký
                    </Label>
                    <span className="text-muted-foreground">
                      {canvasState.signature.width}px
                    </span>
                  </div>
                  <input
                    id="studio-signature-size"
                    type="range"
                    min={100}
                    max={440}
                    value={canvasState.signature.width}
                    onChange={(e) => {
                      const nextWidth = Number(e.target.value);
                      const nextHeight = Math.round(nextWidth * 0.52);
                      commitCanvasChange((prev) => ({
                        ...prev,
                        signature: {
                          ...prev.signature,
                          width: nextWidth,
                          height: nextHeight,
                        },
                      }));
                    }}
                    className="w-full accent-primary"
                  />
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 4: ĐÃ LƯU & YÊU THÍCH */}
          <TabsContent value="saved" className="mt-4">
            <SavedDesignsTab
              isAuthenticated={isAuthenticated}
              refreshKey={savedDesignsRefreshKey}
              templates={templates}
              onUseTemplate={handleSelectTemplate}
              premiumStatus={premiumStatus}
              onPremiumStatusUpdated={setPremiumStatus}
              onRequestPremiumUpgrade={handleOpenPremiumUpgrade}
            />
          </TabsContent>

          <TabsContent value="qr" className="mt-4 space-y-3.5">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Người nhận quét mã QR trên thiệp để xem lời chúc hoặc video.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="studio-sender" className="text-xs">Tên người gửi</Label>
              <Input
                id="studio-sender"
                value={tenNguoiGui}
                maxLength={120}
                onChange={(e) => setTenNguoiGui(e.target.value)}
                placeholder="Nhập tên cá nhân hoặc công ty"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-receiver" className="text-xs">Tên người nhận</Label>
              <Input
                id="studio-receiver"
                value={tenNguoiNhan}
                maxLength={120}
                onChange={(e) => setTenNguoiNhan(e.target.value)}
                placeholder="Nhập tên người nhận"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-greeting" className="text-xs">Lời chúc trên trang QR</Label>
              <textarea
                id="studio-greeting"
                rows={4}
                maxLength={2000}
                value={loiChuc}
                onChange={(e) => setLoiChuc(e.target.value)}
                placeholder="Viết lời chúc gửi người nhận khi quét mã..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-video-url" className="text-xs">Đường dẫn video</Label>
              <Input
                id="studio-video-url"
                type="url"
                maxLength={255}
                value={duongDanVideo}
                onChange={(e) => setDuongDanVideo(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
              />
              {duongDanVideo.trim().length > 0 &&
                !isValidHttpsUrl(duongDanVideo.trim()) && (
                  <p className="text-xs text-destructive">
                    Đường dẫn cần bắt đầu bằng https://
                  </p>
                )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-music-url" className="text-xs">Nhạc nền</Label>
              <Input
                id="studio-music-url"
                type="url"
                maxLength={255}
                value={nhacNenUrl}
                disabled={isMusicDisabled}
                onChange={(e) => setNhacNenUrl(e.target.value)}
                placeholder="https://..."
              />
              {!isMusicDisabled &&
                nhacNenUrl.trim().length > 0 &&
                !isValidHttpsUrl(nhacNenUrl.trim()) && (
                  <p className="text-xs text-destructive">
                    Đường dẫn cần bắt đầu bằng https://
                  </p>
                )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );

  const centerPanelContent = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-muted-foreground">
            Sửa
          </span>
          {(
            [
              { id: "title", label: "Tiêu đề", visible: true },
              { id: "body", label: "Lời chúc", visible: true },
              {
                id: "logo",
                label: "Logo",
                visible: Boolean(canvasState.logo.url),
              },
              {
                id: "signature",
                label: "Chữ ký",
                visible: Boolean(canvasState.signature.url),
              },
            ] as ReadonlyArray<{
              id: StudioLayerId;
              label: string;
              visible: boolean;
            }>
          )
            .filter((item) => item.visible)
            .map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={selectedLayer === item.id ? "default" : "ghost"}
                onClick={() => editLayer(item.id)}
                aria-pressed={selectedLayer === item.id}
                className="min-h-10 px-3 text-sm"
              >
                {item.label}
              </Button>
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-background px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))}
              disabled={zoom <= ZOOM_MIN}
              aria-label="Thu nhỏ"
              className="grid h-8 w-8 place-items-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <input
              type="range"
              min={ZOOM_MIN}
              max={ZOOM_MAX}
              step={5}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Mức thu phóng thiệp"
              className="hidden w-20 accent-primary sm:block"
            />
            <button
              type="button"
              onClick={() => setZoom(100)}
              title="Đưa về 100%"
              className="min-w-[44px] rounded px-1.5 py-1 text-center text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))}
              disabled={zoom >= ZOOM_MAX}
              aria-label="Phóng to"
              className="grid h-8 w-8 place-items-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button
            type="button"
            size="sm"
            variant={showBleedGuide ? "secondary" : "outline"}
            onClick={() => setShowBleedGuide((prev) => !prev)}
            className="h-9 px-2.5 text-xs"
          >
            <Eye className="mr-1.5 h-3.5 w-3.5" />
            Khung an toàn
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleResetLayout}
            className="h-9 px-2.5 text-xs"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Đặt lại
          </Button>
        </div>
      </div>

      <CardCanvasStage
        ref={stageRef}
        state={canvasState}
        selectedLayer={selectedLayer}
        onSelectLayer={handleSelectLayer}
        onEditLayer={editLayer}
        onMoveLayer={handleMoveLayer}
        onDragStart={handleLayerDragStart}
        onDragEnd={handleLayerDragEnd}
        zoom={zoom}
        showBleedGuide={showBleedGuide}
      />

      {quickEdit && (
        <div className="rounded-xl border border-border bg-card p-3 lg:hidden">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="quick-card-text" className="text-sm font-semibold">
              {textTarget === "title" ? "Tiêu đề trên thiệp" : "Lời chúc trên thiệp"}
            </label>
            <button type="button" className="min-h-11 px-3 text-sm font-semibold text-primary"
              onClick={() => setQuickEdit(false)}>Xong</button>
          </div>
          <textarea id="quick-card-text" ref={mobileEditor} rows={textTarget === "title" ? 2 : 4}
            className="block w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:ring-2 focus-visible:ring-ring"
            value={activeTextLayer.text}
            onChange={event => updateActiveTextLayer({ text: event.target.value })}
            onKeyDown={event => { if (event.key === "Escape") setQuickEdit(false); }}/>
        </div>
      )}
      <p className="text-center text-sm text-muted-foreground">
        Chạm vào chữ để sửa. Kéo để đổi vị trí.
      </p>
    </div>
  );

  const rightPanelContent = (
    <div className="space-y-4">
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary" />
            Lời chúc qua mã QR
          </CardTitle>
          <CardDescription className="text-xs">
            Người nhận quét mã để đọc lời chúc hoặc xem video. Phần này không in lên mặt thiệp.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="studio-sender">Tên người gửi</Label>
              <span className="text-muted-foreground">
                {tenNguoiGui.length}/120
              </span>
            </div>
            <Input
              id="studio-sender"
              value={tenNguoiGui}
              maxLength={120}
              onChange={(e) => setTenNguoiGui(e.target.value)}
              placeholder="VD: Công ty TNHH Minh An"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="studio-receiver">Tên người nhận</Label>
              <span className="text-muted-foreground">
                {tenNguoiNhan.length}/120
              </span>
            </div>
            <Input
              id="studio-receiver"
              value={tenNguoiNhan}
              maxLength={120}
              onChange={(e) => setTenNguoiNhan(e.target.value)}
              placeholder="VD: Quý đối tác & Anh/Chị..."
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="studio-greeting">Lời chúc trên trang QR</Label>
              <span className="text-muted-foreground">
                {loiChuc.length}/2000
              </span>
            </div>
            <textarea
              id="studio-greeting"
              rows={4}
              maxLength={2000}
              value={loiChuc}
              onChange={(e) => setLoiChuc(e.target.value)}
              placeholder="Viết lời chúc dài gửi người nhận khi quét mã QR..."
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="studio-video-url">Liên kết video (HTTPS)</Label>
              <span className="text-muted-foreground">
                {duongDanVideo.length}/255
              </span>
            </div>
            <Input
              id="studio-video-url"
              type="url"
              maxLength={255}
              value={duongDanVideo}
              onChange={(e) => setDuongDanVideo(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
            />
            {duongDanVideo.trim().length > 0 &&
              !isValidHttpsUrl(duongDanVideo.trim()) && (
                <p className="text-xs text-destructive">
                  Đường dẫn video phải bắt đầu bằng https://
                </p>
              )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="studio-music-url">Nhạc nền QR (HTTPS)</Label>
              <span className="text-muted-foreground">
                {nhacNenUrl.length}/255
              </span>
            </div>
            <Input
              id="studio-music-url"
              type="url"
              maxLength={255}
              value={nhacNenUrl}
              disabled={isMusicDisabled}
              onChange={(e) => setNhacNenUrl(e.target.value)}
              placeholder="https://..."
            />
            {isMusicDisabled ? (
              <p className="text-xs text-muted-foreground">
                Nhập lời chúc hoặc liên kết video HTTPS trước để bật tùy chọn
                nhạc nền cho trang QR.
              </p>
            ) : (
              nhacNenUrl.trim().length > 0 &&
              !isValidHttpsUrl(nhacNenUrl.trim()) && (
                <p className="text-xs text-destructive">
                  Đường dẫn nhạc nền phải bắt đầu bằng https://
                </p>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tóm tắt phụ phí Premium */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between text-base">
            <span>Phụ phí dự kiến</span>
            {dungGoiPremium ? (
              <Badge variant="secondary" className="gap-1">
                <Crown className="h-3 w-3 text-amber-500" />
                Mẫu Premium
              </Badge>
            ) : (
              <Badge variant="outline">Mẫu Miễn phí</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Phụ phí / hộp quà</span>
            <span className="font-semibold text-foreground">
              {effectiveUnitSurcharge === 0
                ? "0₫"
                : `${formatVnd(effectiveUnitSurcharge)}/hộp`}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              Tạm tính ({qty} hộp)
            </span>
            <span className="text-base font-bold text-primary">
              {formatVnd(estimatedTotalSurcharge)}
            </span>
          </div>

          {isPremiumActive && dungGoiPremium && (
            <p className="rounded-md bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Bạn đang có gói Premium hiệu lực
              {premiumExpiryLabel ? ` đến ${premiumExpiryLabel}` : ""} — miễn
              phí toàn bộ mẫu thiệp Premium.
            </p>
          )}

          <p className="text-xs leading-relaxed text-muted-foreground">
            Miễn phụ phí khi gói Premium còn hạn hoặc tiền hàng sau chiết khấu đạt {formatVnd(FREE_PREMIUM_THRESHOLD_VND)}.
          </p>
        </CardContent>
      </Card>
    </div>
  );

  if (isLoadingInitial) {
    return (
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">
          Đang tải không gian thiết kế thiệp Quà Tặng Việt...
        </p>
      </div>
    );
  }

  return (
    <div className="shop-studio mx-auto max-w-[1536px] space-y-4 px-4 py-6">
      <h1 className="shop-heading">Thiết kế thiệp</h1>
      {/* Banner cảnh báo hộp quà không hỗ trợ cá nhân hóa */}
      {nonCustomizableWarning && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold text-foreground">
                Hộp quà &ldquo;{nonCustomizableWarning.tenHopQua}&rdquo; chưa hỗ
                trợ cá nhân hóa thiệp.
              </p>
              <p className="text-xs text-muted-foreground">
                Chọn hộp khác trong danh sách bên dưới.
              </p>
            </div>
          </div>
          <Link
            href={
              nonCustomizableWarning.dipLe
                ? `/products?dipLe=${encodeURIComponent(nonCustomizableWarning.dipLe)}`
                : "/products"
            }
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Xem hộp quà hỗ trợ thiệp
          </Link>
        </div>
      )}

      {/* Banner lỗi nạp dữ liệu kèm nút Thử tải lại */}
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{loadError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadStudioBootstrap()}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Thử tải lại
          </Button>
        </div>
      )}

      {/* Thanh công cụ trên cùng (Toolbar) */}
      <div className="rounded-xl border border-border bg-card p-3.5 shadow-xs">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Chọn hộp quà + Số lượng + Tên thiết kế */}
          <div className="grid flex-1 grid-cols-[80px_minmax(0,1fr)] gap-2.5 sm:grid-cols-12">
            <div className="col-span-2 sm:col-span-5">
              <Label
                htmlFor="studio-giftbox-select"
                className="mb-1 block text-xs text-muted-foreground"
              >
                Hộp quà
              </Label>
              {selectedGiftBox && <Activity action="open_editor" id={selectedGiftBox.maHopQua}/>}
              <select
                id="studio-giftbox-select"
                value={selectedGiftBoxId ?? ""}
                onChange={(e) => {
                  const parsed = Number(e.target.value);
                  setSelectedGiftBoxId(Number.isFinite(parsed) ? parsed : null);
                }}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {giftBoxes.length === 0 && (
                  <option value="">
                    {productsFetchError
                      ? "Chưa tải được danh sách hộp quà"
                      : "Không có hộp quà hỗ trợ cá nhân hóa"}
                  </option>
                )}
                {giftBoxes.map((box) => (
                  <option key={box.maHopQua} value={box.maHopQua}>
                    {box.tenHopQua}
                    {box.giaBan !== null ? ` · ${formatVnd(box.giaBan)}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <Label
                htmlFor="studio-qty-input"
                className="mb-1 block text-xs text-muted-foreground"
              >
                Số lượng
              </Label>
              <Input
                id="studio-qty-input"
                type="number"
                min={1}
                step={1}
                value={qty}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  setQty(Number.isFinite(parsed) && parsed >= 1 ? parsed : 1);
                }}
                className="h-9"
              />
            </div>

            <div className="sm:col-span-5">
              <Label
                htmlFor="studio-design-name"
                className="mb-1 block text-xs text-muted-foreground"
              >
                Tên thiết kế
              </Label>
              <Input
                id="studio-design-name"
                maxLength={150}
                value={tenThietKe}
                onChange={(e) => setTenThietKe(e.target.value)}
                placeholder="Nhập tên thiết kế"
                className="h-9"
              />
            </div>
          </div>

          {/* Undo/Redo + Trạng thái Premium + Nút Lưu */}
          <div className="flex flex-wrap items-center gap-2 xl:pt-5">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleUndo}
                disabled={pastHistory.length === 0 || isSaving}
                aria-label="Hoàn tác"
                title="Hoàn tác"
                className="h-9 w-9"
              >
                <Undo2 className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleRedo}
                disabled={futureHistory.length === 0 || isSaving}
                aria-label="Làm lại"
                title="Làm lại"
                className="h-9 w-9"
              >
                <Redo2 className="h-4 w-4" />
              </Button>
            </div>

            {isPremiumActive ? (
              <Badge className="h-9 gap-1.5 bg-amber-500/15 px-3 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300">
                <Crown className="h-3.5 w-3.5" />
                {premiumExpiryLabel
                  ? `Premium đến ${premiumExpiryLabel}`
                  : "Đang dùng gói Premium"}
              </Badge>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 border-amber-500/50 text-xs text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                onClick={handleOpenPremiumUpgrade}
              >
                <Crown className="h-3.5 w-3.5" />
                Nâng cấp Premium
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              disabled={isSaveDisabled}
              title={saveActionHint ?? "Lưu thiết kế hiện tại"}
              onClick={() => void handleSaveDesign(false)}
            >
              {isSaving && savingMode === "save" ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Lưu thiệp
            </Button>

            <Button
              type="button"
              size="sm"
              className="h-9"
              disabled={isSaveDisabled}
              title={saveActionHint ?? "Lưu thiết kế và thêm hộp quà vào giỏ hàng"}
              onClick={() => void handleSaveDesign(true)}
            >
              {isSaving && savingMode === "save-cart" ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="mr-1.5 h-4 w-4" />
              )}
              Thêm vào giỏ
            </Button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            {dungGoiPremium ? (
              <Badge variant="secondary" className="gap-1">
                <Crown className="h-3 w-3 text-amber-500" />
                {effectiveUnitSurcharge === 0
                  ? "Mẫu Premium · Miễn phụ phí"
                  : `Mẫu Premium · Phụ phí ${formatVnd(effectiveUnitSurcharge)}/hộp (tạm tính ${formatVnd(estimatedTotalSurcharge)})`}
              </Badge>
            ) : (
              <Badge variant="outline">Mẫu miễn phí · Phụ phí 0đ</Badge>
            )}
          </div>
          {saveActionHint && <span>{saveActionHint}</span>}
        </div>

        {authWarningVisible && (
          <div
            role="alert"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-sm text-foreground"
          >
            <span>
              Đăng nhập để lưu thiệp.
            </span>
            <Link href="/login?next=/studio" className={buttonVariants({ size: "sm" })}>
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {saveFeedbackError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {saveFeedbackError}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-5 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0">{leftPanelContent}</div>
        <div className="min-w-0">{centerPanelContent}</div>
      </div>


      <SignaturePadModal
        open={signatureModalOpen}
        onClose={() => setSignatureModalOpen(false)}
        onApplySignature={handleApplySignature}
        isAuthenticated={isAuthenticated}
      />

      {/* Modal nâng cấp gói Premium 30 ngày */}
      <PremiumUpgradeModal
        open={premiumModalOpen}
        onClose={() => setPremiumModalOpen(false)}
        premiumStatus={premiumStatus}
        onStatusRefreshed={setPremiumStatus}
      />

      {/* Modal kết quả sau khi lưu thiết kế */}
      <DesignResultModal
        open={resultModalOpen}
        onClose={() => setResultModalOpen(false)}
        result={savedResult}
        maHopQua={selectedGiftBox?.maHopQua ?? 0}
        tenHopQua={selectedGiftBox?.tenHopQua ?? "Hộp quà tặng"}
        soLuong={qty}
        initialAddedToCart={resultAddedToCart}
        initialCartError={resultCartError}
      />
    </div>
  );
}