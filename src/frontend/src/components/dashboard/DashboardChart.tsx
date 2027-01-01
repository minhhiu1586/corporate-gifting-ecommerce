"use client";

import { useEffect, useRef, useState } from "react";
import type { ECharts, EChartsOption } from "echarts";
import vietnam from "@/data/dashboard/vietnam-outline.json";

export interface ChartSelection {
  name: string;
  dataIndex: number;
}
interface Props {
  option: EChartsOption;
  label: string;
  onSelect?: (selection: ChartSelection) => void;
  height?: number;
}

export function DashboardChart({
  option,
  label,
  onSelect,
  height = 310,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const instance = useRef<ECharts | null>(null);
  const latest = useRef({ option, onSelect });
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    latest.current = { option, onSelect };
  }, [option, onSelect]);
  useEffect(() => {
    let alive = true;
    let observer: ResizeObserver | undefined;
    void import("echarts")
      .then((echarts) => {
        if (!alive || !container.current) return;
        // Public-domain Natural Earth country outline; points are from the API, not a province choropleth.
        echarts.registerMap(
          "qtv-vietnam",
          vietnam as Parameters<typeof echarts.registerMap>[1],
        );
        const chart = echarts.init(container.current, undefined, {
          renderer: "canvas",
        });
        instance.current = chart;
        chart.setOption({
          ...latest.current.option,
          animation: !window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches,
        });
        chart.on("click", (event) =>
          latest.current.onSelect?.({
            name: event.name,
            dataIndex: event.dataIndex,
          }),
        );
        observer = new ResizeObserver(() => chart.resize());
        observer.observe(container.current);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
      observer?.disconnect();
      instance.current?.dispose();
      instance.current = null;
    };
  }, []);
  useEffect(() => {
    instance.current?.setOption(
      {
        ...option,
        animation: !window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches,
      },
      { notMerge: true },
    );
  }, [option]);
  return failed ? (
    <p role="alert">Không tải được biểu đồ. Vui lòng tải lại trang.</p>
  ) : (
    <div
      ref={container}
      role="img"
      aria-label={label}
      style={{ width: "100%", height }}
    />
  );
}
