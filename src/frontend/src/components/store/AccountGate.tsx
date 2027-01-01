"use client";

import { useAuth } from "@/contexts/AuthContext";
import { usePathname } from "next/navigation";
import Link from "next/link";

export function AccountGate({admin = false, children}: {admin?:boolean; children:React.ReactNode}) {
  const path = usePathname();
  const {user,isLoading} = useAuth();
  return <div className="workspace">
    {isLoading ? <p>Đang kiểm tra tài khoản…</p> : !user ?
      <Link href={"/login?next="+encodeURIComponent(path)}>Đăng nhập để tiếp tục</Link> :
      admin && user.vaiTro !== "ADMIN" ? <p>Bạn không có quyền quản trị.</p> :
      <div key={user.maNguoiDung}>{children}</div>}
  </div>;
}
