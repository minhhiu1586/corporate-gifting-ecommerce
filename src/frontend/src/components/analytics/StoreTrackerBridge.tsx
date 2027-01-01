"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { syncTrackingUser, trackPageView } from "@/lib/tracker";

function isExcludedTrackingPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/greeting" ||
    pathname.startsWith("/greeting/")
  );
}

export function StoreTrackerBridge(): null {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const userId = user ? user.maNguoiDung : null;

  useEffect(() => {
    if (isLoading) {
      return;
    }

    syncTrackingUser(userId);
  }, [isLoading, userId]);

  useEffect(() => {
    if (isLoading || !pathname || isExcludedTrackingPath(pathname)) {
      return;
    }

    void trackPageView(pathname);
  }, [isLoading, pathname]);

  return null;
}