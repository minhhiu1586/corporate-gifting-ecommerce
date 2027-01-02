import type { EChartsOption } from "echarts";
import type { DashboardCharts, DashboardSecurity } from "@/types/dashboard";

const PALETTE = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

const STATE_COLORS: Record<string, string> = {
  DELIVERED: "#10b981",
  PAID: "#3b82f6",
  PREPARING: "#8b5cf6",
  SHIPPING: "#f59e0b",
  PENDING: "#94a3b8",
  CANCELLED: "#ef4444",
};

export const count = (value: number) =>
  new Intl.NumberFormat("vi-VN").format(value);

export const money = (value: number | null) =>
  value === null
    ? "—"
    : new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }).format(value);

export const compactMoney = (value: number) => {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1).replace(".", ",")} tỷ`;
  }
  if (value >= 1_000_000) {
    return `${Math.round(value / 1_000_000)} tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return `${value}`;
};

export const rate = (value: number | null) =>
  value === null
    ? "—"
    : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(value)}%`;

export const eventLabels: Record<string, string> = {
  page_view: "Truy cập trang",
  product_view: "Xem hộp quà",
  open_editor: "Mở thiết kế thiệp",
  add_to_cart: "Thêm vào giỏ",
  begin_checkout: "Vào thanh toán",
  purchase: "Thanh toán xong",
};

export const statusLabels: Record<string, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  PREPARING: "Đang chuẩn bị",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
};

export const alertTypeLabels: Record<string, string> = {
  LOGIN_BRUTE_FORCE: "Đăng nhập sai nhiều lần",
  HMAC_INVALID: "Sai chữ ký thanh toán",
  WEBHOOK_SIGNATURE_INVALID: "Sai chữ ký webhook",
  QR_SPAM: "Quét QR bất thường",
  ORDER_CANCEL_SPIKE: "Hủy đơn bất thường",
  RATE_LIMIT_EXCEEDED: "Vượt giới hạn truy cập",
};

function baseOption(name: string): EChartsOption {
  return {
    color: PALETTE,
    animationDuration: 320,
    textStyle: {
      fontFamily: "Be Vietnam Pro, system-ui, sans-serif",
      fontSize: 12,
      color: "#475569",
    },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: "#0f172a",
      borderColor: "#1e293b",
      borderWidth: 1,
      padding: [10, 12],
      textStyle: {
        color: "#f8fafc",
        fontSize: 12,
        fontFamily: "Be Vietnam Pro, system-ui, sans-serif",
      },
    },
    toolbox: {
      right: 6,
      top: 0,
      itemSize: 14,
      iconStyle: { borderColor: "#94a3b8" },
      feature: {
        saveAsImage: { name, title: "Tải PNG", pixelRatio: 2 },
      },
    },
    aria: { enabled: true },
  };
}

export function chartOptions(
  data: DashboardCharts,
  filePrefix: string
): Record<string, EChartsOption> {
  const monthly = data.seasonalSeries;
  const products = data.productBreakdown.slice(0, 8);
  const totalStateOrders = data.orderStates.reduce((s, x) => s + x.value, 0);
  const totalGeoOrders = data.geoOrders.reduce((s, x) => s + x.orders, 0);
  const sortedGeo = [...data.geoOrders].sort((a, b) => b.orders - a.orders);
  const topGeoNames = new Set(sortedGeo.slice(0, 5).map((g) => g.name));
  const maxGeoOrders = Math.max(1, sortedGeo[0]?.orders ?? 1);

  const sourceGroups = new Map<string, { orders: number; sessions: number }>();
  data.attribution.forEach((row) => {
    const prev = sourceGroups.get(row.source) ?? { orders: 0, sessions: 0 };
    sourceGroups.set(row.source, {
      orders: prev.orders + row.orders,
      sessions: prev.sessions + row.sessions,
    });
  });
  const sources = [...sourceGroups].sort((a, b) => b[1].orders - a[1].orders);

  const qrScanned = data.qrReach.scannedOrders;
  const qrUnscanned = Math.max(0, data.qrReach.activeOrders - qrScanned);
  const qrRateText =
    data.qrReach.activeOrders > 0
      ? `${Math.round((qrScanned / data.qrReach.activeOrders) * 100)}%`
      : "0%";

  const maxFunnel = Math.max(
    1,
    ...data.utmFunnel.map((item) => item.sessions)
  );

  return {
    seasonal: {
      ...baseOption(`${filePrefix}-doanh-thu-thang`),
      tooltip: {
        ...baseOption("").tooltip,
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return "";
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const m = monthly[idx];
          if (!m) return "";
          const label = `${m.month.slice(5)}/${m.month.slice(0, 4)}`;
          return [
            `Tháng ${label}`,
            `Doanh thu: ${money(m.paymentValue)}`,
            `Đơn đã thanh toán: ${count(m.paidOrders)}`,
            `Tổng đơn tạo: ${count(m.ordersCreated)}`,
          ].join("<br/>");
        },
      },
      legend: {
        top: 2,
        left: 0,
        icon: "roundRect",
        itemWidth: 12,
        itemHeight: 8,
        textStyle: { color: "#475569", fontSize: 12 },
        data: ["Doanh thu", "Đơn đã thanh toán"],
      },
      grid: { left: 10, right: 12, top: 44, bottom: 16, containLabel: true },
      xAxis: {
        type: "category",
        data: monthly.map((m) => m.month),
        axisLine: { lineStyle: { color: "#e2e8f0" } },
        axisTick: { show: false },
        axisLabel: {
          color: "#64748b",
          fontSize: 11,
          formatter: (v: string) => `T${Number(v.slice(5))}/${v.slice(2, 4)}`,
        },
      },
      yAxis: [
        {
          type: "value",
          axisLabel: {
            color: "#64748b",
            fontSize: 11,
            formatter: (v: number) => compactMoney(v),
          },
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
        },
        {
          type: "value",
          minInterval: 1,
          axisLabel: {
            color: "#64748b",
            fontSize: 11,
            formatter: (v: number) => `${v}`,
          },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: "Doanh thu",
          type: "bar",
          barMaxWidth: 28,
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: "#9b1c36",
          },
          emphasis: { itemStyle: { color: "#7f142b" } },
          data: monthly.map((m) => m.paymentValue),
        },
        {
          name: "Đơn đã thanh toán",
          type: "line",
          yAxisIndex: 1,
          smooth: 0.35,
          symbol: "circle",
          symbolSize: 7,
          lineStyle: { width: 2.5, color: "#0ea5e9" },
          itemStyle: { color: "#0ea5e9", borderColor: "#ffffff", borderWidth: 2 },
          data: monthly.map((m) => m.paidOrders),
        },
      ],
    },

    states: {
      ...baseOption(`${filePrefix}-trang-thai-don`),
      title: {
        text: count(totalStateOrders),
        subtext: "Tổng đơn",
        left: "33%",
        top: "40%",
        textAlign: "center",
        textStyle: {
          fontSize: 22,
          fontWeight: 700,
          color: "#0f172a",
          fontFamily: "Be Vietnam Pro, sans-serif",
        },
        subtextStyle: {
          fontSize: 11,
          color: "#64748b",
          fontFamily: "Be Vietnam Pro, sans-serif",
        },
      },
      tooltip: {
        ...baseOption("").tooltip,
        formatter: (p: unknown) => {
          const item = p as { name: string; value: number; percent: number };
          return `${item.name}<br/>${count(item.value)} đơn (${item.percent}%)`;
        },
      },
      legend: {
        orient: "vertical",
        right: 4,
        top: "middle",
        icon: "circle",
        itemWidth: 9,
        itemHeight: 9,
        itemGap: 10,
        textStyle: { color: "#334155", fontSize: 12 },
        formatter: (name: string) => {
          const found = data.orderStates.find(
            (s) => (statusLabels[s.name] ?? s.name) === name
          );
          if (!found || totalStateOrders === 0) return name;
          const pct = Math.round((found.value / totalStateOrders) * 100);
          return `${name}  ${count(found.value)} (${pct}%)`;
        },
      },
      series: [
        {
          name: "Trạng thái đơn",
          type: "pie",
          stillShowZeroSum: false,
          radius: ["54%", "78%"],
          center: ["34%", "50%"],
          itemStyle: { borderColor: "#ffffff", borderWidth: 2 },
          label: { show: false },
          data: data.orderStates.map((s) => ({
            name: statusLabels[s.name] ?? s.name,
            value: s.value,
            itemStyle: { color: STATE_COLORS[s.name] ?? "#64748b" },
          })),
        },
      ],
    },

    combo: {
      ...baseOption(`${filePrefix}-danh-muc-qua`),
      grid: { left: 8, right: 54, top: 18, bottom: 12, containLabel: true },
      tooltip: {
        ...baseOption("").tooltip,
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const c = data.comboBreakdown[idx];
          if (!c) return "";
          return [
            c.name,
            `Số lượng: ${count(c.boxes)} hộp`,
            `Đơn hàng: ${count(c.orders)} đơn`,
            `Giá trị: ${money(c.lineValue)}`,
          ].join("<br/>");
        },
      },
      xAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
        axisLabel: { color: "#64748b", fontSize: 11 },
      },
      yAxis: {
        type: "category",
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#334155", fontSize: 12, width: 115, overflow: "truncate" },
        data: data.comboBreakdown.map((c) => c.name.replace(/^Quà /, "")),
      },
      series: [
        {
          type: "bar",
          barMaxWidth: 20,
          itemStyle: {
            borderRadius: [0, 6, 6, 0],
            color: (params: { dataIndex: number }) =>
              PALETTE[params.dataIndex % PALETTE.length],
          },
          label: {
            show: true,
            position: "right",
            color: "#334155",
            fontWeight: 600,
            fontSize: 11,
            formatter: "{c}",
          },
          data: data.comboBreakdown.map((c) => c.boxes),
        },
      ],
    },

    qr: {
      ...baseOption(`${filePrefix}-qr`),
      title: {
        text: qrRateText,
        subtext: "Đã quét QR",
        left: "34%",
        top: "39%",
        textAlign: "center",
        textStyle: {
          fontSize: 22,
          fontWeight: 700,
          color: "#0f172a",
          fontFamily: "Be Vietnam Pro, sans-serif",
        },
        subtextStyle: {
          fontSize: 11,
          color: "#64748b",
          fontFamily: "Be Vietnam Pro, sans-serif",
        },
      },
      tooltip: {
        ...baseOption("").tooltip,
        formatter: (p: unknown) => {
          const item = p as { name: string; value: number; percent: number };
          return `${item.name}<br/>${count(item.value)} đơn (${item.percent}%)`;
        },
      },
      legend: {
        orient: "vertical",
        right: 6,
        top: "middle",
        icon: "circle",
        itemWidth: 9,
        itemHeight: 9,
        itemGap: 12,
        textStyle: { color: "#334155", fontSize: 12 },
      },
      series: [
        {
          name: "Mã QR lời chúc",
          type: "pie",
          stillShowZeroSum: false,
          radius: ["54%", "78%"],
          center: ["35%", "50%"],
          itemStyle: { borderColor: "#ffffff", borderWidth: 2 },
          label: { show: false },
          data: [
            {
              name: `Đã quét (${count(qrScanned)})`,
              value: qrScanned,
              itemStyle: { color: "#10b981" },
            },
            {
              name: `Chưa quét (${count(qrUnscanned)})`,
              value: qrUnscanned,
              itemStyle: { color: "#e2e8f0" },
            },
          ],
        },
      ],
    },

    geo: {
      ...baseOption(`${filePrefix}-ban-do-giao-hang`),
      visualMap: {
        min: 0,
        max: maxGeoOrders,
        dimension: 2,
        left: 8,
        bottom: 8,
        itemWidth: 10,
        itemHeight: 72,
        text: ["Nhiều đơn", "Ít"],
        textStyle: { color: "#64748b", fontSize: 10 },
        inRange: {
          color: ["#f59e0b", "#e11d48", "#881337"],
        },
      },
      geo: {
        map: "qtv-vietnam",
        roam: true,
        zoom: 1.15,
        center: [106.2, 16.0],
        scaleLimit: { min: 0.9, max: 5 },
        itemStyle: {
          areaColor: "#eff6ff",
          borderColor: "#93c5fd",
          borderWidth: 1.1,
          shadowColor: "rgba(37, 99, 235, 0.08)",
          shadowBlur: 10,
        },
        emphasis: {
          label: { show: false },
          itemStyle: { areaColor: "#dbeafe", borderColor: "#3b82f6" },
        },
      },
      series: [
        {
          name: "Tỉnh thành giao hàng",
          type: "scatter",
          coordinateSystem: "geo",
          symbolSize: (v: number[]) =>
            Math.max(9, Math.min(26, 7 + Math.sqrt(v[2]) * 2.1)),
          itemStyle: {
            opacity: 0.9,
            borderColor: "#ffffff",
            borderWidth: 1.5,
          },
          tooltip: {
            formatter: (p: unknown) => {
              const d = p as { name: string; value: number[] };
              const share =
                totalGeoOrders > 0
                  ? ((d.value[2] / totalGeoOrders) * 100).toFixed(1)
                  : "0";
              return [
                d.name,
                `Đơn hàng: ${count(d.value[2])} (${share}%)`,
                `Số hộp: ${count(d.value[3])} hộp`,
              ].join("<br/>");
            },
          },
          data: sortedGeo
            .filter((g) => !topGeoNames.has(g.name))
            .map((g) => ({
              name: g.name,
              value: [g.longitude, g.latitude, g.orders, g.boxes],
            })),
        },
        {
          name: "Khu vực trọng điểm",
          type: "effectScatter",
          coordinateSystem: "geo",
          showEffectOn: "render",
          rippleEffect: { brushType: "stroke", scale: 2.6, period: 4 },
          symbolSize: (v: number[]) =>
            Math.max(12, Math.min(30, 9 + Math.sqrt(v[2]) * 2.3)),
          itemStyle: {
            borderColor: "#ffffff",
            borderWidth: 1.8,
            shadowBlur: 8,
            shadowColor: "rgba(155, 28, 54, 0.35)",
          },
          label: {
            show: true,
            position: "right",
            distance: 6,
            formatter: "{b}",
            color: "#1e293b",
            fontWeight: 600,
            fontSize: 11,
            backgroundColor: "rgba(255, 255, 255, 0.88)",
            borderColor: "#e2e8f0",
            borderWidth: 1,
            borderRadius: 4,
            padding: [2, 6],
          },
          tooltip: {
            formatter: (p: unknown) => {
              const d = p as { name: string; value: number[] };
              const share =
                totalGeoOrders > 0
                  ? ((d.value[2] / totalGeoOrders) * 100).toFixed(1)
                  : "0";
              return [
                d.name,
                `Đơn hàng: ${count(d.value[2])} (${share}%)`,
                `Số hộp: ${count(d.value[3])} hộp`,
              ].join("<br/>");
            },
          },
          data: sortedGeo
            .filter((g) => topGeoNames.has(g.name))
            .map((g) => ({
              name: g.name,
              value: [g.longitude, g.latitude, g.orders, g.boxes],
            })),
        },
      ],
    },

    products: {
      ...baseOption(`${filePrefix}-top-hop-qua`),
      grid: { left: 8, right: 32, top: 38, bottom: 16, containLabel: true },
      legend: {
        top: 2,
        left: 0,
        icon: "roundRect",
        itemWidth: 12,
        itemHeight: 8,
        data: ["Tiêu chuẩn", "Có thiết kế Premium"],
      },
      tooltip: {
        ...baseOption("").tooltip,
        trigger: "axis",
        axisPointer: { type: "shadow" },
      },
      xAxis: {
        type: "value",
        minInterval: 1,
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
        axisLabel: { color: "#64748b", fontSize: 11 },
      },
      yAxis: {
        type: "category",
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        data: products.map((p) => p.name),
        axisLabel: {
          color: "#334155",
          fontSize: 12,
          width: 155,
          overflow: "truncate",
        },
      },
      series: [
        {
          name: "Tiêu chuẩn",
          type: "bar",
          stack: "boxes",
          barMaxWidth: 20,
          itemStyle: { color: "#3b82f6" },
          data: products.map((p) => Math.max(0, p.boxes - p.premiumBoxes)),
        },
        {
          name: "Có thiết kế Premium",
          type: "bar",
          stack: "boxes",
          barMaxWidth: 20,
          itemStyle: { color: "#9b1c36", borderRadius: [0, 5, 5, 0] },
          data: products.map((p) => p.premiumBoxes),
        },
      ],
    },

    funnel: {
      ...baseOption(`${filePrefix}-pheu-chuyen-doi`),
      tooltip: {
        ...baseOption("").tooltip,
        formatter: (p: unknown) => {
          const item = p as { name: string; value: number };
          const pct = ((item.value / maxFunnel) * 100).toFixed(1);
          return `${item.name}<br/>${count(item.value)} phiên (${pct}% so với đầu phễu)`;
        },
      },
      series: [
        {
          type: "funnel",
          left: "4%",
          width: "52%",
          top: 18,
          bottom: 18,
          minSize: "12%",
          maxSize: "100%",
          sort: "none",
          gap: 5,
          itemStyle: { borderColor: "#ffffff", borderWidth: 1.5, borderRadius: 4 },
          label: {
            show: true,
            position: "right",
            color: "#334155",
            fontSize: 12,
            fontWeight: 500,
            formatter: (p: unknown) => {
              const item = p as { name?: string; value?: unknown };
              const val = Number(item.value ?? 0);
              const pct = Math.round((val / maxFunnel) * 100);
              return `${item.name ?? ""}: ${count(val)} (${pct}%)`;
            },
          },
          labelLine: {
            length: 12,
            lineStyle: { color: "#cbd5e1", width: 1 },
          },
          data: data.utmFunnel.map((s, idx) => ({
            name: eventLabels[s.eventType] ?? s.eventType,
            value: s.sessions,
            itemStyle: { color: PALETTE[idx % PALETTE.length] },
          })),
        },
      ],
    },

    sources: {
      ...baseOption(`${filePrefix}-nguon-truy-cap`),
      grid: { left: 10, right: 16, top: 34, bottom: 16, containLabel: true },
      tooltip: {
        ...baseOption("").tooltip,
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const entry = sources[idx];
          if (!entry) return "";
          return [
            `Nguồn: ${entry[0]}`,
            `Đơn thanh toán: ${count(entry[1].orders)}`,
            `Phiên truy cập: ${count(entry[1].sessions)}`,
          ].join("<br/>");
        },
      },
      xAxis: {
        type: "category",
        data: sources.map(([name]) => name),
        axisLine: { lineStyle: { color: "#e2e8f0" } },
        axisTick: { show: false },
        axisLabel: { color: "#475569", fontSize: 12 },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
        axisLabel: { color: "#64748b", fontSize: 11 },
      },
      series: [
        {
          name: "Đơn thanh toán",
          type: "bar",
          barMaxWidth: 38,
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: (params: { dataIndex: number }) =>
              PALETTE[params.dataIndex % PALETTE.length],
          },
          label: {
            show: true,
            position: "top",
            color: "#334155",
            fontWeight: 600,
            fontSize: 11,
          },
          data: sources.map(([, val]) => val.orders),
        },
      ],
    },
  };
}

export function securityChartOption(
  safety: DashboardSecurity,
  filePrefix: string
): EChartsOption {
  const alerts = safety.thongKeCanhBao;
  return {
    ...baseOption(`${filePrefix}-an-toan`),
    grid: { left: 10, right: 44, top: 20, bottom: 14, containLabel: true },
    tooltip: {
      ...baseOption("").tooltip,
      trigger: "axis",
      axisPointer: { type: "shadow" },
    },
    xAxis: {
      type: "value",
      minInterval: 1,
      splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
      axisLabel: { color: "#64748b", fontSize: 11 },
    },
    yAxis: {
      type: "category",
      inverse: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#334155", fontSize: 12, width: 170, overflow: "truncate" },
      data: alerts.map((a) => alertTypeLabels[a.name] ?? a.name),
    },
    series: [
      {
        name: "Số cảnh báo",
        type: "bar",
        barMaxWidth: 22,
        itemStyle: { borderRadius: [0, 6, 6, 0], color: "#f59e0b" },
        label: {
          show: true,
          position: "right",
          color: "#334155",
          fontWeight: 600,
          fontSize: 11,
        },
        data: alerts.map((a) => a.value),
      },
    ],
  };
}
