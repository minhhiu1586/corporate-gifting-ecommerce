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

  return (
    <div
      aria-label="Thời gian còn lại của chiến dịch"
      className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-white/25 bg-black/25 px-4 py-2.5 text-white backdrop-blur-xs"
    >
      <Clock className="h-4 w-4 text-amber-200" aria-hidden="true" />
      <span className="text-xs font-medium text-white/90">Kết thúc sau:</span>
      <div className="flex items-center gap-1.5 font-mono text-sm font-bold">
        <span className="rounded-md bg-white/15 px-2 py-0.5">
          {padTwo(remaining.days)}d
        </span>
        <span>:</span>
        <span className="rounded-md bg-white/15 px-2 py-0.5">
          {padTwo(remaining.hours)}h
        </span>
        <span>:</span>
        <span className="rounded-md bg-white/15 px-2 py-0.5">
          {padTwo(remaining.minutes)}m
        </span>
        <span>:</span>
        <span className="rounded-md bg-white/15 px-2 py-0.5">
          {padTwo(remaining.seconds)}s
        </span>
      </div>
    </div>
  );
}