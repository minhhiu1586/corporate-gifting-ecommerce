import type { EChartsOption } from "echarts";
import type { DashboardCharts } from "@/types/dashboard";

const colors = [
  "#9b1c36",
  "#c88a2e",
  "#2f7d57",
  "#475569",
  "#d95d5d",
  "#7c5cbf",
];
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
export const rate = (value: number | null) =>
  value === null
    ? "—"
    : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(value)}%`;
export const eventLabels: Record<string, string> = {
  page_view: "Vào trang",
  product_view: "Xem sản phẩm",
  add_to_cart: "Thêm giỏ",
  begin_checkout: "Đặt hàng",
  purchase: "Thanh toán",
};
export const statusLabels: Record<string, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  PREPARING: "Đang chuẩn bị",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
};

function base(name: string): EChartsOption {
  return {
    color: colors,
    animationDuration: 250,
    textStyle: {
      fontFamily: "Be Vietnam Pro, sans-serif",
      fontSize: 11,
      color: "#52666f",
    },
    // Canvas text tooltips avoid interpreting product/source labels as HTML.
    tooltip: { trigger: "item", renderMode: "richText", confine: true },
    toolbox: {
      right: 6,
      feature: { saveAsImage: { name, title: "Lưu PNG", pixelRatio: 2 } },
    },
    aria: { enabled: true },
    grid: { left: 62, right: 25, top: 40, bottom: 45 },
  };
}
export function chartOptions(
  data: DashboardCharts,
  filePrefix: string,
): Record<string, EChartsOption> {
  const monthly = data.seasonalSeries;
  const products = data.productBreakdown.slice(0, 10);
  const sourceGroups = new Map<string, { orders: number; sessions: number }>();
  data.attribution.forEach((row) => {
    const old = sourceGroups.get(row.source) ?? { orders: 0, sessions: 0 };
    sourceGroups.set(row.source, {
      orders: old.orders + row.orders,
      sessions: old.sessions + row.sessions,
    });
  });
  const sources = [...sourceGroups].sort((a, b) => b[1].orders - a[1].orders);
  return {
    seasonal: {
      ...base(`${filePrefix}-mua-vu`),
      tooltip: { trigger: "axis", renderMode: "richText" },
      legend: { bottom: 0, data: ["Giá trị đơn đã thu", "Đơn trả tiền"] },
      xAxis: {
        type: "category",
        data: monthly.map((m) => m.month),
        axisLabel: {
          formatter: (v: string) => v.slice(5) + "/" + v.slice(0, 4),
        },
      },
      yAxis: [
        {
          type: "value",
          axisLabel: { formatter: (v: number) => `${count(v / 1_000_000)}tr` },
          splitLine: { lineStyle: { color: "#edf1f1" } },
        },
        { type: "value", splitLine: { show: false } },
      ],
      series: [
        {
          name: "Giá trị đơn đã thu",
          type: "bar",
          barMaxWidth: 26,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: monthly.map((m) => m.paymentValue),
        },
        {
          name: "Đơn trả tiền",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          data: monthly.map((m) => m.paidOrders),
        },
      ],
    },
    combo: {
      ...base(`${filePrefix}-co-cau-qua`),
      grid: { left: 130, right: 35, top: 35, bottom: 25 },
      xAxis: {
        type: "value",
        name: "Hộp",
        splitLine: { lineStyle: { color: "#edf1f1" } },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: data.comboBreakdown.map((c) => c.name.replace(/^Quà /, "")),
      },
      series: [
        {
          type: "bar",
          barMaxWidth: 25,
          itemStyle: { borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: "right" },
          data: data.comboBreakdown.map((c) => c.boxes),
        },
      ],
    },
    products: {
      ...base(`${filePrefix}-san-pham-premium`),
      grid: { left: 155, right: 25, top: 40, bottom: 45 },
      legend: { bottom: 0, data: ["Tiêu chuẩn", "Premium (gồm miễn phí)"] },
      tooltip: { trigger: "axis", renderMode: "richText", confine: true },
      xAxis: { type: "value", name: "Hộp", minInterval: 1 },
      yAxis: {
        type: "category",
        inverse: true,
        data: products.map((p) => p.name),
        axisLabel: { width: 135, overflow: "truncate" },
      },
      series: [
        {
          name: "Tiêu chuẩn",
          type: "bar",
          stack: "boxes",
          barMaxWidth: 22,
          data: products.map((p) => p.boxes - p.premiumBoxes),
        },
        {
          name: "Premium (gồm miễn phí)",
          type: "bar",
          stack: "boxes",
          barMaxWidth: 22,
          data: products.map((p) => p.premiumBoxes),
        },
      ],
    },
    funnel: {
      ...base(`${filePrefix}-pheu`),
      series: [
        {
          type: "funnel",
          left: "12%",
          width: "76%",
          top: 35,
          bottom: 15,
          minSize: "8%",
          maxSize: "100%",
          sort: "descending",
          gap: 4,
          label: {
            position: "inside",
            formatter: "{b}: {c}",
            color: "#fff",
            fontSize: 12,
          },
          data: data.utmFunnel.map((s) => ({
            name: eventLabels[s.eventType] ?? s.eventType,
            value: s.sessions,
          })),
        },
      ],
    },
    qr: {
      ...base(`${filePrefix}-qr`),
      legend: { bottom: 0 },
      series: [
        {
          name: "Đơn có QR",
          type: "pie",
          stillShowZeroSum: false,
          radius: ["47%", "72%"],
          center: ["50%", "45%"],
          label: { formatter: "{b}\n{c} đơn", fontSize: 11 },
          data: [
            {
              name: "Đã có lượt quét hợp lệ",
              value: data.qrReach.scannedOrders,
            },
            {
              name: "Chưa có lượt quét hợp lệ",
              value: data.qrReach.activeOrders - data.qrReach.scannedOrders,
            },
          ],
        },
      ],
    },
    geo: {
      ...base(`${filePrefix}-dia-ly`),
      geo: {
        map: "qtv-vietnam",
        roam: true,
        layoutCenter: ["50%", "50%"],
        layoutSize: "97%",
        itemStyle: { areaColor: "#f7f1ee", borderColor: "#ccb7b2" },
        emphasis: { itemStyle: { areaColor: "#f0e1dc" } },
      },
      series: [
        {
          name: "Đơn trả tiền theo điểm giao",
          type: "scatter",
          coordinateSystem: "geo",
          symbolSize: (v: number[]) => Math.min(36, 8 + Math.sqrt(v[2]) * 1.4),
          itemStyle: {
            color: "#9b1c36",
            opacity: 0.88,
            borderColor: "#fff",
            borderWidth: 1.5,
          },
          tooltip: {
            formatter: (p: unknown) => {
              const d = p as { name: string; value: number[] };
              return `${d.name}\n${count(d.value[2])} đơn · ${count(d.value[3])} hộp`;
            },
          },
          data: data.geoOrders.map((g) => ({
            name: g.name,
            value: [g.longitude, g.latitude, g.orders, g.boxes],
          })),
        },
      ],
    },
    sources: {
      ...base(`${filePrefix}-nguon`),
      tooltip: { trigger: "axis", renderMode: "richText" },
      xAxis: { type: "category", data: sources.map(([name]) => name) },
      yAxis: { type: "value", name: "Đơn mua", minInterval: 1 },
      series: [
        {
          name: "Đơn có purchase hợp lệ",
          type: "bar",
          barMaxWidth: 42,
          data: sources.map(([, value]) => value.orders),
          label: { show: true, position: "top" },
        },
      ],
    },
    states: {
      ...base(`${filePrefix}-trang-thai`),
      legend: { bottom: 0, type: "scroll", icon: "circle", itemWidth: 10, itemHeight: 10 },
      series: [
        {
          type: "pie",
          stillShowZeroSum: false,
          radius: ["44%", "70%"],
          center: ["50%", "44%"],
          avoidLabelOverlap: true,
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 12, fontWeight: "bold", formatter: "{b}\n{c} đơn" },
          },
          data: data.orderStates.map((s) => ({
            name: statusLabels[s.name] ?? s.name,
            value: s.value,
          })),
        },
      ],
    },
  };
}
