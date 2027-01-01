"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ApiClientError,
  apiRequest,
  getFriendlyErrorMessage,
} from "@/lib/api-client";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import {
  activateAdminCampaign,
  createAdminCampaign,
  getAdminCampaigns,
} from "@/services/admin-service";
import type {
  AdminCampaignCreateRequest,
  AdminCampaignEffectKey,
  AdminCampaignItem,
  AdminCampaignThemeKey,
} from "@/types/admin";

interface AdminCampaignsTabProps {
  refreshKey: number;
}

interface CampaignFormErrors {
  tenChienDich?: string;
  duongDanSlug?: string;
  dipLe?: string;
  khoaGiaoDien?: string;
  hieuUngDong?: string;
  mauChuDao?: string;
  bannerDesktopUrl?: string;
  bannerMobileUrl?: string;
  ngayBatDau?: string;
  ngayKetThuc?: string;
}

const THEME_OPTIONS: ReadonlyArray<{
  value: AdminCampaignThemeKey;
  label: string;
}> = [
  { value: "default", label: "default — Mặc định doanh nghiệp" },
  { value: "tet", label: "tet — Tết Nguyên Đán" },
  { value: "noel", label: "noel — Giáng sinh (Noel)" },
  { value: "womens_day", label: "womens_day — Quốc tế Phụ nữ 8/3" },
  { value: "mid_autumn", label: "mid_autumn — Tết Trung thu" },
  { value: "teachers_day", label: "teachers_day — Ngày Nhà giáo 20/11" },
];

const EFFECT_OPTIONS: ReadonlyArray<{
  value: AdminCampaignEffectKey;
  label: string;
}> = [
  { value: "none", label: "none — Không hiệu ứng" },
  { value: "blossom", label: "blossom — Hoa mai / hoa đào rơi" },
  { value: "snow", label: "snow — Tuyết rơi" },
  { value: "lantern", label: "lantern — Đèn lồng" },
  { value: "confetti", label: "confetti — Pháo giấy" },
];

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;
const DEFAULT_HEX_COLOR = "#B91C1C";

function extractActiveCampaignId(data: unknown): number | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const record = data as Record<string, unknown>;
  if (
    typeof record.maChienDich === "number" &&
    Number.isFinite(record.maChienDich)
  ) {
    return record.maChienDich;
  }
  return null;
}

async function fetchStorefrontActiveCampaignId(): Promise<number | null> {
  try {
    const response = await apiRequest<unknown>("/campaigns/active", {
      method: "GET",
      includeAuth: false,
    });
    return extractActiveCampaignId(response.data);
  } catch {
    return null;
  }
}

function mapCampaignFieldErrors(
  fields?: Record<string, string>
): CampaignFormErrors {
  if (!fields) return {};
  const mapped: CampaignFormErrors = {};
  if (fields.tenChienDich) mapped.tenChienDich = fields.tenChienDich;
  if (fields.duongDanSlug) mapped.duongDanSlug = fields.duongDanSlug;
  if (fields.dipLe) mapped.dipLe = fields.dipLe;
  if (fields.khoaGiaoDien) mapped.khoaGiaoDien = fields.khoaGiaoDien;
  if (fields.hieuUngDong) mapped.hieuUngDong = fields.hieuUngDong;
  if (fields.mauChuDao) mapped.mauChuDao = fields.mauChuDao;
  if (fields.bannerDesktopUrl)
    mapped.bannerDesktopUrl = fields.bannerDesktopUrl;
  if (fields.bannerMobileUrl) mapped.bannerMobileUrl = fields.bannerMobileUrl;
  if (fields.ngayBatDau) mapped.ngayBatDau = fields.ngayBatDau;
  if (fields.ngayKetThuc) mapped.ngayKetThuc = fields.ngayKetThuc;
  return mapped;
}

