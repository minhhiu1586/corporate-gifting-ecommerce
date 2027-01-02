"use client";

import { useEffect, useState } from "react";
import { apiRequest, getFriendlyErrorMessage } from "@/lib/api-client";

export function useResource<T>(path:string) {
  const [version, setVersion] = useState(0);
  const [value,setValue] = useState<{path:string; version:number; data?:T; pages?:number; total?:number; error?:string}>();
  useEffect(() => {
    let current = true;
    apiRequest<T>(path).then(result => {
      const pages = result.meta && "totalPages" in result.meta ? Number(result.meta.totalPages) : undefined;
      if (current) setValue({path,version,data:result.data,pages,total:result.meta && "total" in result.meta ? Number(result.meta.total) : undefined});
    }).catch(error => {
      if (current) setValue({path,version,error:getFriendlyErrorMessage(error)});
    });
    return () => { current = false; };
  }, [path,version]);
  const ready = value?.path === path && value.version === version;
  return {
    data: ready ? value.data : undefined, error: ready ? value.error : undefined,
    total: ready ? value.total : undefined,
    pages: ready ? value.pages : undefined,
    loading: !ready, reload: () => setVersion(n=>n+1)
  };
}
