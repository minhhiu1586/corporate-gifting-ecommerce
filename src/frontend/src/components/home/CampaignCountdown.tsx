"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface CampaignCountdownProps {
  endDateIso: string | null | undefined;
}

interface RemainingTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeRemainingTime(endMs: number): RemainingTime | null {
  const diffMs = endMs - Date.now();
  if (diffMs <= 0) {
    return null;
  }

  const totalSeconds = Math.ceil(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds };
}

function padTwo(value: number): string {
  return String(value).padStart(2, "0");
}

export function CampaignCountdown({ endDateIso }: CampaignCountdownProps) {
  const endMs = Date.parse(endDateIso ?? "");
  return Number.isFinite(endMs) ? <Countdown key={endMs} endMs={endMs} /> : null;
}

function Countdown({ endMs }: { endMs: number }) {
  const [remaining, setRemaining] = useState<RemainingTime | null>(null);

  useEffect(() => {
    let timer: number;
    const tick = () => {
      const next = computeRemainingTime(endMs);
      setRemaining(next);
      if (next) timer = window.setTimeout(tick, 1000);
    };
    timer = window.setTimeout(tick, 0);
    return () => window.clearTimeout(timer);
  }, [endMs]);

  if (!remaining) {
    return null;
  }

  const units = [
    { value: padTwo(remaining.days), label: "Ngày" },
    { value: padTwo(remaining.hours), label: "Giờ" },
    { value: padTwo(remaining.minutes), label: "Phút" },
    { value: padTwo(remaining.seconds), label: "Giây" },
  ];

  return (
    <div
      aria-label="Thời gian còn lại của chiến dịch"
      className="mb-6 flex flex-col gap-2"
    >
      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-200/95">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Kết thúc sau</span>
      </div>

      <div className="inline-flex items-center gap-1.5 sm:gap-2">
        {units.map((unit, idx) => (
          <div key={unit.label} className="inline-flex items-center gap-1.5 sm:gap-2">
            <div className="flex min-w-[52px] flex-col items-center justify-center rounded-[10px] border border-white/25 bg-[#1b0b12]/72 px-2.5 py-2 shadow-[0_6px_18px_rgba(0,0,0,0.28)] backdrop-blur-md sm:min-w-[64px] sm:px-3 sm:py-2.5">
              <span className="font-mono text-lg font-bold leading-none tracking-tight text-white tabular-nums sm:text-[24px]">
                {unit.value}
              </span>
              <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-white/75">
                {unit.label}
              </span>
            </div>
            {idx < units.length - 1 ? (
              <span
                aria-hidden="true"
                className="text-base font-bold text-white/60 sm:text-lg"
              >
                :
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
