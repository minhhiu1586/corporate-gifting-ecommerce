"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { identifyBuyer, track } from "@/lib/tracker";

export function Activity({ action, id }: {action: Parameters<typeof track>[0]; id?: number}) {
  const path = usePathname();
  const {isLoading,user} = useAuth();
  const last = useRef("");
  useEffect(() => {
    const key = [path, action, id].join("/");
    if (isLoading || path.startsWith("/admin")) return;
    identifyBuyer(user?.maNguoiDung);
    if (last.current === key) return;
    last.current = key;
    track(action, id);
  }, [action, id, path, isLoading, user]);
  return null;
}

export function PageActivity() {
  const params = useSearchParams();
  return <Activity key={params.toString()} action="page_view"/>;
}
