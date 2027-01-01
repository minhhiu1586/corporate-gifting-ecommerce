"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ApiClientError,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  createAdminProduct,
  updateAdminProduct,
} from "@/services/admin-service";
import { catalogService } from "@/services/catalog-service";
import type {
  AdminProductCreateRequest,
  AdminProductResponse,
  AdminProductUpdateRequest,
  JsonValue,
} from "@/types/admin";
import type {
  CategoryResponse,
  ProductSummaryResponse,
  QuantityDiscountDto,
} from "@/types/catalog";

interface AdminProductFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  product: ProductSummaryResponse | null;
  categories: ReadonlyArray<CategoryResponse>;
  onClose: () => void;
  onSaved: (saved: AdminProductResponse, mode: "create" | "edit") => void;
}

type DiscountMode = "default" | "disabled" | "custom";
type AudienceMode = "keep" | "clear" | "custom";

interface DiscountRowDraft {
  id: number;
  minQty: string;
  percent: string;
}

interface ProductFormErrors {
  maDanhMuc?: string;
  maSku?: string;
  tenHopQua?: string;
  duongDanSlug?: string;
  giaCoBan?: string;
  giaNiemYet?: string;
  tonKho?: string;
  trongLuongGram?: string;
  anhDaiDienUrl?: string;
  moTaNgan?: string;
  thanhPhanCombo?: string;
  chietKhauSoLuong?: string;
  doiTuongNhan?: string;
}

const MAX_AUDIENCE_TAGS = 8;

function isJsonValue(value: unknown): value is JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (typeof value === "number") {
    return Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every((item) => isJsonValue(item));
  }
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).every((entry) =>
      isJsonValue(entry)
    );
  }
  return false;
}

function parseJsonValueStrict(rawText: string): {
  ok: true;
  value: JsonValue | null;
} | {
  ok: false;
  error: string;
} {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!isJsonValue(parsed)) {
      return {
        ok: false,
        error: "JSON chứa giá trị không hợp lệ.",
      };
    }
    return { ok: true, value: parsed };
  } catch {
    return {
      ok: false,
      error:
        'JSON sai cú pháp. VD hợp lệ: [{"ten":"Trà Ô Long","soLuong":1}] hoặc ["Hộp bánh","Trà sen"].',
    };
  }
}

function stringifyComboForEdit(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return "";
  }
  if (typeof raw === "string") {
    return raw;
  }
  try {
    return JSON.stringify(raw, null, 2);
  } catch {
    return "";
  }
}

function mapProductFieldErrors(
  fields?: Record<string, string>
): ProductFormErrors {
  if (!fields) return {};
  const mapped: ProductFormErrors = {};
  if (fields.maDanhMuc) mapped.maDanhMuc = fields.maDanhMuc;
  if (fields.maSku) mapped.maSku = fields.maSku;
  if (fields.tenHopQua) mapped.tenHopQua = fields.tenHopQua;
  if (fields.duongDanSlug) mapped.duongDanSlug = fields.duongDanSlug;
  if (fields.giaCoBan) mapped.giaCoBan = fields.giaCoBan;
  if (fields.giaNiemYet) mapped.giaNiemYet = fields.giaNiemYet;
  if (fields.tonKho) mapped.tonKho = fields.tonKho;
  if (fields.trongLuongGram) mapped.trongLuongGram = fields.trongLuongGram;
  if (fields.anhDaiDienUrl) mapped.anhDaiDienUrl = fields.anhDaiDienUrl;
  if (fields.moTaNgan) mapped.moTaNgan = fields.moTaNgan;
  if (fields.thanhPhanCombo) mapped.thanhPhanCombo = fields.thanhPhanCombo;
  if (fields.chietKhauSoLuong)
    mapped.chietKhauSoLuong = fields.chietKhauSoLuong;
  if (fields.doiTuongNhan) mapped.doiTuongNhan = fields.doiTuongNhan;
  return mapped;
}

