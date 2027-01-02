import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest } from "@/lib/api-client";
import { useResource } from "@/lib/use-resource";
import { RequestState } from "@/components/store/RequestState";
import { Pager, useSave } from "./Controls";

type AdminUser = {
  maNguoiDung: number;
  email: string;
  hoTen: string;
  soDienThoai: string | null;
  vaiTro: string;
  tenCongTy: string | null;
  maSoThue: string | null;
  trangThai: string;
  ngayTao: string;
};

const ROLE_LABELS: Record<string, string> = {
  KHACH_HANG: "Cá nhân",
  DOANH_NGHIEP: "Doanh nghiệp",
  ADMIN: "Quản trị viên",
};

export function UsersAdmin() {
  const { user: currentUser } = useAuth();
  const state = useResource<AdminUser[]>("/admin/users");
  const { busy, notice, save } = useSave();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const allUsers = state.data ?? [];
  const filtered = allUsers.filter((u) => {
    if (roleFilter !== "ALL" && u.vaiTro !== roleFilter) return false;
    if (statusFilter !== "ALL" && u.trangThai.toUpperCase() !== statusFilter) {
      return false;
    }
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      return (
        u.hoTen.toLowerCase().includes(needle) ||
        u.email.toLowerCase().includes(needle) ||
        (u.soDienThoai ?? "").toLowerCase().includes(needle) ||
        (u.tenCongTy ?? "").toLowerCase().includes(needle) ||
        (u.maSoThue ?? "").toLowerCase().includes(needle)
      );
    }
    return true;
  });

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Tìm tên, email, SĐT, công ty hoặc MST..."
          className="h-9 min-w-[240px] flex-1 rounded-lg border border-border bg-white px-3 text-sm"
        />
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-white px-3 text-sm"
        >
          <option value="ALL">Tất cả vai trò ({allUsers.length})</option>
          <option value="KHACH_HANG">Cá nhân</option>
          <option value="DOANH_NGHIEP">Doanh nghiệp</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-white px-3 text-sm"
        >
          <option value="ALL">Mọi trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đã khóa</option>
        </select>
      </div>

      <p role="status">{notice}</p>
      <RequestState {...state} />

      {!state.loading && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Không tìm thấy tài khoản phù hợp.
        </p>
      ) : null}

      {rows.length > 0 ? (
        <section className="order-list" aria-label="Danh sách tài khoản">
          <div className="order-caption">{filtered.length} tài khoản</div>
          <div className="order-line order-heading" aria-hidden="true">
            <span>Tài khoản</span>
            <span>Liên hệ & Doanh nghiệp</span>
            <span>Vai trò</span>
            <span>Trạng thái</span>
            <span>Thao tác</span>
          </div>
          {rows.map((u) => {
            const active = u.trangThai.toUpperCase() === "ACTIVE";
            const isSelf = currentUser?.maNguoiDung === u.maNguoiDung;
            return (
              <article key={u.maNguoiDung} className="order-line">
                <div>
                  <h3>{u.hoTen}</h3>
                  <small>{u.email}</small>
                </div>
                <div>
                  <span>{u.soDienThoai || "Chưa có SĐT"}</span>
                  <small>
                    {u.tenCongTy
                      ? `${u.tenCongTy}${u.maSoThue ? ` · MST ${u.maSoThue}` : ""}`
                      : `Tạo ${new Date(u.ngayTao).toLocaleDateString("vi-VN")}`}
                  </small>
                </div>
                <b>{ROLE_LABELS[u.vaiTro] ?? u.vaiTro}</b>
                <div>
                  <span
                    className={
                      "order-status " + (active ? "delivered" : "cancelled")
                    }
                  >
                    {active ? "Hoạt động" : "Đã khóa"}
                  </span>
                </div>
                <div>
                  {isSelf ? (
                    <small className="no-action">Đang đăng nhập</small>
                  ) : (
                    <button
                      type="button"
                      className={active ? "minor" : ""}
                      disabled={busy}
                      onClick={() => {
                        const nextStatus = active ? "LOCKED" : "ACTIVE";
                        const msg = active
                          ? `Khóa tài khoản ${u.email}? Tài khoản này sẽ không thể đăng nhập hoặc đặt hàng.`
                          : `Mở khóa tài khoản ${u.email}?`;
                        if (confirm(msg)) {
                          void save(async () => {
                            await apiRequest(
                              `/admin/users/${u.maNguoiDung}/status`,
                              {
                                method: "PATCH",
                                body: { trangThai: nextStatus },
                              }
                            );
                            state.reload();
                            return active
                              ? `Đã khóa tài khoản ${u.email}.`
                              : `Đã mở khóa tài khoản ${u.email}.`;
                          });
                        }
                      }}
                    >
                      {active ? "Khóa" : "Mở khóa"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ) : null}

      <Pager page={safePage} pages={totalPages} setPage={setPage} />
    </div>
  );
}
