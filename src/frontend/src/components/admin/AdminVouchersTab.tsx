"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Plus,
  TicketPercent,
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
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import {
  createAdminVoucher,
  getAdminCampaigns,
} from "@/services/admin-service";
import type {
  AdminCampaignItem,
  AdminVoucherCreateRequest,
  AdminVoucherDiscountType,
} from "@/types/admin";

interface AdminVouchersTabProps {
  refreshKey: number;
}

interface VoucherFormErrors {
  maCode?: string;
  maChienDich?: string;
  moTa?: string;
  loaiGiam?: string;
  giaTriGiam?: string;
  giamToiDa?: string;
  donToiThieu?: string;
  soLuotToiDa?: string;
  ngayBatDau?: string;
  ngayHetHan?: string;
}

interface SessionCreatedVoucher {
  maVoucher: number;
  maCode: string;
  loaiGiam: AdminVoucherDiscountType;
  giaTriGiam: number;
  giamToiDa: number | null;
  donToiThieu: number;
  soLuotToiDa: number;
  ngayBatDau: string | null;
  ngayHetHan: string;
  tenChienDich: string | null;
}

function normalizeLocalDateTime(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00`;
  }
  return trimmed;
}

function mapVoucherFieldErrors(
  fields?: Record<string, string>
): VoucherFormErrors {
  if (!fields) return {};
  const mapped: VoucherFormErrors = {};
  if (fields.maCode) mapped.maCode = fields.maCode;
  if (fields.maChienDich) mapped.maChienDich = fields.maChienDich;
  if (fields.moTa) mapped.moTa = fields.moTa;
  if (fields.loaiGiam) mapped.loaiGiam = fields.loaiGiam;
  if (fields.giaTriGiam) mapped.giaTriGiam = fields.giaTriGiam;
  if (fields.giamToiDa) mapped.giamToiDa = fields.giamToiDa;
  if (fields.donToiThieu) mapped.donToiThieu = fields.donToiThieu;
  if (fields.soLuotToiDa) mapped.soLuotToiDa = fields.soLuotToiDa;
  if (fields.ngayBatDau) mapped.ngayBatDau = fields.ngayBatDau;
  if (fields.ngayHetHan) mapped.ngayHetHan = fields.ngayHetHan;
  return mapped;
}

export function AdminVouchersTab({ refreshKey }: AdminVouchersTabProps) {
  const [campaigns, setCampaigns] = useState<AdminCampaignItem[]>([]);

  const [maCode, setMaCode] = useState<string>("");
  const [maChienDich, setMaChienDich] = useState<string>("");
  const [moTa, setMoTa] = useState<string>("");
  const [loaiGiam, setLoaiGiam] = useState<AdminVoucherDiscountType>("PERCENT");
  const [giaTriGiam, setGiaTriGiam] = useState<string>("10");
  const [giamToiDa, setGiamToiDa] = useState<string>("");
  const [donToiThieu, setDonToiThieu] = useState<string>("0");
  const [soLuotToiDa, setSoLuotToiDa] = useState<string>("100");
  const [ngayBatDau, setNgayBatDau] = useState<string>("");
  const [ngayHetHan, setNgayHetHan] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<VoucherFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [sessionVouchers, setSessionVouchers] = useState<
    SessionCreatedVoucher[]
  >([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    try {
      const list = await getAdminCampaigns();
      setCampaigns(list);
    } catch {
      // Cho phép tạo voucher không gắn chiến dịch ngay cả khi chưa tải được danh sách chiến dịch
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns, refreshKey]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const errors: VoucherFormErrors = {};
    const normalizedCode = maCode.trim().toUpperCase();
    const trimmedDescription = moTa.trim();
    const parsedCampaignId =
      maChienDich.trim().length > 0 ? Number(maChienDich) : null;
    const parsedValue = Number(giaTriGiam);
    const parsedMaxDiscount =
      giamToiDa.trim().length > 0 ? Number(giamToiDa) : null;
    const parsedMinOrder = Number(donToiThieu);
    const parsedMaxUses = Number(soLuotToiDa);

    const normalizedStart =
      ngayBatDau.trim().length > 0
        ? normalizeLocalDateTime(ngayBatDau)
        : null;
    const normalizedEnd =
      ngayHetHan.trim().length > 0
        ? normalizeLocalDateTime(ngayHetHan)
        : "";

    if (normalizedCode.length === 0) {
      errors.maCode = "Vui lòng nhập mã giảm giá.";
    } else if (normalizedCode.length > 30) {
      errors.maCode = "Mã giảm giá tối đa 30 ký tự.";
    }

    if (
      parsedCampaignId !== null &&
      (!Number.isInteger(parsedCampaignId) || parsedCampaignId < 1)
    ) {
      errors.maChienDich = "Chiến dịch được chọn không hợp lệ.";
    }

    if (trimmedDescription.length > 255) {
      errors.moTa = "Mô tả tối đa 255 ký tự.";
    }

    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      errors.giaTriGiam = "Giá trị giảm phải lớn hơn 0.";
    } else if (loaiGiam === "PERCENT" && parsedValue > 100) {
      errors.giaTriGiam = "Mức giảm theo phần trăm không được vượt quá 100%.";
    }

    if (
      parsedMaxDiscount !== null &&
      (!Number.isFinite(parsedMaxDiscount) || parsedMaxDiscount <= 0)
    ) {
      errors.giamToiDa = "Mức giảm tối đa phải lớn hơn 0.";
    }

    if (!Number.isFinite(parsedMinOrder) || parsedMinOrder < 0) {
      errors.donToiThieu = "Giá trị đơn tối thiểu phải lớn hơn hoặc bằng 0.";
    }

    if (!Number.isInteger(parsedMaxUses) || parsedMaxUses < 1) {
      errors.soLuotToiDa = "Số lượt tối đa phải là số nguyên >= 1.";
    }

    if (normalizedEnd.length === 0) {
      errors.ngayHetHan = "Vui lòng chọn thời điểm hết hạn.";
    } else if (normalizedStart && normalizedEnd <= normalizedStart) {
      errors.ngayHetHan = "Thời điểm hết hạn phải lớn hơn thời điểm bắt đầu.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload: AdminVoucherCreateRequest = {
      maCode: normalizedCode,
      maChienDich: parsedCampaignId,
      moTa: trimmedDescription.length > 0 ? trimmedDescription : null,
      loaiGiam,
      giaTriGiam: parsedValue,
      giamToiDa: parsedMaxDiscount,
      donToiThieu: Math.round(parsedMinOrder),
      soLuotToiDa: parsedMaxUses,
      ngayBatDau: normalizedStart,
      ngayHetHan: normalizedEnd,
    };

    setIsSubmitting(true);
    try {
      const created = await createAdminVoucher(payload);
      const matchedCampaign =
        parsedCampaignId !== null
          ? campaigns.find((c) => c.maChienDich === parsedCampaignId) ?? null
          : null;

      setSessionVouchers((prev) => [
        {
          maVoucher: created.maVoucher,
          maCode: created.maCode,
          loaiGiam: payload.loaiGiam,
          giaTriGiam: payload.giaTriGiam,
          giamToiDa: payload.giamToiDa ?? null,
          donToiThieu: payload.donToiThieu,
          soLuotToiDa: payload.soLuotToiDa,
          ngayBatDau: payload.ngayBatDau ?? null,
          ngayHetHan: payload.ngayHetHan,
          tenChienDich: matchedCampaign?.tenChienDich ?? null,
        },
        ...prev,
      ]);

      setMaCode("");
      setMoTa("");
      setGiamToiDa("");
      setFieldErrors({});
      setSubmitSuccess(
        `Đã phát hành mã giảm giá ${created.maCode} (ID #${created.maVoucher}) thành công.`
      );
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 409) {
          setSubmitError(
            error.message ||
              "Mã giảm giá này đã tồn tại. Vui lòng nhập mã khác."
          );
          setFieldErrors((prev) => ({
            ...prev,
            maCode:
              error.fields?.maCode ?? "Mã giảm giá đã tồn tại trên hệ thống.",
          }));
        } else if (error.status === 404) {
          setSubmitError(
            error.message ||
              "Chiến dịch được chọn không tồn tại. Vui lòng chọn lại."
          );
          setFieldErrors((prev) => ({
            ...prev,
            maChienDich:
              error.fields?.maChienDich ?? "Không tìm thấy chiến dịch đã chọn.",
          }));
        } else {
          setSubmitError(error.message);
          setFieldErrors(mapVoucherFieldErrors(error.fields));
        }
      } else {
        setSubmitError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Form phát hành voucher */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs lg:col-span-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-ink">
            <TicketPercent
              className="h-5 w-5 text-primary"
              aria-hidden="true"
            />
            <span>Phát hành mã giảm giá mới</span>
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Tạo voucher giảm theo phần trăm hoặc số tiền cố định để áp dụng trực
            tiếp tại trang giỏ hàng (/cart).
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="voucher-maCode" className="text-ink">
                    Mã giảm giá <span className="text-red-600">*</span>
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {maCode.trim().length}/30
                  </span>
                </div>
                <Input
                  id="voucher-maCode"
                  type="text"
                  maxLength={30}
                  required
                  value={maCode}
                  onChange={(e) => {
                    setMaCode(e.target.value.toUpperCase());
                    if (fieldErrors.maCode) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        maCode: undefined,
                      }));
                    }
                  }}
                  placeholder="VD: TET2026VIP"
                  className="font-mono uppercase"
                />
                {fieldErrors.maCode ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.maCode}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="voucher-maChienDich" className="text-ink">
                  Chiến dịch gắn kèm
                </Label>
                <select
                  id="voucher-maChienDich"
                  value={maChienDich}
                  onChange={(e) => {
                    setMaChienDich(e.target.value);
                    if (fieldErrors.maChienDich) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        maChienDich: undefined,
                      }));
                    }
                  }}
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option value="">Không gắn chiến dịch</option>
                  {campaigns.map((campaign) => (
                    <option
                      key={campaign.maChienDich}
                      value={String(campaign.maChienDich)}
                    >
                      {campaign.tenChienDich} (#{campaign.maChienDich})
                    </option>
                  ))}
                </select>
                {fieldErrors.maChienDich ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.maChienDich}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="voucher-moTa" className="text-ink">
                  Mô tả ưu đãi (tùy chọn)
                </Label>
                <span className="text-xs text-muted-foreground">
                  {moTa.length}/255
                </span>
              </div>
              <Input
                id="voucher-moTa"
                type="text"
                maxLength={255}
                value={moTa}
                onChange={(e) => {
                  setMoTa(e.target.value);
                  if (fieldErrors.moTa) {
                    setFieldErrors((prev) => ({ ...prev, moTa: undefined }));
                  }
                }}
                placeholder="VD: Giảm 10% cho đơn quà Tết doanh nghiệp từ 5 triệu"
              />
              {fieldErrors.moTa ? (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.moTa}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="voucher-loaiGiam" className="text-ink">
                  Loại giảm giá <span className="text-red-600">*</span>
                </Label>
                <select
                  id="voucher-loaiGiam"
                  value={loaiGiam}
                  onChange={(e) => {
                    setLoaiGiam(e.target.value as AdminVoucherDiscountType);
                    if (fieldErrors.giaTriGiam) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        giaTriGiam: undefined,
                      }));
                    }
                  }}
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option value="PERCENT">PERCENT — Giảm theo %</option>
                  <option value="FIXED">
                    FIXED — Giảm số tiền cố định (VND)
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="voucher-giaTriGiam" className="text-ink">
                  {loaiGiam === "PERCENT"
                    ? "Phần trăm giảm (%)"
                    : "Số tiền giảm (VND)"}{" "}
                  <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="voucher-giaTriGiam"
                  type="number"
                  min={1}
                  max={loaiGiam === "PERCENT" ? 100 : undefined}
                  step="any"
                  required
                  value={giaTriGiam}
                  onChange={(e) => {
                    setGiaTriGiam(e.target.value);
                    if (fieldErrors.giaTriGiam) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        giaTriGiam: undefined,
                      }));
                    }
                  }}
                  placeholder={loaiGiam === "PERCENT" ? "1 - 100" : "VD: 200000"}
                />
                {fieldErrors.giaTriGiam ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.giaTriGiam}
                  </p>
                ) : loaiGiam === "PERCENT" ? (
                  <p className="text-xs text-muted-foreground">
                    Giá trị hợp lệ từ lớn hơn 0 đến tối đa 100%.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div
                className={cn(
                  "space-y-1.5 rounded-xl transition",
                  loaiGiam === "PERCENT" &&
                    "border border-primary/30 bg-primary/5 p-2.5"
                )}
              >
                <Label htmlFor="voucher-giamToiDa" className="text-ink">
                  Giảm tối đa (VND)
                </Label>
                <Input
                  id="voucher-giamToiDa"
                  type="number"
                  min={1}
                  step={1}
                  value={giamToiDa}
                  onChange={(e) => {
                    setGiamToiDa(e.target.value);
                    if (fieldErrors.giamToiDa) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        giamToiDa: undefined,
                      }));
                    }
                  }}
                  placeholder="Tùy chọn"
                />
                {fieldErrors.giamToiDa ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.giamToiDa}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="voucher-donToiThieu" className="text-ink">
                  Đơn tối thiểu (VND) <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="voucher-donToiThieu"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={donToiThieu}
                  onChange={(e) => {
                    setDonToiThieu(e.target.value);
                    if (fieldErrors.donToiThieu) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        donToiThieu: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.donToiThieu ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.donToiThieu}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="voucher-soLuotToiDa" className="text-ink">
                  Số lượt tối đa <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="voucher-soLuotToiDa"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={soLuotToiDa}
                  onChange={(e) => {
                    setSoLuotToiDa(e.target.value);
                    if (fieldErrors.soLuotToiDa) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        soLuotToiDa: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.soLuotToiDa ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.soLuotToiDa}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="voucher-ngayBatDau" className="text-ink">
                  Thời điểm bắt đầu (tùy chọn)
                </Label>
                <Input
                  id="voucher-ngayBatDau"
                  type="datetime-local"
                  value={ngayBatDau}
                  onChange={(e) => {
                    setNgayBatDau(e.target.value);
                    if (fieldErrors.ngayBatDau || fieldErrors.ngayHetHan) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        ngayBatDau: undefined,
                        ngayHetHan: undefined,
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
                <Label htmlFor="voucher-ngayHetHan" className="text-ink">
                  Thời điểm hết hạn <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="voucher-ngayHetHan"
                  type="datetime-local"
                  required
                  value={ngayHetHan}
                  onChange={(e) => {
                    setNgayHetHan(e.target.value);
                    if (fieldErrors.ngayHetHan) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        ngayHetHan: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.ngayHetHan ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.ngayHetHan}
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
                {isSubmitting ? "Đang tạo mã giảm giá..." : "Tạo mã giảm giá"}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danh sách voucher vừa tạo trong phiên */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs lg:col-span-6">
        <CardHeader>
          <CardTitle className="text-lg text-ink">
            Mã giảm giá vừa tạo trong phiên ({sessionVouchers.length})
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Danh sách này lưu cục bộ các mã vừa phát hành trong phiên làm việc
            hiện tại để bạn sao chép và kiểm thử nhanh tại trang /cart.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {sessionVouchers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-page/50 px-5 py-12 text-center">
              <p className="text-sm font-semibold text-ink">
                Chưa có mã nào được tạo trong phiên này
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sau khi phát hành mã ở biểu mẫu bên cạnh, mã sẽ hiển thị tại đây
                kèm nút sao chép nhanh.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessionVouchers.map((voucher) => {
                const isCopied = copiedCode === voucher.maCode;
                const discountLabel =
                  voucher.loaiGiam === "PERCENT"
                    ? `Giảm ${voucher.giaTriGiam}%${
                        voucher.giamToiDa
                          ? ` (tối đa ${formatVnd(voucher.giamToiDa)})`
                          : ""
                      }`
                    : `Giảm ${formatVnd(voucher.giaTriGiam)}`;

                return (
                  <div
                    key={voucher.maVoucher}
                    className="space-y-2.5 rounded-2xl border border-border bg-page/40 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-primary">
                          {voucher.maCode}
                        </span>
                        <Badge
                          variant="outline"
                          className="border-border bg-surface font-mono text-xs text-muted-foreground"
                        >
                          #{voucher.maVoucher}
                        </Badge>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopyCode(voucher.maCode)}
                        className="h-8 font-semibold"
                      >
                        {isCopied ? (
                          <Check
                            className="h-3.5 w-3.5 text-emerald-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isCopied ? "Đã sao chép" : "Sao chép mã"}</span>
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge
                        variant="secondary"
                        className="font-semibold text-ink"
                      >
                        {discountLabel}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-border bg-surface text-muted-foreground"
                      >
                        Đơn tối thiểu: {formatVnd(voucher.donToiThieu)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-border bg-surface text-muted-foreground"
                      >
                        Tối đa {voucher.soLuotToiDa} lượt
                      </Badge>
                    </div>

                    <div className="space-y-0.5 text-xs text-muted-foreground">
                      <p>
                        Hạn dùng:{" "}
                        <span className="font-mono text-ink">
                          {voucher.ngayBatDau
                            ? `${formatIsoDateTimeVi(voucher.ngayBatDau)} → `
                            : "Hiệu lực ngay → "}
                          {formatIsoDateTimeVi(voucher.ngayHetHan) ||
                            voucher.ngayHetHan}
                        </span>
                      </p>
                      {voucher.tenChienDich ? (
                        <p>Chiến dịch: {voucher.tenChienDich}</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}