export function AdminProductFormModal({
  open,
  mode,
  product,
  categories,
  onClose,
  onSaved,
}: AdminProductFormModalProps) {
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [maDanhMuc, setMaDanhMuc] = useState<string>("");
  const [maSku, setMaSku] = useState<string>("");
  const [tenHopQua, setTenHopQua] = useState<string>("");
  const [duongDanSlug, setDuongDanSlug] = useState<string>("");
  const [giaCoBan, setGiaCoBan] = useState<string>("");
  const [giaNiemYet, setGiaNiemYet] = useState<string>("");
  const [tonKho, setTonKho] = useState<string>("0");
  const [trongLuongGram, setTrongLuongGram] = useState<string>("");
  const [trangThai, setTrangThai] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [choPhepCaNhanHoa, setChoPhepCaNhanHoa] = useState<boolean>(true);
  const [anhDaiDienUrl, setAnhDaiDienUrl] = useState<string>("");
  const [moTaNgan, setMoTaNgan] = useState<string>("");
  const [moTaChiTiet, setMoTaChiTiet] = useState<string>("");
  const [thanhPhanComboText, setThanhPhanComboText] = useState<string>("");

  const [discountMode, setDiscountMode] = useState<DiscountMode>("default");
  const [discountRows, setDiscountRows] = useState<DiscountRowDraft[]>([
    { id: 1, minQty: "10", percent: "5" },
  ]);
  const [nextRowId, setNextRowId] = useState<number>(2);

  const [audienceMode, setAudienceMode] = useState<AudienceMode>("custom");
  const [audienceTags, setAudienceTags] = useState<string[]>([]);
  const [audienceInput, setAudienceInput] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<ProductFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;

    setFieldErrors({});
    setSubmitError(null);
    setDetailError(null);
    setAudienceInput("");

    if (mode === "create") {
      const firstCategoryId = categories[0]?.maDanhMuc;
      setMaDanhMuc(firstCategoryId ? String(firstCategoryId) : "");
      setMaSku("");
      setTenHopQua("");
      setDuongDanSlug("");
      setGiaCoBan("");
      setGiaNiemYet("");
      setTonKho("0");
      setTrongLuongGram("");
      setTrangThai("ACTIVE");
      setChoPhepCaNhanHoa(true);
      setAnhDaiDienUrl("");
      setMoTaNgan("");
      setMoTaChiTiet("");
      setThanhPhanComboText("");
      setDiscountMode("default");
      setDiscountRows([
        { id: 1, minQty: "10", percent: "5" },
        { id: 2, minQty: "30", percent: "10" },
        { id: 3, minQty: "100", percent: "15" },
      ]);
      setNextRowId(4);
      setAudienceMode("custom");
      setAudienceTags([]);
      setIsLoadingDetail(false);
      return;
    }

    if (!product) return;

    // Đổ dữ liệu tóm tắt trước, sau đó nạp đầy đủ chi tiết qua getProductBySlug
    setMaDanhMuc(product.maDanhMuc ? String(product.maDanhMuc) : "");
    setMaSku(product.maSku);
    setTenHopQua(product.tenHopQua);
    setDuongDanSlug(product.duongDanSlug);
    setGiaCoBan(String(product.giaCoBan));
    setGiaNiemYet(product.giaNiemYet !== null ? String(product.giaNiemYet) : "");
    setTonKho(String(product.tonKho));
    setTrongLuongGram(
      product.trongLuongGram !== null ? String(product.trongLuongGram) : ""
    );
    setTrangThai(
      product.trangThai.trim().toUpperCase() === "INACTIVE"
        ? "INACTIVE"
        : "ACTIVE"
    );
    setChoPhepCaNhanHoa(product.choPhepCaNhanHoa);
    setAnhDaiDienUrl(product.anhDaiDienUrl ?? "");
    setMoTaNgan(product.moTaNgan ?? "");
    setMoTaChiTiet("");
    setThanhPhanComboText("");
    setDiscountMode("default");
    setAudienceMode("keep");
    setAudienceTags([]);

    let cancelled = false;
    const fetchDetail = async () => {
      setIsLoadingDetail(true);
      try {
        const detail = await catalogService.getProductBySlug(
          product.duongDanSlug
        );
        if (cancelled) return;

        const { hopQua } = detail;
        setMaDanhMuc(hopQua.maDanhMuc ? String(hopQua.maDanhMuc) : "");
        setMaSku(hopQua.maSku);
        setTenHopQua(hopQua.tenHopQua);
        setDuongDanSlug(hopQua.duongDanSlug);
        setGiaCoBan(String(hopQua.giaCoBan));
        setGiaNiemYet(
          hopQua.giaNiemYet !== null ? String(hopQua.giaNiemYet) : ""
        );
        setTonKho(String(hopQua.tonKho));
        setTrongLuongGram(
          hopQua.trongLuongGram !== null ? String(hopQua.trongLuongGram) : ""
        );
        setTrangThai(
          hopQua.trangThai.trim().toUpperCase() === "INACTIVE"
            ? "INACTIVE"
            : "ACTIVE"
        );
        setChoPhepCaNhanHoa(hopQua.choPhepCaNhanHoa);
        setAnhDaiDienUrl(hopQua.anhDaiDienUrl ?? "");
        setMoTaNgan(hopQua.moTaNgan ?? "");
        setMoTaChiTiet(detail.moTaChiTiet ?? "");
        setThanhPhanComboText(stringifyComboForEdit(detail.thanhPhanCombo));

        if (detail.chietKhauSoLuong.length > 0) {
          setDiscountRows(
            detail.chietKhauSoLuong.map((tier, index) => ({
              id: index + 1,
              minQty: String(tier.minQty),
              percent: String(tier.percent),
            }))
          );
          setNextRowId(detail.chietKhauSoLuong.length + 1);
        } else {
          setDiscountRows([{ id: 1, minQty: "10", percent: "5" }]);
          setNextRowId(2);
        }

        setAudienceTags(
          detail.doiTuongNhan.slice(0, MAX_AUDIENCE_TAGS)
        );
      } catch (error: unknown) {
        if (!cancelled) {
          setDetailError(getFriendlyErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDetail(false);
        }
      }
    };

    void fetchDetail();

    return () => {
      cancelled = true;
    };
  }, [open, mode, product, categories]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) {
    return null;
  }

  const handleAddDiscountRow = () => {
    setDiscountRows((prev) => [
      ...prev,
      { id: nextRowId, minQty: "", percent: "" },
    ]);
    setNextRowId((prev) => prev + 1);
  };

  const handleRemoveDiscountRow = (id: number) => {
    setDiscountRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleUpdateDiscountRow = (
    id: number,
    field: "minQty" | "percent",
    value: string
  ) => {
    setDiscountRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
    if (fieldErrors.chietKhauSoLuong) {
      setFieldErrors((prev) => ({ ...prev, chietKhauSoLuong: undefined }));
    }
  };

  const handleAddAudienceTag = () => {
    const trimmed = audienceInput.trim();
    if (trimmed.length === 0) return;

    if (audienceTags.length >= MAX_AUDIENCE_TAGS) {
      setFieldErrors((prev) => ({
        ...prev,
        doiTuongNhan: `Tối đa ${MAX_AUDIENCE_TAGS} nhãn đối tượng nhận.`,
      }));
      return;
    }

    const exists = audienceTags.some(
      (tag) => tag.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setAudienceInput("");
      return;
    }

    setAudienceTags((prev) => [...prev, trimmed]);
    setAudienceInput("");
    if (mode === "edit") {
      setAudienceMode("custom");
    }
    if (fieldErrors.doiTuongNhan) {
      setFieldErrors((prev) => ({ ...prev, doiTuongNhan: undefined }));
    }
  };

  const handleRemoveAudienceTag = (tagToRemove: string) => {
    setAudienceTags((prev) => prev.filter((tag) => tag !== tagToRemove));
    if (mode === "edit") {
      setAudienceMode("custom");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isLoadingDetail) return;

    setSubmitError(null);
    const errors: ProductFormErrors = {};

    const parsedCategoryId = Number(maDanhMuc);
    const trimmedSku = maSku.trim();
    const trimmedName = tenHopQua.trim();
    const trimmedSlug = duongDanSlug.trim();
    const parsedBasePrice = Number(giaCoBan);
    const parsedListPrice =
      giaNiemYet.trim().length > 0 ? Number(giaNiemYet) : null;
    const parsedStock = Number(tonKho);
    const parsedWeight =
      trongLuongGram.trim().length > 0 ? Number(trongLuongGram) : null;
    const trimmedImageUrl = anhDaiDienUrl.trim();
    const trimmedShortDesc = moTaNgan.trim();
    const trimmedDetailDesc = moTaChiTiet.trim();

    if (!Number.isInteger(parsedCategoryId) || parsedCategoryId < 1) {
      errors.maDanhMuc = "Vui lòng chọn danh mục hợp lệ.";
    }

    if (trimmedSku.length === 0) {
      errors.maSku = "Vui lòng nhập mã SKU.";
    } else if (trimmedSku.length > 40) {
      errors.maSku = "Mã SKU tối đa 40 ký tự.";
    }

    if (trimmedName.length === 0) {
      errors.tenHopQua = "Vui lòng nhập tên hộp quà.";
    } else if (trimmedName.length > 150) {
      errors.tenHopQua = "Tên hộp quà tối đa 150 ký tự.";
    }

    if (trimmedSlug.length > 160) {
      errors.duongDanSlug = "Đường dẫn slug tối đa 160 ký tự.";
    }

    if (!Number.isFinite(parsedBasePrice) || parsedBasePrice < 1) {
      errors.giaCoBan = "Giá cơ bản phải lớn hơn hoặc bằng 1.";
    }

    if (
      parsedListPrice !== null &&
      (!Number.isFinite(parsedListPrice) || parsedListPrice < 1)
    ) {
      errors.giaNiemYet = "Giá niêm yết phải lớn hơn hoặc bằng 1.";
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      errors.tonKho = "Tồn kho phải là số nguyên >= 0.";
    }

    if (
      parsedWeight !== null &&
      (!Number.isInteger(parsedWeight) || parsedWeight < 0)
    ) {
      errors.trongLuongGram = "Trọng lượng (gram) phải là số nguyên >= 0.";
    }

    if (trimmedImageUrl.length > 255) {
      errors.anhDaiDienUrl = "URL ảnh đại diện tối đa 255 ký tự.";
    }

    if (trimmedShortDesc.length > 300) {
      errors.moTaNgan = "Mô tả ngắn tối đa 300 ký tự.";
    }

    const comboParse = parseJsonValueStrict(thanhPhanComboText);
    if (!comboParse.ok) {
      errors.thanhPhanCombo = comboParse.error;
    }

    let finalDiscounts: QuantityDiscountDto[] | null = null;
    if (discountMode === "default") {
      finalDiscounts = null;
    } else if (discountMode === "disabled") {
      finalDiscounts = [];
    } else {
      if (discountRows.length === 0) {
        errors.chietKhauSoLuong =
          "Vui lòng thêm ít nhất 1 bậc chiết khấu hoặc chọn Tắt chiết khấu.";
      } else {
        const parsedTiers: QuantityDiscountDto[] = [];
        for (const row of discountRows) {
          const minQty = Number(row.minQty);
          const percent = Number(row.percent);
          if (
            !Number.isInteger(minQty) ||
            minQty < 1 ||
            !Number.isFinite(percent) ||
            percent <= 0 ||
            percent > 100
          ) {
            errors.chietKhauSoLuong =
              "Mỗi bậc chiết khấu cần số lượng tối thiểu >= 1 và % giảm trong khoảng (0, 100].";
            break;
          }
          parsedTiers.push({ minQty, percent });
        }
        finalDiscounts = parsedTiers;
      }
    }

    let finalAudience: string[] | null = null;
    if (mode === "create") {
      if (audienceTags.length > MAX_AUDIENCE_TAGS) {
        errors.doiTuongNhan = `Tối đa ${MAX_AUDIENCE_TAGS} nhãn đối tượng nhận.`;
      } else {
        finalAudience = audienceTags.length > 0 ? audienceTags : null;
      }
    } else {
      if (audienceMode === "keep") {
        finalAudience = null;
      } else if (audienceMode === "clear") {
        finalAudience = [];
      } else if (audienceTags.length > MAX_AUDIENCE_TAGS) {
        errors.doiTuongNhan = `Tối đa ${MAX_AUDIENCE_TAGS} nhãn đối tượng nhận.`;
      } else {
        finalAudience = audienceTags;
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || !comboParse.ok) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "create") {
        const createPayload: AdminProductCreateRequest = {
          maDanhMuc: parsedCategoryId,
          maSku: trimmedSku,
          tenHopQua: trimmedName,
          duongDanSlug: trimmedSlug.length > 0 ? trimmedSlug : null,
          moTaNgan: trimmedShortDesc.length > 0 ? trimmedShortDesc : null,
          moTaChiTiet: trimmedDetailDesc.length > 0 ? trimmedDetailDesc : null,
          thanhPhanCombo: comboParse.value,
          giaCoBan: Math.round(parsedBasePrice),
          giaNiemYet:
            parsedListPrice !== null ? Math.round(parsedListPrice) : null,
          tonKho: parsedStock,
          trongLuongGram: parsedWeight,
          choPhepCaNhanHoa,
          anhDaiDienUrl: trimmedImageUrl.length > 0 ? trimmedImageUrl : null,
          trangThai,
          chietKhauSoLuong: finalDiscounts,
          doiTuongNhan: finalAudience,
        };
        const created = await createAdminProduct(createPayload);
        onSaved(created, "create");
        onClose();
      } else if (product) {
        const updatePayload: AdminProductUpdateRequest = {
          maDanhMuc: parsedCategoryId,
          maSku: trimmedSku,
          tenHopQua: trimmedName,
          duongDanSlug: trimmedSlug.length > 0 ? trimmedSlug : null,
          moTaNgan: trimmedShortDesc.length > 0 ? trimmedShortDesc : null,
          moTaChiTiet: trimmedDetailDesc.length > 0 ? trimmedDetailDesc : null,
          thanhPhanCombo: comboParse.value,
          giaCoBan: Math.round(parsedBasePrice),
          giaNiemYet:
            parsedListPrice !== null ? Math.round(parsedListPrice) : null,
          tonKho: parsedStock,
          trongLuongGram: parsedWeight,
          choPhepCaNhanHoa,
          anhDaiDienUrl: trimmedImageUrl.length > 0 ? trimmedImageUrl : null,
          trangThai,
          chietKhauSoLuong: finalDiscounts,
          doiTuongNhan: finalAudience,
        };
        const updated = await updateAdminProduct(
          product.maHopQua,
          updatePayload
        );
        onSaved(updated, "edit");
        onClose();
      }
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 409) {
          setSubmitError(
            error.message ||
              "Mã SKU hoặc đường dẫn slug đã tồn tại trên hệ thống."
          );
          setFieldErrors(mapProductFieldErrors(error.fields));
        } else {
          setSubmitError(error.message);
          setFieldErrors(mapProductFieldErrors(error.fields));
        }
      } else {
        setSubmitError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewImageUrl = resolveMediaUrl(anhDaiDienUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        {/* Header modal */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="space-y-0.5">
            <h2
              id="admin-product-modal-title"
              className="text-lg font-bold text-ink"
            >
              {mode === "create"
                ? "Tạo hộp quà mới"
                : `Chỉnh sửa hộp quà #${product?.maHopQua ?? ""}`}
            </h2>
            <p className="text-xs text-muted-foreground">
              {mode === "create"
                ? "Điền thông tin hộp quà, giá bán, tồn kho và cấu hình chiết khấu B2B."
                : "Cập nhật thông tin chi tiết, tồn kho và cấu hình bán hàng của hộp quà."}
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-page text-muted-foreground transition hover:text-ink disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Nội dung cuộn */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {isLoadingDetail ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-page/60 py-10 text-sm text-muted-foreground">
                <Loader2
                  className="h-5 w-5 animate-spin text-primary"
                  aria-hidden="true"
                />
                <span>Đang nạp thông tin chi tiết hộp quà...</span>
              </div>
            ) : null}

            {detailError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>
                  Không thể tải đầy đủ mô tả chi tiết ({detailError}). Bạn vẫn
                  có thể chỉnh sửa các thông tin cơ bản bên dưới.
                </span>
              </div>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            ) : null}

            {/* Nhóm 1: Thông tin cơ bản */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prod-maDanhMuc" className="text-ink">
                  Danh mục <span className="text-red-600">*</span>
                </Label>
                <select
                  id="prod-maDanhMuc"
                  value={maDanhMuc}
                  onChange={(e) => {
                    setMaDanhMuc(e.target.value);
                    if (fieldErrors.maDanhMuc) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        maDanhMuc: undefined,
                      }));
                    }
                  }}
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map((cat) => (
                    <option key={cat.maDanhMuc} value={String(cat.maDanhMuc)}>
                      {cat.tenDanhMuc}
                    </option>
                  ))}
                </select>
                {fieldErrors.maDanhMuc ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.maDanhMuc}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="prod-maSku" className="text-ink">
                    Mã SKU <span className="text-red-600">*</span>
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {maSku.length}/40
                  </span>
                </div>
                <Input
                  id="prod-maSku"
                  type="text"
                  maxLength={40}
                  value={maSku}
                  onChange={(e) => {
                    setMaSku(e.target.value);
                    if (fieldErrors.maSku) {
                      setFieldErrors((prev) => ({ ...prev, maSku: undefined }));
                    }
                  }}
                  placeholder="VD: QTV-TET-2026-01"
                  className="font-mono"
                />
                {fieldErrors.maSku ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.maSku}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="prod-tenHopQua" className="text-ink">
                    Tên hộp quà <span className="text-red-600">*</span>
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {tenHopQua.length}/150
                  </span>
                </div>
                <Input
                  id="prod-tenHopQua"
                  type="text"
                  maxLength={150}
                  value={tenHopQua}
                  onChange={(e) => {
                    setTenHopQua(e.target.value);
                    if (fieldErrors.tenHopQua) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        tenHopQua: undefined,
                      }));
                    }
                  }}
                  placeholder="VD: Hộp Quà Tết An Khang Thịnh Vượng"
                />
                {fieldErrors.tenHopQua ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.tenHopQua}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="prod-duongDanSlug" className="text-ink">
                    Đường dẫn slug (tùy chọn)
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {duongDanSlug.length}/160
                  </span>
                </div>
                <Input
                  id="prod-duongDanSlug"
                  type="text"
                  maxLength={160}
                  value={duongDanSlug}
                  onChange={(e) => {
                    setDuongDanSlug(e.target.value);
                    if (fieldErrors.duongDanSlug) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        duongDanSlug: undefined,
                      }));
                    }
                  }}
                  placeholder="hop-qua-tet-an-khang"
                  className="font-mono"
                />
                {fieldErrors.duongDanSlug ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.duongDanSlug}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Nhóm 2: Giá bán, tồn kho & trạng thái */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="prod-giaCoBan" className="text-ink">
                  Giá cơ bản (VND) <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="prod-giaCoBan"
                  type="number"
                  min={1}
                  step={1}
                  value={giaCoBan}
                  onChange={(e) => {
                    setGiaCoBan(e.target.value);
                    if (fieldErrors.giaCoBan) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        giaCoBan: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.giaCoBan ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.giaCoBan}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-giaNiemYet" className="text-ink">
                  Giá niêm yết (VND)
                </Label>
                <Input
                  id="prod-giaNiemYet"
                  type="number"
                  min={1}
                  step={1}
                  value={giaNiemYet}
                  onChange={(e) => {
                    setGiaNiemYet(e.target.value);
                    if (fieldErrors.giaNiemYet) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        giaNiemYet: undefined,
                      }));
                    }
                  }}
                  placeholder="Tùy chọn"
                />
                {fieldErrors.giaNiemYet ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.giaNiemYet}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-tonKho" className="text-ink">
                  Tồn kho <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="prod-tonKho"
                  type="number"
                  min={0}
                  step={1}
                  value={tonKho}
                  onChange={(e) => {
                    setTonKho(e.target.value);
                    if (fieldErrors.tonKho) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        tonKho: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.tonKho ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.tonKho}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-trongLuongGram" className="text-ink">
                  Trọng lượng (gram)
                </Label>
                <Input
                  id="prod-trongLuongGram"
                  type="number"
                  min={0}
                  step={1}
                  value={trongLuongGram}
                  onChange={(e) => {
                    setTrongLuongGram(e.target.value);
                    if (fieldErrors.trongLuongGram) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        trongLuongGram: undefined,
                      }));
                    }
                  }}
                  placeholder="VD: 1500"
                />
                {fieldErrors.trongLuongGram ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.trongLuongGram}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prod-trangThai" className="text-ink">
                  Trạng thái bán
                </Label>
                <select
                  id="prod-trangThai"
                  value={trangThai}
                  onChange={(e) =>
                    setTrangThai(e.target.value as "ACTIVE" | "INACTIVE")
                  }
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option value="ACTIVE">ACTIVE — Đang mở bán</option>
                  <option value="INACTIVE">INACTIVE — Tạm ngừng bán</option>
                </select>
              </div>

              <div className="flex items-end pb-1">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={choPhepCaNhanHoa}
                    onChange={(e) => setChoPhepCaNhanHoa(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>Cho phép cá nhân hóa thiệp QR / lời chúc</span>
                </label>
              </div>
            </div>

            {/* Ảnh đại diện & Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="prod-anhDaiDienUrl" className="text-ink">
                  URL ảnh đại diện
                </Label>
                <span className="text-xs text-muted-foreground">
                  {anhDaiDienUrl.length}/255
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  id="prod-anhDaiDienUrl"
                  type="text"
                  maxLength={255}
                  value={anhDaiDienUrl}
                  onChange={(e) => {
                    setAnhDaiDienUrl(e.target.value);
                    if (fieldErrors.anhDaiDienUrl) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        anhDaiDienUrl: undefined,
                      }));
                    }
                  }}
                  placeholder="https://... hoặc /uploads/..."
                  className="flex-1"
                />
                {previewImageUrl ? (
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-page">
                    <img
                      src={previewImageUrl}
                      alt="Xem trước ảnh hộp quà"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}
              </div>
              {fieldErrors.anhDaiDienUrl ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.anhDaiDienUrl}
                </p>
              ) : null}
            </div>

            {/* Mô tả ngắn & chi tiết */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="prod-moTaNgan" className="text-ink">
                  Mô tả ngắn
                </Label>
                <span className="text-xs text-muted-foreground">
                  {moTaNgan.length}/300
                </span>
              </div>
              <textarea
                id="prod-moTaNgan"
                rows={2}
                maxLength={300}
                value={moTaNgan}
                onChange={(e) => {
                  setMoTaNgan(e.target.value);
                  if (fieldErrors.moTaNgan) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      moTaNgan: undefined,
                    }));
                  }
                }}
                placeholder="Tóm tắt điểm nổi bật của hộp quà..."
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
              {fieldErrors.moTaNgan ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.moTaNgan}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-moTaChiTiet" className="text-ink">
                Mô tả chi tiết
              </Label>
              <textarea
                id="prod-moTaChiTiet"
                rows={3}
                value={moTaChiTiet}
                onChange={(e) => setMoTaChiTiet(e.target.value)}
                placeholder="Mô tả đầy đủ xuất xứ, thiết kế hộp, quy cách đóng gói và chính sách tặng kèm..."
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            {/* Thành phần combo JSON */}
            <div className="space-y-1.5">
              <Label htmlFor="prod-thanhPhanCombo" className="text-ink">
                Thành phần combo (JSON tùy chọn)
              </Label>
              <p className="text-xs text-muted-foreground">
                Nhập mảng/object JSON hợp lệ (VD:{" "}
                <code className="font-mono text-ink">
                  {`[{"ten":"Trà Ô Long","soLuong":1},{"ten":"Hạt điều rang","soLuong":2}]`}
                </code>
                ). Để trống để gửi <code className="font-mono">null</code>.
              </p>
              <textarea
                id="prod-thanhPhanCombo"
                rows={3}
                value={thanhPhanComboText}
                onChange={(e) => {
                  setThanhPhanComboText(e.target.value);
                  if (fieldErrors.thanhPhanCombo) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      thanhPhanCombo: undefined,
                    }));
                  }
                }}
                placeholder='[{"ten":"Rượu vang đỏ","soLuong":1,"moTa":"750ml"}]'
                className={cn(
                  "w-full rounded-xl border border-border bg-surface px-3 py-2 font-mono text-xs text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  fieldErrors.thanhPhanCombo && "border-red-400"
                )}
              />
              {fieldErrors.thanhPhanCombo ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.thanhPhanCombo}
                </p>
              ) : null}
            </div>

            {/* Bậc chiết khấu số lượng */}
            <div className="space-y-3 rounded-xl border border-border bg-page/50 p-4">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-ink">
                  Bậc chiết khấu số lượng (B2B)
                </p>
                <p className="text-xs text-muted-foreground">
                  {mode === "create"
                    ? "Mặc định Backend: 5% từ 10 hộp, 10% từ 30 hộp, 15% từ 100 hộp."
                    : "Chọn Giữ nguyên nếu không muốn thay đổi bậc chiết khấu hiện tại."}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDiscountMode("default")}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                    discountMode === "default"
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-ink hover:border-primary/50"
                  )}
                >
                  {mode === "create"
                    ? "Mặc định (10→5%, 30→10%, 100→15%)"
                    : "Giữ nguyên (null)"}
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountMode("disabled")}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                    discountMode === "disabled"
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-ink hover:border-primary/50"
                  )}
                >
                  Tắt chiết khấu ([])
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountMode("custom")}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                    discountMode === "custom"
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-ink hover:border-primary/50"
                  )}
                >
                  Tùy chỉnh danh sách bậc
                </button>
              </div>

              {discountMode === "custom" ? (
                <div className="space-y-2.5 pt-1">
                  {discountRows.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        value={row.minQty}
                        onChange={(e) =>
                          handleUpdateDiscountRow(
                            row.id,
                            "minQty",
                            e.target.value
                          )
                        }
                        placeholder="Từ số lượng (minQty)"
                        className="w-40"
                      />
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        step="any"
                        value={row.percent}
                        onChange={(e) =>
                          handleUpdateDiscountRow(
                            row.id,
                            "percent",
                            e.target.value
                          )
                        }
                        placeholder="% giảm (percent)"
                        className="w-40"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveDiscountRow(row.id)}
                        className="border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xóa</span>
                      </Button>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddDiscountRow}
                    className="font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Thêm bậc chiết khấu</span>
                  </Button>
                </div>
              ) : null}

              {fieldErrors.chietKhauSoLuong ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.chietKhauSoLuong}
                </p>
              ) : null}
            </div>

            {/* Đối tượng nhận */}
            <div className="space-y-3 rounded-xl border border-border bg-page/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  Nhóm đối tượng nhận (tối đa {MAX_AUDIENCE_TAGS} nhãn)
                </p>
                <span className="text-xs text-muted-foreground">
                  {audienceTags.length}/{MAX_AUDIENCE_TAGS}
                </span>
              </div>

              {mode === "edit" ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAudienceMode("keep")}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                      audienceMode === "keep"
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface text-ink hover:border-primary/50"
                    )}
                  >
                    Giữ nguyên (null)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudienceMode("clear")}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                      audienceMode === "clear"
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface text-ink hover:border-primary/50"
                    )}
                  >
                    Xóa hết nhãn ([])
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudienceMode("custom")}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                      audienceMode === "custom"
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface text-ink hover:border-primary/50"
                    )}
                  >
                    Cập nhật danh sách nhãn
                  </button>
                </div>
              ) : null}

              {mode === "create" || audienceMode === "custom" ? (
                <>
                  <div className="flex items-center gap-2">
                    <Input
                      type="text"
                      value={audienceInput}
                      disabled={audienceTags.length >= MAX_AUDIENCE_TAGS}
                      onChange={(e) => setAudienceInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddAudienceTag();
                        }
                      }}
                      placeholder="VD: Đối tác VIP, Nhân viên, Khách hàng doanh nghiệp..."
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={audienceTags.length >= MAX_AUDIENCE_TAGS}
                      onClick={handleAddAudienceTag}
                      className="shrink-0 font-semibold"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Thêm nhãn</span>
                    </Button>
                  </div>

                  {audienceTags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {audienceTags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="inline-flex items-center gap-1.5 py-1 pl-2.5 pr-1.5 text-xs"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAudienceTag(tag)}
                            aria-label={`Xóa nhãn ${tag}`}
                            className="rounded-full p-0.5 hover:bg-black/10"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Chưa có nhãn đối tượng nhận nào được chọn.
                    </p>
                  )}
                </>
              ) : null}

              {fieldErrors.doiTuongNhan ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.doiTuongNhan}
                </p>
              ) : null}
            </div>
          </div>

          {/* Footer modal */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-page/40 px-5 py-3.5">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoadingDetail}
              className="bg-primary font-semibold text-white hover:opacity-95"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isSubmitting
                  ? "Đang lưu..."
                  : mode === "create"
                    ? "Tạo hộp quà"
                    : "Lưu thay đổi"}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}