"use client";

import { useEffect, useState } from "react";
import { BookUser, Loader2, LogIn, MapPin, Plus, Star } from "lucide-react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import { AddressBookModal } from "@/components/checkout/AddressBookModal";
import { useAuth } from "@/contexts/AuthContext";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { getAddresses, getProvinces } from "@/services/address-service";
import type { AddressResponse, ProvinceResponse } from "@/types/address";

export default function AccountAddressesPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [provinces, setProvinces] = useState<ProvinceResponse[]>([]);
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated) {
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    setError(null);
    Promise.all([getProvinces(), getAddresses()])
      .then(([provinceList, addressList]) => {
        if (!active) return;
        setProvinces(provinceList);
        setAddresses(addressList);
      })
      .catch((err: unknown) => {
        if (active) setError(getFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, isAuthLoading]);

  if (isAuthLoading || isLoading) {
    return (
      <section className="mx-auto flex max-w-4xl items-center justify-center px-4 py-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
        Đang tải sổ địa chỉ...
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-14 text-center">
        <BookUser className="mx-auto h-10 w-10 text-primary" />
        <h1 className="mt-3 text-2xl font-bold text-ink">Sổ địa chỉ giao hàng</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Đăng nhập để lưu và quản lý các địa chỉ nhận quà thường dùng.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          <LogIn className="h-4 w-4" />
          <span>Đăng nhập</span>
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="shop-heading">Sổ địa chỉ giao hàng</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Lưu sẵn địa chỉ nhận quà để chọn nhanh khi đặt hàng.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-95"
        >
          <Plus className="h-4 w-4" />
          <span>Quản lý & thêm địa chỉ</span>
        </button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
          <MapPin className="mx-auto h-9 w-9 text-primary/70" />
          <p className="mt-3 text-sm font-semibold text-ink">Bạn chưa lưu địa chỉ nào</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Thêm địa chỉ công ty hoặc người nhận quen thuộc để không phải nhập lại mỗi lần đặt quà.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {addresses.map((item) => (
            <article
              key={item.maDiaChi}
              className="rounded-xl border border-border bg-white p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {item.tenDiaChi || item.tenNguoiNhan}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.tenNguoiNhan} · {item.sdtNguoiNhan}
                  </p>
                </div>
                {item.macDinh ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    Mặc định
                  </span>
                ) : null}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink">
                {[item.diaChiChiTiet, item.tenPhuongXa, item.tenTinh].filter(Boolean).join(", ")}
              </p>
            </article>
          ))}
        </div>
      )}

      <AddressBookModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        provinces={provinces}
        addresses={addresses}
        onAddressesChange={setAddresses}
      />
    </section>
  );
}
