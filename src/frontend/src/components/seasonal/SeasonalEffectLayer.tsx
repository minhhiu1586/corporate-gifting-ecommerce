"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import type { EffectType, ThemeKey } from "@/types/campaign";

interface ParticleSpec {
  id: number;
  leftPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  variant: 0 | 1;
}

interface IdleCallbackWindow extends Window {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number }
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
}

// 18 phần tử định sẵn cố định (không dùng Math.random khi render để tối ưu hiệu năng)
const PARTICLES: ReadonlyArray<ParticleSpec> = [
  { id: 1, leftPercent: 4, sizePx: 14, durationSec: 11, delaySec: -1.2, driftPx: 26, variant: 0 },
  { id: 2, leftPercent: 10, sizePx: 18, durationSec: 14, delaySec: -5.4, driftPx: -22, variant: 1 },
  { id: 3, leftPercent: 16, sizePx: 12, durationSec: 10, delaySec: -2.8, driftPx: 20, variant: 0 },
  { id: 4, leftPercent: 22, sizePx: 16, durationSec: 13, delaySec: -7.1, driftPx: -28, variant: 1 },
  { id: 5, leftPercent: 28, sizePx: 15, durationSec: 12, delaySec: -3.5, driftPx: 24, variant: 0 },
  { id: 6, leftPercent: 34, sizePx: 19, durationSec: 15, delaySec: -8.9, driftPx: -18, variant: 1 },
  { id: 7, leftPercent: 40, sizePx: 13, durationSec: 11.5, delaySec: -4.2, driftPx: 22, variant: 0 },
  { id: 8, leftPercent: 46, sizePx: 17, durationSec: 13.5, delaySec: -9.5, driftPx: -24, variant: 1 },
  { id: 9, leftPercent: 52, sizePx: 14, durationSec: 10.8, delaySec: -1.9, driftPx: 28, variant: 0 },
  { id: 10, leftPercent: 58, sizePx: 18, durationSec: 14.5, delaySec: -6.3, driftPx: -20, variant: 1 },
  { id: 11, leftPercent: 64, sizePx: 13, durationSec: 11.2, delaySec: -3.1, driftPx: 18, variant: 0 },
  { id: 12, leftPercent: 70, sizePx: 16, durationSec: 13.2, delaySec: -8.0, driftPx: -26, variant: 1 },
  { id: 13, leftPercent: 76, sizePx: 15, durationSec: 12.4, delaySec: -4.8, driftPx: 22, variant: 0 },
  { id: 14, leftPercent: 82, sizePx: 19, durationSec: 15.2, delaySec: -10.1, driftPx: -18, variant: 1 },
  { id: 15, leftPercent: 87, sizePx: 13, durationSec: 10.6, delaySec: -2.4, driftPx: 24, variant: 0 },
  { id: 16, leftPercent: 92, sizePx: 17, durationSec: 13.8, delaySec: -6.7, driftPx: -22, variant: 1 },
  { id: 17, leftPercent: 48, sizePx: 15, durationSec: 12.8, delaySec: -11.0, driftPx: 16, variant: 0 },
  { id: 18, leftPercent: 74, sizePx: 14, durationSec: 11.8, delaySec: -5.9, driftPx: -16, variant: 1 },
];

type ParticleStyle = CSSProperties & {
  "--qtv-drift": string;
};