export function AdminCampaignsTab({ refreshKey }: AdminCampaignsTabProps) {
  const [campaigns, setCampaigns] = useState<AdminCampaignItem[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [activateFeedback, setActivateFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [tenChienDich, setTenChienDich] = useState<string>("");
  const [duongDanSlug, setDuongDanSlug] = useState<string>("");
  const [dipLe, setDipLe] = useState<string>("");
  const [khoaGiaoDien, setKhoaGiaoDien] =
    useState<AdminCampaignThemeKey>("tet");
  const [hieuUngDong, setHieuUngDong] =
    useState<AdminCampaignEffectKey>("none");
  const [mauChuDao, setMauChuDao] = useState<string>(DEFAULT_HEX_COLOR);
  const [bannerDesktopUrl, setBannerDesktopUrl] = useState<string>("");
  const [bannerMobileUrl, setBannerMobileUrl] = useState<string>("");
  const [ngayBatDau, setNgayBatDau] = useState<string>("");
  const [ngayKetThuc, setNgayKetThuc] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<CampaignFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadCampaignsData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    const [listResult, activeResult] = await Promise.allSettled([
      getAdminCampaigns(),
      fetchStorefrontActiveCampaignId(),
    ]);

    if (listResult.status === "fulfilled") {
      setCampaigns(listResult.value);
    } else {
      setLoadError(getFriendlyErrorMessage(listResult.reason));
    }

    if (activeResult.status === "fulfilled" && activeResult.value !== null) {
      setActiveCampaignId(activeResult.value);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadCampaignsData();
  }, [loadCampaignsData, refreshKey]);

  const handleActivate = async (campaign: AdminCampaignItem) => {
    if (activatingId !== null || campaign.maChienDich === activeCampaignId) {
      return;
    }

    setActivatingId(campaign.maChienDich);
    setActivateFeedback(null);

    try {
      const response = await activateAdminCampaign(campaign.maChienDich);
      if (response.dangKichHoat) {
        setActiveCampaignId(response.maChienDich);
      } else {
        setActiveCampaignId(campaign.maChienDich);
      }
      setActivateFeedback({
        type: "success",
        message:
          "Đã kích hoạt chiến dịch mùa vụ — tải lại trang storefront để xem giao diện mới.",
      });
    } catch (error: unknown) {
      setActivateFeedback({
        type: "error",
        message: getFriendlyErrorMessage(error),
      });
    } finally {
      setActivatingId(null);
    }
  };

  const validateCreateForm = (): {
    valid: boolean;
    errors: CampaignFormErrors;
    payload?: AdminCampaignCreateRequest;
  } => {
    const errors: CampaignFormErrors = {};
    const trimmedName = tenChienDich.trim();
    const trimmedSlug = duongDanSlug.trim();
    const trimmedOccasion = dipLe.trim();
    const trimmedColor = mauChuDao.trim();
    const trimmedDesktop = bannerDesktopUrl.trim();
    const trimmedMobile = bannerMobileUrl.trim();
    const trimmedStart = ngayBatDau.trim();
    const trimmedEnd = ngayKetThuc.trim();

    if (trimmedName.length === 0) {
      errors.tenChienDich = "Vui lòng nhập tên chiến dịch.";
    } else if (trimmedName.length > 120) {
      errors.tenChienDich = "Tên chiến dịch tối đa 120 ký tự.";
    }

    if (trimmedSlug.length > 140) {
      errors.duongDanSlug = "Đường dẫn slug tối đa 140 ký tự.";
    }

    if (trimmedOccasion.length === 0) {
      errors.dipLe = "Vui lòng nhập dịp lễ.";
    } else if (trimmedOccasion.length > 50) {
      errors.dipLe = "Dịp lễ tối đa 50 ký tự.";
    }

    if (trimmedColor.length > 0 && !HEX_COLOR_PATTERN.test(trimmedColor)) {
      errors.mauChuDao = "Màu chủ đạo phải theo định dạng hex #RRGGBB.";
    }

    if (trimmedDesktop.length > 255) {
      errors.bannerDesktopUrl = "URL banner desktop tối đa 255 ký tự.";
    }

    if (trimmedMobile.length > 255) {
      errors.bannerMobileUrl = "URL banner mobile tối đa 255 ký tự.";
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedStart)) {
      errors.ngayBatDau = "Vui lòng chọn ngày bắt đầu hợp lệ.";
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedEnd)) {
      errors.ngayKetThuc = "Vui lòng chọn ngày kết thúc hợp lệ.";
    } else if (
      /^\d{4}-\d{2}-\d{2}$/.test(trimmedStart) &&
      trimmedEnd < trimmedStart
    ) {
      errors.ngayKetThuc =
        "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.";
    }

    if (Object.keys(errors).length > 0) {
      return { valid: false, errors };
    }

    return {
      valid: true,
      errors: {},
      payload: {
        tenChienDich: trimmedName,
        duongDanSlug: trimmedSlug.length > 0 ? trimmedSlug : null,
        dipLe: trimmedOccasion,
        khoaGiaoDien,
        hieuUngDong: hieuUngDong ?? "none",
        mauChuDao: trimmedColor.length > 0 ? trimmedColor.toUpperCase() : null,
        bannerDesktopUrl: trimmedDesktop.length > 0 ? trimmedDesktop : null,
        bannerMobileUrl: trimmedMobile.length > 0 ? trimmedMobile : null,
        ngayBatDau: trimmedStart,
        ngayKetThuc: trimmedEnd,
      },
    };
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const validation = validateCreateForm();
    setFieldErrors(validation.errors);
    if (!validation.valid || !validation.payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createAdminCampaign(validation.payload);
      if (created.dangKichHoat) {
        setActiveCampaignId(created.maChienDich);
      }

      setTenChienDich("");
      setDuongDanSlug("");
      setDipLe("");
      setKhoaGiaoDien("tet");
      setHieuUngDong("none");
      setMauChuDao(DEFAULT_HEX_COLOR);
      setBannerDesktopUrl("");
      setBannerMobileUrl("");
      setNgayBatDau("");
      setNgayKetThuc("");
      setFieldErrors({});
      setSubmitSuccess(
        `Đã tạo chiến dịch "${created.tenChienDich}" (${created.duongDanSlug}) thành công.`
      );

      await loadCampaignsData();
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 409) {
          setSubmitError(
            error.message ||
              "Đường dẫn slug chiến dịch đã tồn tại. Vui lòng chọn slug khác."
          );
          setFieldErrors((prev) => ({
            ...prev,
            duongDanSlug:
              error.fields?.duongDanSlug ??
              "Slug này đã được sử dụng cho chiến dịch khác.",
          }));
        } else {
          setSubmitError(error.message);
          setFieldErrors(mapCampaignFieldErrors(error.fields));
        }
      } else {
        setSubmitError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const colorPickerValue = HEX_COLOR_PATTERN.test(mauChuDao.trim())
    ? mauChuDao.trim()
    : DEFAULT_HEX_COLOR;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Form tạo chiến dịch mới */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-ink">
            <Plus className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Tạo chiến dịch mùa vụ</span>
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Thiết lập giao diện theo mùa lễ (Tết, Noel, 8/3, Trung thu, 20/11)
            và hiệu ứng động trên toàn bộ storefront.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleCreateSubmit} className="space-y-4" noValidate>
            {submitSuccess ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-900"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>{submitSuccess}</span>
              </div>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="campaign-tenChienDich" className="text-ink">
                  Tên chiến dịch <span className="text-red-600">*</span>
                </Label>
                <span className="text-xs text-muted-foreground">
                  {tenChienDich.length}/120
                </span>
              </div>
              <Input
                id="campaign-tenChienDich"
                type="text"
                maxLength={120}
                required
                value={tenChienDich}
                onChange={(e) => {
                  setTenChienDich(e.target.value);
                  if (fieldErrors.tenChienDich) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      tenChienDich: undefined,
                    }));
                  }
                }}
                placeholder="VD: Xuân Bính Ngọ 2026 - Quà Tết Doanh Nghiệp"
              />
              {fieldErrors.tenChienDich ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.tenChienDich}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="campaign-duongDanSlug" className="text-ink">
                    Slug (tùy chọn)
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {duongDanSlug.length}/140
                  </span>
                </div>
                <Input
                  id="campaign-duongDanSlug"
                  type="text"
                  maxLength={140}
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
                  placeholder="tet-2026"
                />
                {fieldErrors.duongDanSlug ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.duongDanSlug}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="campaign-dipLe" className="text-ink">
                    Dịp lễ <span className="text-red-600">*</span>
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {dipLe.length}/50
                  </span>
                </div>
                <Input
                  id="campaign-dipLe"
                  type="text"
                  maxLength={50}
                  required
                  value={dipLe}
                  onChange={(e) => {
                    setDipLe(e.target.value);
                    if (fieldErrors.dipLe) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        dipLe: undefined,
                      }));
                    }
                  }}
                  placeholder="VD: tet, noel, 8_3"
                />
                {fieldErrors.dipLe ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.dipLe}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="campaign-khoaGiaoDien" className="text-ink">
                  Khóa giao diện <span className="text-red-600">*</span>
                </Label>
                <select
                  id="campaign-khoaGiaoDien"
                  value={khoaGiaoDien}
                  onChange={(e) =>
                    setKhoaGiaoDien(e.target.value as AdminCampaignThemeKey)
                  }
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {THEME_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-hieuUngDong" className="text-ink">
                  Hiệu ứng động
                </Label>
                <select
                  id="campaign-hieuUngDong"
                  value={hieuUngDong}
                  onChange={(e) =>
                    setHieuUngDong(e.target.value as AdminCampaignEffectKey)
                  }
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {EFFECT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="campaign-mauChuDao" className="text-ink">
                Màu chủ đạo (#RRGGBB)
              </Label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  aria-label="Chọn màu chủ đạo"
                  value={colorPickerValue}
                  onChange={(e) => {
                    setMauChuDao(e.target.value.toUpperCase());
                    if (fieldErrors.mauChuDao) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        mauChuDao: undefined,
                      }));
                    }
                  }}
                  className="h-9 w-12 cursor-pointer rounded-xl border border-border bg-surface p-1"
                />
                <Input
                  id="campaign-mauChuDao"
                  type="text"
                  maxLength={7}
                  value={mauChuDao}
                  onChange={(e) => {
                    setMauChuDao(e.target.value);
                    if (fieldErrors.mauChuDao) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        mauChuDao: undefined,
                      }));
                    }
                  }}
                  placeholder="#B91C1C"
                  className="font-mono uppercase"
                />
              </div>
              {fieldErrors.mauChuDao ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.mauChuDao}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="campaign-bannerDesktopUrl" className="text-ink">
                Banner Desktop URL (tùy chọn)
              </Label>
              <Input
                id="campaign-bannerDesktopUrl"
                type="text"
                maxLength={255}
                value={bannerDesktopUrl}
                onChange={(e) => {
                  setBannerDesktopUrl(e.target.value);
                  if (fieldErrors.bannerDesktopUrl) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      bannerDesktopUrl: undefined,
                    }));
                  }
                }}
                placeholder="https://... hoặc /uploads/..."
              />
              {fieldErrors.bannerDesktopUrl ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.bannerDesktopUrl}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="campaign-bannerMobileUrl" className="text-ink">
                Banner Mobile URL (tùy chọn)
              </Label>
              <Input
                id="campaign-bannerMobileUrl"
                type="text"
                maxLength={255}
                value={bannerMobileUrl}
                onChange={(e) => {
                  setBannerMobileUrl(e.target.value);
                  if (fieldErrors.bannerMobileUrl) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      bannerMobileUrl: undefined,
                    }));
                  }
                }}
                placeholder="https://... hoặc /uploads/..."
              />
              {fieldErrors.bannerMobileUrl ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.bannerMobileUrl}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="campaign-ngayBatDau" className="text-ink">
                  Ngày bắt đầu <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="campaign-ngayBatDau"
                  type="date"
                  required
                  value={ngayBatDau}
                  onChange={(e) => {
                    setNgayBatDau(e.target.value);
                    if (fieldErrors.ngayBatDau || fieldErrors.ngayKetThuc) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        ngayBatDau: undefined,
                        ngayKetThuc: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.ngayBatDau ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.ngayBatDau}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-ngayKetThuc" className="text-ink">
                  Ngày kết thúc <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="campaign-ngayKetThuc"
                  type="date"
                  required
                  value={ngayKetThuc}
                  onChange={(e) => {
                    setNgayKetThuc(e.target.value);
                    if (fieldErrors.ngayKetThuc) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        ngayKetThuc: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.ngayKetThuc ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.ngayKetThuc}
                  </p>
                ) : null}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-primary font-semibold text-white hover:opacity-95"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isSubmitting ? "Đang tạo chiến dịch..." : "Tạo chiến dịch mới"}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danh sách chiến dịch */}
      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Danh sách chiến dịch ({campaigns.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Chọn kích hoạt 1 chiến dịch để đổi chủ đề, màu sắc và hiệu ứng
              trên storefront.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => void loadCampaignsData()}
            className="font-semibold"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
              aria-hidden="true"
            />
            <span>Tải lại</span>
          </Button>
        </div>

        {activateFeedback ? (
          <div
            role={activateFeedback.type === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium",
              activateFeedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            )}
          >
            {activateFeedback.type === "success" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
            )}
            <span>{activateFeedback.message}</span>
          </div>
        ) : null}

        {isLoading ? (
          <div className="space-y-3">
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
          </div>
        ) : loadError ? (
          <Card className="rounded-2xl border-red-200 bg-surface shadow-xs">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
              <AlertCircle
                className="h-8 w-8 text-red-600"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-900">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadCampaignsData()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </CardContent>
          </Card>
        ) : campaigns.length === 0 ? (
          <Card className="rounded-2xl border-border bg-surface shadow-xs">
            <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
              Chưa có chiến dịch mùa vụ nào. Hãy tạo chiến dịch đầu tiên ở biểu
              mẫu bên cạnh.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {campaigns.map((campaign) => {
              const isActive = campaign.maChienDich === activeCampaignId;
              const isActivating = activatingId === campaign.maChienDich;
              const hasValidHex =
                Boolean(campaign.mauChuDao) &&
                HEX_COLOR_PATTERN.test(campaign.mauChuDao ?? "");

              return (
                <Card
                  key={campaign.maChienDich}
                  className={cn(
                    "rounded-2xl bg-surface shadow-xs transition",
                    isActive
                      ? "border-emerald-300 ring-1 ring-emerald-200"
                      : "border-border"
                  )}
                >
                  <CardContent className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-ink">
                            {campaign.tenChienDich}
                          </h3>
                          {isActive ? (
                            <Badge
                              variant="outline"
                              className="border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-900"
                            >
                              Đang kích hoạt
                            </Badge>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-mono">
                            /{campaign.duongDanSlug}
                          </span>
                          <span>·</span>
                          <span>Dịp lễ: {campaign.dipLe}</span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant={isActive ? "outline" : "default"}
                        disabled={isActive || activatingId !== null}
                        onClick={() => void handleActivate(campaign)}
                        className={cn(
                          "shrink-0 font-semibold",
                          !isActive &&
                            "bg-primary text-white hover:opacity-95"
                        )}
                      >
                        {isActivating ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isActive
                            ? "Đang kích hoạt"
                            : isActivating
                              ? "Đang kích hoạt..."
                              : "Kích hoạt chiến dịch"}
                        </span>
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="font-mono text-xs font-medium"
                      >
                        Theme: {campaign.khoaGiaoDien}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-border bg-page font-mono text-xs text-ink"
                      >
                        Hiệu ứng: {campaign.hieuUngDong || "none"}
                      </Badge>
                      {campaign.mauChuDao ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-page px-2.5 py-0.5 font-mono text-xs text-ink">
                          <span
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{
                              backgroundColor: hasValidHex
                                ? campaign.mauChuDao
                                : "#CCCCCC",
                            }}
                            aria-hidden="true"
                          />
                          <span>{campaign.mauChuDao}</span>
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <Calendar
                        className="h-3.5 w-3.5 text-primary"
                        aria-hidden="true"
                      />
                      <span className="font-mono">
                        {formatIsoDateTimeVi(campaign.ngayBatDau) ||
                          campaign.ngayBatDau}
                      </span>
                      <span>→</span>
                      <span className="font-mono">
                        {formatIsoDateTimeVi(campaign.ngayKetThuc) ||
                          campaign.ngayKetThuc}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}