"use client";

import { scheduleLoad } from "@/lib/schedule-load";

import { useCallback, useEffect, useSyncExternalStore, useState, type FormEvent } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  Gift,
  Loader2,
  LogIn,
  Plus,
  RefreshCw,
  Trash2,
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
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  createSavedEvent,
  deleteSavedEvent,
  getSavedEvents,
} from "@/services/event-service";
import type {
  SavedEventCreateRequest,
  SavedEventResponse,
} from "@/types/event";

const EVENT_TYPE_PRESETS: ReadonlyArray<string> = [
  "Sinh nhật đối tác",
  "Kỷ niệm thành lập",
  "Tết & Dịp lễ",
  "Tri ân khách hàng",
  "Khác",
];

const REMIND_DAYS_PRESETS: ReadonlyArray<number> = [3, 7, 14, 30];

const MAX_EVENT_NAME_LENGTH = 150;
const MAX_EVENT_TYPE_LENGTH = 50;
const MAX_NOTE_LENGTH = 300;
const MIN_REMIND_DAYS = 1;
const MAX_REMIND_DAYS = 90;

interface EventFormErrors {
  tenSuKien?: string;
  loaiSuKien?: string;
  ngayDienRa?: string;
  nhacTruocSoNgay?: string;
  ghiChu?: string;
}

function formatIsoDateDdMmYyyy(isoDate: string): string {
  const datePart = isoDate.trim().split("T", 1)[0];
  const parts = datePart.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }
  const [year, month, day] = parts;
  if (!year || !month || !day) {
    return isoDate;
  }
  return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;
}

function getTodayYmdLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function calculateDaysRemaining(
  eventIsoDate: string,
  todayYmd: string
): number | null {
  const eventParts = eventIsoDate.trim().split("T", 1)[0].split("-");
  const todayParts = todayYmd.split("-");
  if (eventParts.length !== 3 || todayParts.length !== 3) {
    return null;
  }

  const eventYear = Number(eventParts[0]);
  const eventMonth = Number(eventParts[1]);
  const eventDay = Number(eventParts[2]);
  const todayYear = Number(todayParts[0]);
  const todayMonth = Number(todayParts[1]);
  const todayDay = Number(todayParts[2]);

  if (
    !Number.isInteger(eventYear) ||
    !Number.isInteger(eventMonth) ||
    !Number.isInteger(eventDay) ||
    !Number.isInteger(todayYear) ||
    !Number.isInteger(todayMonth) ||
    !Number.isInteger(todayDay)
  ) {
    return null;
  }

  const eventUtc = Date.UTC(eventYear, eventMonth - 1, eventDay);
  const todayUtc = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.round((eventUtc - todayUtc) / 86_400_000);
}

function getCountdownBadge(
  daysRemaining: number | null,
  nhacTruocSoNgay: number
): { label: string; className: string } | null {
  if (daysRemaining === null) {
    return null;
  }

  if (daysRemaining < 0) {
    return {
      label: "Đã qua",
      className: "border-border bg-page text-muted-foreground",
    };
  }

  if (daysRemaining === 0) {
    return {
      label: "Hôm nay",
      className: "border-emerald-300 bg-emerald-50 text-emerald-800",
    };
  }

  if (daysRemaining <= nhacTruocSoNgay) {
    return {
      label: `Còn ${daysRemaining} ngày`,
      className: "border-amber-300 bg-amber-50 text-amber-900",
    };
  }

  return {
    label: `Còn ${daysRemaining} ngày`,
    className: "border-sky-200 bg-sky-50 text-sky-800",
  };
}