function renderParticleGraphic(
  effectType: EffectType,
  themeKey: ThemeKey,
  variant: 0 | 1,
  sizePx: number
) {
  if (effectType === "blossom") {
    const isTet = themeKey === "tet";
    const fillColor = isTet
      ? variant === 0
        ? "#F59E0B"
        : "#FB7185"
      : variant === 0
        ? "#F472B6"
        : "#BE185D";

    return (
      <svg
        width={sizePx}
        height={sizePx}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 2C14.8 4.4 16.5 7.9 15.6 12C14.7 16.1 12 20.5 12 22C12 20.5 9.3 16.1 8.4 12C7.5 7.9 9.2 4.4 12 2Z"
          fill={fillColor}
          fillOpacity="0.82"
        />
      </svg>
    );
  }

  if (effectType === "snow") {
    const strokeColor = variant === 0 ? "#94A3B8" : "#14532D";
    return (
      <svg
        width={sizePx}
        height={sizePx}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <g
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.55"
        >
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
          <line x1="18.4" y1="5.6" x2="5.6" y2="18.4" />
        </g>
        <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" fillOpacity="0.9" />
      </svg>
    );
  }

  if (effectType === "lantern") {
    const bodyFill = variant === 0 ? "#F59E0B" : "#EA580C";
    return (
      <svg
        width={Math.round(sizePx * 1.25)}
        height={Math.round(sizePx * 1.5)}
        viewBox="0 0 28 34"
        fill="none"
        aria-hidden="true"
      >
        <rect x="10" y="2" width="8" height="3" rx="1" fill="#7C2D12" />
        <ellipse
          cx="14"
          cy="15"
          rx="9"
          ry="11"
          fill={bodyFill}
          fillOpacity="0.72"
        />
        <ellipse
          cx="14"
          cy="15"
          rx="4.2"
          ry="10.5"
          stroke="#FEF3C7"
          strokeWidth="1.1"
          strokeOpacity="0.8"
        />
        <rect x="10.5" y="25" width="7" height="2.5" rx="1" fill="#7C2D12" />
        <line
          x1="14"
          y1="27.5"
          x2="14"
          y2="33"
          stroke="#D97706"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // confetti (teachers_day — hạt sáng nhẹ)
  const sparkleFill = variant === 0 ? "#D97706" : "#3B82F6";
  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"
        fill={sparkleFill}
        fillOpacity="0.72"
      />
    </svg>
  );
}

function getAnimationClass(effectType: EffectType): string {
  if (effectType === "lantern") {
    return "qtv-particle-lantern";
  }
  if (effectType === "confetti") {
    return "qtv-particle-confetti";
  }
  return "qtv-particle-fall";
}

export function SeasonalEffectLayer() {
  const { themeKey, effectType, effectEnabled, prefersReducedMotion } =
    useTheme();
  const [isReadyAfterIdle, setIsReadyAfterIdle] = useState<boolean>(false);

  // Trì hoãn render hiệu ứng đến khi trình duyệt rảnh để không ảnh hưởng LCP
  useEffect(() => {
    const idleWin = window as IdleCallbackWindow;
    if (typeof idleWin.requestIdleCallback === "function") {
      const idleId = idleWin.requestIdleCallback(
        () => {
          setIsReadyAfterIdle(true);
        },
        { timeout: 600 }
      );
      return () => {
        idleWin.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(() => {
      setIsReadyAfterIdle(true);
    }, 300);
    return () => {
      window.clearTimeout(timerId);
    };
  }, []);

  if (
    !isReadyAfterIdle ||
    prefersReducedMotion ||
    !effectEnabled ||
    effectType === "none"
  ) {
    return null;
  }

  const animationClass = getAnimationClass(effectType);

  return (
    <div
      aria-hidden="true"
      className="seasonal-effect-layer pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {PARTICLES.map((particle) => {
        const style: ParticleStyle = {
          left: `${particle.leftPercent}%`,
          top: effectType === "lantern" ? undefined : "-24px",
          bottom: effectType === "lantern" ? "-32px" : undefined,
          animationDuration: `${particle.durationSec}s`,
          animationDelay: `${particle.delaySec}s`,
          "--qtv-drift": `${particle.driftPx}px`,
        };

        return (
          <span
            key={particle.id}
            style={style}
            className={`absolute block ${animationClass}`}
          >
            {renderParticleGraphic(
              effectType,
              themeKey,
              particle.variant,
              particle.sizePx
            )}
          </span>
        );
      })}
    </div>
  );
}