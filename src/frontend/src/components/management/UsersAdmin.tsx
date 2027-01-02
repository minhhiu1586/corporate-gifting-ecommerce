import { useState } from "react";
import { Building2, Lock, UserCheck, Users } from "lucide-react";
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

function roleBadgeClass(role: string): string {
  if (role === "DOANH_NGHIEP") return "admin-role-badge role-enterprise";
  if (role === "ADMIN") return "admin-role-badge role-admin";
  return "admin-role-badge";
}

export function UsersAdmin() {
  const { user: currentUser } = useAuth();
  const state = useResource<AdminUser[]>("/admin/users");
  const { busy, notice, save } = useSave();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const allUsers = state.data ?? [];
  const personalCount = allUsers.filter((u) => u.vaiTro === "KHACH_HANG").length;
  const businessCount = allUsers.filter((u) => u.vaiTro === "DOANH_NGHIEP").length;
  const lockedCount = allUsers.filter(
    (u) => u.trangThai.toUpperCase() !== "ACTIVE"
  ).length;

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
      <div className="admin-mini-stats">
        <div className="admin-mini-stat tone-rose">
          <div>
            <span>Tổng tài khoản</span>
            <strong>{allUsers.length}</strong>
          </div>
          <i aria-hidden="true">
            <Users size={18} />
          </i>
        </div>
        <div className="admin-mini-stat tone-green">
          <div>
            <span>Khách cá nhân</span>
            <strong>{personalCount}</strong>
          </div>
          <i aria-hidden="true">
            <UserCheck size={18} />
          </i>
        </div>
        <div className="admin-mini-stat tone-blue">
          <div>
            <span>Doanh nghiệp</span>
            <strong>{businessCount}</strong>
          </div>
          <i aria-hidden="true">
            <Building2 size={18} />
          </i>
        </div>
        <div className="admin-mini-stat tone-slate">
          <div>
            <span>Đang bị khóa</span>
            <strong>{lockedCount}</strong>
          </div>
          <i aria-hidden="true">
            <Lock size={18} />
          </i>
        </div>
      </div>

      <div className="admin-toolbar-card">
        <div className="admin-filter-row users-grid">
          <label>
            Tìm kiếm
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tên, email, SĐT, công ty hoặc MST..."
            />
          </label>
          <label>
            Vai trò
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Tất cả ({allUsers.length})</option>
              <option value="KHACH_HANG">Cá nhân ({personalCount})</option>
              <option value="DOANH_NGHIEP">Doanh nghiệp ({businessCount})</option>
              <option value="ADMIN">Quản trị viên</option>
            </select>
          </label>
          <label>
            Trạng thái
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="LOCKED">Đã khóa</option>
            </select>
          </label>
        </div>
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
          <div className="order-caption">
            <span>{filtered.length} tài khoản</span>
            <small>
              Trang {safePage} / {totalPages}
            </small>
          </div>
          <div className="order-line user-row order-heading" aria-hidden="true">
            <span>Tài khoản</span>
            <span>Liên hệ & Doanh nghiệp</span>
            <span>Vai trò</span>
            <span>Trạng thái</span>
            <span>Thao tác</span>
          </div>
          {rows.map((u) => {
            const active = u.trangThai.toUpperCase() === "ACTIVE";
            const isSelf = currentUser?.maNguoiDung === u.maNguoiDung;
            const initial = (u.hoTen.trim()?.[0] ?? "U").toUpperCase();
            return (
              <article key={u.maNguoiDung} className="order-line user-row">
                <div className="admin-user-cell">
                  <span className="admin-avatar-dot" aria-hidden="true">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <strong className="block truncate font-semibold text-ink">
                      {u.hoTen}
                    </strong>
                    <small className="truncate">{u.email}</small>
                  </div>
                </div>
                <div>
                  <span>{u.soDienThoai || "Chưa có SĐT"}</span>
                  <small>
                    {u.tenCongTy
                      ? `${u.tenCongTy}${u.maSoThue ? ` · MST ${u.maSoThue}` : ""}`
                      : `Tạo ${new Date(u.ngayTao).toLocaleDateString("vi-VN")}`}
                  </small>
                </div>
                <div>
                  <span className={roleBadgeClass(u.vaiTro)}>
                    {ROLE_LABELS[u.vaiTro] ?? u.vaiTro}
                  </span>
                </div>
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
                      className={active ? "" : "btn-primary-sm"}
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
