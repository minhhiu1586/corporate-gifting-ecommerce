"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { formatVnd } from "@/lib/catalog-utils";
import { dashboardService } from "@/services/dashboard-service";
import type { DashboardCharts } from "@/types/dashboard";

export type CampaignOption = {
  maChienDich: number;
  tenChienDich: string;
  duongDanSlug: string;
};

type ChannelPreset = {
  id: string;
  label: string;
  source: string;
  medium: string;
};

const CHANNEL_PRESETS: ChannelPreset[] = [
  { id: "facebook", label: "Facebook", source: "facebook", medium: "social" },
  { id: "zalo", label: "Zalo", source: "zalo", medium: "social" },
  { id: "tiktok", label: "TikTok", source: "tiktok", medium: "social" },
  { id: "email", label: "Email", source: "email", medium: "email" },
  { id: "google", label: "Google Ads", source: "google", medium: "cpc" },
  { id: "custom", label: "Kênh khác", source: "", medium: "referral" },
];

function cleanCampaignSlug(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function isoToday(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
}

export function CampaignLinkBuilder({
  campaigns,
}: {
  campaigns: CampaignOption[];
}) {
  const defaultSlug = campaigns[0]?.duongDanSlug ?? "";
  const [target, setTarget] = useState<string>(defaultSlug || "__home__");
  const [channelId, setChannelId] = useState<string>("facebook");
  const [customSource, setCustomSource] = useState<string>("");
  const [medium, setMedium] = useState<string>("social");
  const [utmCampaign, setUtmCampaign] = useState<string>(
    defaultSlug ? cleanCampaignSlug(defaultSlug) : "quatangviet_2027"
  );
  const [copied, setCopied] = useState<boolean>(false);
  const [downloadingQr, setDownloadingQr] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>("https://quatangviet.tech");
  const [attribution, setAttribution] = useState<DashboardCharts["attribution"]>(
    []
  );
  const [statsLoading, setStatsLoading] = useState<boolean>(true);
  const [statsRefresh, setStatsRefresh] = useState<number>(0);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (target === "__home__" && campaigns.length > 0 && !utmCampaign) {
      setTarget(campaigns[0].duongDanSlug);
      setUtmCampaign(cleanCampaignSlug(campaigns[0].duongDanSlug));
    }
  }, [campaigns, target, utmCampaign]);

  useEffect(() => {
    let alive = true;
    const today = isoToday();
    const toDate = today > "2026-12-31" ? today : "2026-12-31";
    setStatsLoading(true);
    void dashboardService
      .charts({ from: "2026-01-01", to: toDate }, 1)
      .then((res) => {
        if (alive) setAttribution(res.attribution ?? []);
      })
      .catch(() => {
        if (alive) setAttribution([]);
      })
      .finally(() => {
        if (alive) setStatsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [statsRefresh]);

  const activePreset =
    CHANNEL_PRESETS.find((c) => c.id === channelId) ?? CHANNEL_PRESETS[0];
  const resolvedSource = (
    channelId === "custom" ? customSource : activePreset.source
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  const generatedUrl = useMemo(() => {
    const path =
      target === "__home__"
        ? "/"
        : target === "__products__"
          ? "/products"
          : `/campaigns/${encodeURIComponent(target)}`;
    const params = new URLSearchParams();
    if (resolvedSource) params.set("utm_source", resolvedSource);
    if (medium.trim()) params.set("utm_medium", medium.trim().toLowerCase());
    if (utmCampaign.trim()) params.set("utm_campaign", utmCampaign.trim());
    const qs = params.toString();
    return `${origin}${path}${qs ? `?${qs}` : ""}`;
  }, [origin, target, resolvedSource, medium, utmCampaign]);

  const qrImageUrl = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(generatedUrl)}`,
    [generatedUrl]
  );

  const handleChannelSelect = (preset: ChannelPreset) => {
    setChannelId(preset.id);
    setMedium(preset.medium);
  };

  const handleTargetChange = (nextTarget: string) => {
    setTarget(nextTarget);
    if (nextTarget === "__home__") {
      setUtmCampaign("trang_chu_2027");
    } else if (nextTarget === "__products__") {
      setUtmCampaign("danh_muc_hop_qua");
    } else {
      setUtmCampaign(cleanCampaignSlug(nextTarget));
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadQr = async () => {
    setDownloadingQr(true);
    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `qr-${resolvedSource || "utm"}-${utmCampaign || "campaign"}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(qrImageUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingQr(false);
    }
  };

  const channelSummary = useMemo(() => {
    const map = new Map<
      string,
      { source: string; sessions: number; orders: number; revenue: number }
    >();
    attribution.forEach((row) => {
      const key = row.source || "direct";
      const prev = map.get(key) ?? {
        source: key,
        sessions: 0,
        orders: 0,
        revenue: 0,
      };
      map.set(key, {
        source: key,
        sessions: prev.sessions + row.sessions,
        orders: prev.orders + row.orders,
        revenue: prev.revenue + row.paymentValue,
      });
    });
    return [...map.values()].sort(
      (a, b) => b.orders - a.orders || b.sessions - a.sessions
    );
  }, [attribution]);

  return (
    <section
      id="tao-lien-ket-tiep-thi"
      className="panel space-y-5"
      aria-label="Tạo liên kết tiếp thị"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <Link2 className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Tạo liên kết tiếp thị (UTM & Mã QR)</span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Tạo đường dẫn gắn tham số UTM và mã QR cho từng kênh để theo dõi lượt
            truy cập và đơn hàng tự động.
          </p>
        </div>
        <Link
          href="/admin/store?tab=analytics"
          className="text-xs font-semibold text-primary hover:underline"
        >
          Mở báo cáo chi tiết →
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(240px,0.85fr)]">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#4e5970]">
              Chọn kênh tiếp thị
            </span>
            <div className="admin-status-pills">
              {CHANNEL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={channelId === preset.id}
                  onClick={() => handleChannelSelect(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#4e5970]">
              Trang đích / Chiến dịch
              <select
                value={target}
                onChange={(e) => handleTargetChange(e.target.value)}
              >
                {campaigns.map((c) => (
                  <option key={c.maChienDich} value={c.duongDanSlug}>
                    {c.tenChienDich}
                  </option>
                ))}
                <option value="__home__">Trang chủ (/)</option>
                <option value="__products__">Danh mục hộp quà (/products)</option>
              </select>
            </label>

            {channelId === "custom" ? (
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#4e5970]">
                Tên kênh (utm_source)
                <input
                  type="text"
                  value={customSource}
                  onChange={(e) => setCustomSource(e.target.value)}
                  placeholder="VD: linkedin, youtube, pr"
                />
              </label>
            ) : (
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#4e5970]">
                Loại kênh (utm_medium)
                <input
                  type="text"
                  value={medium}
                  onChange={(e) => setMedium(e.target.value)}
                  placeholder="social, email, cpc..."
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#4e5970] sm:col-span-2">
              Mã chiến dịch (utm_campaign)
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="VD: tet_2027"
              />
            </label>
          </div>

          <div className="rounded-xl border border-border bg-[#f8f9fc] p-3.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Đường dẫn UTM tự động
            </span>
            <p className="mt-1.5 break-all font-mono text-xs font-semibold text-ink">
              {generatedUrl}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? "Đã sao chép" : "Sao chép liên kết"}</span>
              </button>
              <a
                href={generatedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[9px] border border-border bg-white px-3.5 text-xs font-semibold text-ink hover:border-primary hover:text-primary"
              >
                <ExternalLink size={14} />
                <span>Mở thử</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-[#fafbfd] p-4 text-center">
          <span className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4e5970]">
            <QrCode size={14} />
            Mã QR liên kết
          </span>
          <div className="rounded-xl border border-border bg-white p-2.5 shadow-xs">
            <img
              src={qrImageUrl}
              alt="Mã QR liên kết tiếp thị"
              width={176}
              height={176}
              className="h-44 w-44"
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Quét trực tiếp bằng điện thoại để mở trang đích kèm UTM.
          </p>
          <button
            type="button"
            className="minor mt-3 inline-flex items-center gap-1.5"
            disabled={downloadingQr}
            onClick={() => void handleDownloadQr()}
          >
            <Download size={14} />
            <span>{downloadingQr ? "Đang tải..." : "Tải mã QR (PNG)"}</span>
          </button>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">
            Thống kê hiệu quả từng kênh (2026 – nay)
          </h3>
          <button
            type="button"
            className="minor inline-flex items-center gap-1.5"
            onClick={() => setStatsRefresh((v) => v + 1)}
          >
            <RefreshCw size={13} className={statsLoading ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </button>
        </div>

        {statsLoading ? (
          <p className="py-4 text-xs text-muted-foreground">
            Đang tải số liệu các kênh...
          </p>
        ) : channelSummary.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">
            Chưa có dữ liệu truy cập theo kênh.
          </p>
        ) : (
          <section className="order-list" aria-label="Thống kê từng kênh">
            <div className="order-line order-heading" aria-hidden="true">
              <span>Kênh (utm_source)</span>
              <span>Phiên truy cập</span>
              <span>Đơn mua</span>
              <span>Tỷ lệ chốt</span>
              <span>Giá trị đơn</span>
            </div>
            {channelSummary.map((row) => {
              const cvr =
                row.sessions > 0
                  ? `${((row.orders / row.sessions) * 100).toFixed(1).replace(".", ",")}%`
                  : "0%";
              return (
                <article key={row.source} className="order-line">
                  <div>
                    <strong className="font-mono text-ink">{row.source}</strong>
                  </div>
                  <span>{new Intl.NumberFormat("vi-VN").format(row.sessions)}</span>
                  <strong>{new Intl.NumberFormat("vi-VN").format(row.orders)}</strong>
                  <span>{cvr}</span>
                  <strong className="text-primary">
                    {formatVnd(row.revenue)}
                  </strong>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </section>
  );
}