function mapBackendFieldErrors(
  fields?: Record<string, string>
): EventFormErrors {
  if (!fields) {
    return {};
  }

  const mapped: EventFormErrors = {};
  if (fields.tenSuKien) mapped.tenSuKien = fields.tenSuKien;
  if (fields.loaiSuKien) mapped.loaiSuKien = fields.loaiSuKien;
  if (fields.ngayDienRa) mapped.ngayDienRa = fields.ngayDienRa;
  if (fields.nhacTruocSoNgay) mapped.nhacTruocSoNgay = fields.nhacTruocSoNgay;
  if (fields.ghiChu) mapped.ghiChu = fields.ghiChu;
  return mapped;
}

function subscribeToDayChange(update: () => void) {
  const timer = window.setInterval(update, 60000);
  return () => window.clearInterval(timer);
}

export function SavedEventsView() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const todayYmd = useSyncExternalStore(subscribeToDayChange, getTodayYmdLocal, () => null);

  const [events, setEvents] = useState<SavedEventResponse[]>([]);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [listError, setListError] = useState<string | null>(null);

  const [tenSuKien, setTenSuKien] = useState<string>("");
  const [loaiSuKien, setLoaiSuKien] = useState<string>("");
  const [ngayDienRa, setNgayDienRa] = useState<string>("");
  const [nhacTruocSoNgay, setNhacTruocSoNgay] = useState<string>("7");
  const [ghiChu, setGhiChu] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<EventFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);



  const fetchEvents = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoadingList(true);
      setListError(null);
    }

    try {
      const data = await getSavedEvents();
      setEvents(data);
      setListError(null);
    } catch (error: unknown) {
      setListError(getFriendlyErrorMessage(error));
    } finally {
      if (silent) {
        setIsRefreshing(false);
      } else {
        setIsLoadingList(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated || !user) return;
    return scheduleLoad(() => fetchEvents({ silent: false }));
  }, [isAuthLoading, isAuthenticated, user, fetchEvents]);

  const validateForm = (): {
    valid: boolean;
    errors: EventFormErrors;
    payload?: SavedEventCreateRequest;
  } => {
    const errors: EventFormErrors = {};
    const trimmedName = tenSuKien.trim();
    const trimmedType = loaiSuKien.trim();
    const trimmedDate = ngayDienRa.trim();
    const trimmedNote = ghiChu.trim();
    const parsedDays = Number(nhacTruocSoNgay);

    if (trimmedName.length === 0) {
      errors.tenSuKien = "Vui lòng nhập tên sự kiện.";
    } else if (trimmedName.length > MAX_EVENT_NAME_LENGTH) {
      errors.tenSuKien = `Tên sự kiện tối đa ${MAX_EVENT_NAME_LENGTH} ký tự.`;
    }

    if (trimmedType.length > MAX_EVENT_TYPE_LENGTH) {
      errors.loaiSuKien = `Loại sự kiện tối đa ${MAX_EVENT_TYPE_LENGTH} ký tự.`;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      errors.ngayDienRa = "Vui lòng chọn ngày diễn ra hợp lệ.";
    }

    if (
      !Number.isInteger(parsedDays) ||
      parsedDays < MIN_REMIND_DAYS ||
      parsedDays > MAX_REMIND_DAYS
    ) {
      errors.nhacTruocSoNgay = `Số ngày nhắc trước phải là số nguyên từ ${MIN_REMIND_DAYS} đến ${MAX_REMIND_DAYS}.`;
    }

    if (trimmedNote.length > MAX_NOTE_LENGTH) {
      errors.ghiChu = `Ghi chú tối đa ${MAX_NOTE_LENGTH} ký tự.`;
    }

    if (Object.keys(errors).length > 0) {
      return { valid: false, errors };
    }

    return {
      valid: true,
      errors: {},
      payload: {
        tenSuKien: trimmedName,
        loaiSuKien: trimmedType.length > 0 ? trimmedType : null,
        ngayDienRa: trimmedDate,
        nhacTruocSoNgay: parsedDays,
        ghiChu: trimmedNote.length > 0 ? trimmedNote : null,
      },
    };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const validation = validateForm();
    setFieldErrors(validation.errors);
    if (!validation.valid || !validation.payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createSavedEvent(validation.payload);
      setTenSuKien("");
      setLoaiSuKien("");
      setNgayDienRa("");
      setNhacTruocSoNgay("7");
      setGhiChu("");
      setFieldErrors({});
      setSubmitSuccess(
        "Đã lưu sự kiện thành công. Hệ thống sẽ gửi nhắc lịch theo số ngày bạn đã chọn."
      );
      await fetchEvents({ silent: true });
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        setSubmitError(error.message);
        setFieldErrors(mapBackendFieldErrors(error.fields));
      } else {
        setSubmitError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (id: number) => {
    if (deletingId !== null) return;
    setDeletingId(id);
    setDeleteError(null);

    try {
      await deleteSavedEvent(id);
      setEvents((prev) => prev.filter((item) => item.maSuKien !== id));
      setConfirmDeleteId(null);
    } catch (error: unknown) {
      setDeleteError(getFriendlyErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  if (isAuthLoading) {
    return (
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-page" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-page lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl bg-page lg:col-span-7" />
        </div>
      </section>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-page text-primary">
              <Bell className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-ink">
              Đăng nhập để quản lý lịch nhắc sự kiện
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Lưu lại sinh nhật đối tác, kỷ niệm thành lập hay các dịp lễ quan
              trọng để Quà Tặng Việt chủ động nhắc bạn chuẩn bị hộp quà đúng
              hẹn.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập ngay</span>
              </Link>
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>Chọn hộp quà ngay</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Tiện ích tài khoản</span>
          </div>
          <h1 className="text-2xl font-bold text-ink">Lịch nhắc sự kiện</h1>
          <p className="text-sm text-muted-foreground">
            Lưu sẵn các dịp tặng quà doanh nghiệp và cá nhân để chủ động chọn
            hộp quà đúng thời điểm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing || isLoadingList}
            onClick={() => void fetchEvents({ silent: true })}
            className="font-semibold"
          >
            <RefreshCw
              className={cn("h-4 w-4", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            <span>Làm mới</span>
          </Button>
          <Link
            href="/products"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-primary font-semibold text-white hover:opacity-95"
            )}
          >
            <Gift className="h-4 w-4" aria-hidden="true" />
            <span>Chọn hộp quà ngay</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Form thêm sự kiện mới */}
        <Card className="rounded-2xl border-border bg-surface shadow-xs lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-ink">
              <Plus className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Thêm sự kiện nhắc lịch</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Điền ngày diễn ra và số ngày cần nhắc trước để không bỏ lỡ dịp
              tặng quà quan trọng.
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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-tenSuKien" className="text-ink">
                    Tên sự kiện <span className="text-red-600">*</span>
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {tenSuKien.length}/{MAX_EVENT_NAME_LENGTH}
                  </span>
                </div>
                <Input
                  id="event-tenSuKien"
                  type="text"
                  maxLength={MAX_EVENT_NAME_LENGTH}
                  required
                  value={tenSuKien}
                  onChange={(e) => {
                    setTenSuKien(e.target.value);
                    if (fieldErrors.tenSuKien) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        tenSuKien: undefined,
                      }));
                    }
                  }}
                  placeholder="VD: Sinh nhật đối tác Minh An, Kỷ niệm thành lập công ty"
                  aria-invalid={Boolean(fieldErrors.tenSuKien)}
                />
                {fieldErrors.tenSuKien ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.tenSuKien}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-loaiSuKien" className="text-ink">
                    Loại sự kiện
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {loaiSuKien.length}/{MAX_EVENT_TYPE_LENGTH}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EVENT_TYPE_PRESETS.map((preset) => {
                    const isSelected = loaiSuKien.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setLoaiSuKien(isSelected ? "" : preset);
                          if (fieldErrors.loaiSuKien) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              loaiSuKien: undefined,
                            }));
                          }
                        }}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-medium transition",
                          isSelected
                            ? "border-primary bg-primary text-white"
                            : "border-border bg-page text-ink hover:border-primary/50"
                        )}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <Input
                  id="event-loaiSuKien"
                  type="text"
                  maxLength={MAX_EVENT_TYPE_LENGTH}
                  value={loaiSuKien}
                  onChange={(e) => {
                    setLoaiSuKien(e.target.value);
                    if (fieldErrors.loaiSuKien) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        loaiSuKien: undefined,
                      }));
                    }
                  }}
                  placeholder="Chọn nhanh ở trên hoặc tự nhập loại sự kiện"
                  aria-invalid={Boolean(fieldErrors.loaiSuKien)}
                />
                {fieldErrors.loaiSuKien ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.loaiSuKien}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="event-ngayDienRa" className="text-ink">
                    Ngày diễn ra <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    id="event-ngayDienRa"
                    type="date"
                    required
                    value={ngayDienRa}
                    onChange={(e) => {
                      setNgayDienRa(e.target.value);
                      if (fieldErrors.ngayDienRa) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          ngayDienRa: undefined,
                        }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.ngayDienRa)}
                  />
                  {fieldErrors.ngayDienRa ? (
                    <p className="text-xs font-medium text-red-600">
                      {fieldErrors.ngayDienRa}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="event-nhacTruocSoNgay" className="text-ink">
                    Nhắc trước (ngày) <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    id="event-nhacTruocSoNgay"
                    type="number"
                    min={MIN_REMIND_DAYS}
                    max={MAX_REMIND_DAYS}
                    step={1}
                    required
                    value={nhacTruocSoNgay}
                    onChange={(e) => {
                      setNhacTruocSoNgay(e.target.value);
                      if (fieldErrors.nhacTruocSoNgay) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          nhacTruocSoNgay: undefined,
                        }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.nhacTruocSoNgay)}
                  />
                  {fieldErrors.nhacTruocSoNgay ? (
                    <p className="text-xs font-medium text-red-600">
                      {fieldErrors.nhacTruocSoNgay}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Gợi ý:</span>
                {REMIND_DAYS_PRESETS.map((days) => {
                  const isActive = Number(nhacTruocSoNgay) === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => {
                        setNhacTruocSoNgay(String(days));
                        if (fieldErrors.nhacTruocSoNgay) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            nhacTruocSoNgay: undefined,
                          }));
                        }
                      }}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                        isActive
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-page text-ink hover:border-primary/50"
                      )}
                    >
                      {days} ngày
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-ghiChu" className="text-ink">
                    Ghi chú
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {ghiChu.length}/{MAX_NOTE_LENGTH}
                  </span>
                </div>
                <textarea
                  id="event-ghiChu"
                  rows={3}
                  maxLength={MAX_NOTE_LENGTH}
                  value={ghiChu}
                  onChange={(e) => {
                    setGhiChu(e.target.value);
                    if (fieldErrors.ghiChu) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        ghiChu: undefined,
                      }));
                    }
                  }}
                  placeholder="VD: Ngân sách dự kiến, sở thích người nhận hoặc mẫu thiệp muốn kèm theo..."
                  aria-invalid={Boolean(fieldErrors.ghiChu)}
                  className={cn(
                    "w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    fieldErrors.ghiChu && "border-red-400"
                  )}
                />
                {fieldErrors.ghiChu ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.ghiChu}
                  </p>
                ) : null}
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
                <span>{isSubmitting ? "Đang lưu..." : "Lưu sự kiện"}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Danh sách sự kiện đã lưu */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">
              Sự kiện đã lưu ({events.length})
            </h2>
          </div>

          {deleteError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{deleteError}</span>
            </div>
          ) : null}

          {isLoadingList ? (
            <div className="space-y-3">
              <div className="h-32 animate-pulse rounded-2xl bg-page" />
              <div className="h-32 animate-pulse rounded-2xl bg-page" />
              <div className="h-32 animate-pulse rounded-2xl bg-page" />
            </div>
          ) : listError ? (
            <Card className="rounded-2xl border-red-200 bg-surface shadow-xs">
              <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                <AlertCircle
                  className="h-8 w-8 text-red-600"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-ink">{listError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchEvents({ silent: false })}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Thử lại</span>
                </Button>
              </CardContent>
            </Card>
          ) : events.length === 0 ? (
            <Card className="rounded-2xl border-border bg-surface shadow-xs">
              <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-page text-muted-foreground">
                  <Calendar className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-ink">
                    Bạn chưa lưu sự kiện nào
                  </p>
                  <p className="max-w-md text-sm text-muted-foreground">
                    Thêm các ngày sinh nhật đối tác, kỷ niệm công ty hoặc dịp lễ
                    ở biểu mẫu bên cạnh để nhận thông báo chuẩn bị quà sớm.
                  </p>
                </div>
                <Link
                  href="/products"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-1 font-semibold"
                  )}
                >
                  <Gift className="h-4 w-4" aria-hidden="true" />
                  <span>Khám phá hộp quà</span>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {events.map((item) => {
                const daysRemaining = todayYmd
                  ? calculateDaysRemaining(item.ngayDienRa, todayYmd)
                  : null;
                const countdown = getCountdownBadge(
                  daysRemaining,
                  item.nhacTruocSoNgay
                );
                const isConfirming = confirmDeleteId === item.maSuKien;
                const isDeleting = deletingId === item.maSuKien;

                return (
                  <Card
                    key={item.maSuKien}
                    className="rounded-2xl border-border bg-surface shadow-xs"
                  >
                    <CardContent className="space-y-3 p-4 sm:p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-ink">
                              {item.tenSuKien}
                            </h3>
                            {item.loaiSuKien ? (
                              <Badge
                                variant="secondary"
                                className="text-xs font-medium"
                              >
                                {item.loaiSuKien}
                              </Badge>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-mono font-medium text-ink">
                              <Calendar
                                className="h-3.5 w-3.5 text-primary"
                                aria-hidden="true"
                              />
                              <span>
                                {formatIsoDateDdMmYyyy(item.ngayDienRa)}
                              </span>
                            </span>

                            <Badge
                              variant="outline"
                              className="border-border bg-page text-xs font-medium text-ink"
                            >
                              Nhắc trước {item.nhacTruocSoNgay} ngày
                            </Badge>

                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs font-medium",
                                item.trangThai
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-border bg-page text-muted-foreground"
                              )}
                            >
                              {item.trangThai ? "Đang bật" : "Tạm tắt"}
                            </Badge>

                            {countdown ? (
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-xs font-semibold",
                                  countdown.className
                                )}
                              >
                                {countdown.label}
                              </Badge>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {isConfirming ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={isDeleting}
                                onClick={() =>
                                  void handleConfirmDelete(item.maSuKien)
                                }
                                className="bg-red-600 font-semibold text-white hover:bg-red-700"
                              >
                                {isDeleting ? (
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Trash2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {isDeleting ? "Đang xóa..." : "Xác nhận xóa"}
                                </span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Hủy
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={deletingId !== null}
                              onClick={() => {
                                setDeleteError(null);
                                setConfirmDeleteId(item.maSuKien);
                              }}
                              className="border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Xóa</span>
                            </Button>
                          )}
                        </div>
                      </div>

                      {item.ghiChu ? (
                        <p className="whitespace-pre-line rounded-xl border border-border/70 bg-page/70 px-3 py-2 text-xs text-muted-foreground">
                          {item.ghiChu}
                        </p>
                      ) : null}

                      <div className="flex justify-end pt-1">
                        <Link
                          href="/products"
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "text-xs font-semibold"
                          )}
                        >
                          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Chọn hộp quà ngay</span>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}