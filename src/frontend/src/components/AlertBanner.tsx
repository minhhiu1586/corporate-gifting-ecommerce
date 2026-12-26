"use client";

import { AlertCircle, CheckCircle2, Info, ShieldAlert } from "lucide-react";

type AlertVariant = "success" | "error" | "warning" | "info";

interface AlertBannerProps {
  variant: AlertVariant;
  title?: string;
  message: string;
}

const VARIANT_STYLES: Record<AlertVariant, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  error: "border-red-200 bg-red-50 text-red-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  info: "border-slate-200 bg-slate-100 text-slate-900",
};

export function AlertBanner({ variant, title, message }: AlertBannerProps) {
  const renderIcon = () => {
    if (variant === "success") {
      return <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />;
    }
    if (variant === "warning") {
      return <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />;
    }
    if (variant === "info") {
      return <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />;
    }
    return <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />;
  };

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${VARIANT_STYLES[variant]}`}
    >
      {renderIcon()}
      <div className="space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <p className="leading-relaxed">{message}</p>
      </div>
    </div>
  );
}