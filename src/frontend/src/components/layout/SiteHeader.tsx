"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  Gift,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  UserPlus,
  X,
} from "lucide-react";
import { SeasonalEffectToggle } from "@/components/seasonal/SeasonalEffectToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import {
  CART_UPDATED_EVENT,
  type CartUpdatedEventDetail,
} from "@/lib/cart-events";
import { getCart } from "@/services/cart-service";
import { VAI_TRO } from "@/types/auth";

interface NavItem {
  label: string;
  href: string;
}

function isCartUpdatedDetail(
  value: unknown
): value is CartUpdatedEventDetail {
  return typeof value === "object" && value !== null;
}

export function SiteHeader() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const { campaign } = useTheme();

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [cartCount, setCartCount] = useState<number>(0);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const navItems = useMemo<ReadonlyArray<NavItem>>(() => {
    const campaignSlug = campaign?.duongDanSlug?.trim();
    const campaignHref = campaignSlug
      ? `/campaigns/${encodeURIComponent(campaignSlug)}`
      : "/products";

    return [
      { label: "Sản phẩm", href: "/products" },
      { label: "Chiến dịch", href: campaignHref },
      { label: "Canvas Studio", href: "/studio" },
      { label: "Đặt quà B2B", href: "/#b2b-process" },
    ];
  }, [campaign?.duongDanSlug]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated || !user) {
      setCartCount(0);
      return;
    }

    let isActive = true;
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;

    const fetchCartCount = async () => {
      try {
        const cart = await getCart();
        if (isActive) {
          setCartCount(Math.max(0, Math.floor(cart.tongSoLuong)));
        }
      } catch {
        // Không làm gián đoạn header nếu không tải được số lượng giỏ hàng
      }
    };

    void fetchCartCount();

    const handleCartUpdated = (event: Event) => {
      if (refetchTimer !== null) {
        clearTimeout(refetchTimer);
        refetchTimer = null;
      }

      if (event instanceof CustomEvent && isCartUpdatedDetail(event.detail)) {
        const nextCount = event.detail.count;
        if (typeof nextCount === "number" && Number.isFinite(nextCount)) {
          setCartCount(Math.max(0, Math.floor(nextCount)));
          return;
        }
      }

      refetchTimer = setTimeout(() => {
        refetchTimer = null;
        void fetchCartCount();
      }, 150);
    };

    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    return () => {
      isActive = false;
      if (refetchTimer !== null) {
        clearTimeout(refetchTimer);
      }
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    };
  }, [isAuthenticated, isLoading, user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        event.target instanceof Node &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAccountMenuOpen(false);
        setIsMobileDrawerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    const targetUrl = trimmed
      ? `/products?q=${encodeURIComponent(trimmed)}`
      : "/products";
    setIsMobileDrawerOpen(false);
    router.push(targetUrl);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setCartCount(0);
      setIsAccountMenuOpen(false);
      setIsMobileDrawerOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isBusinessAccount = user?.vaiTro === VAI_TRO.DOANH_NGHIEP;
  const isAdminAccount = user?.vaiTro === VAI_TRO.ADMIN;
  const cartBadgeText = cartCount > 99 ? "99+" : String(cartCount);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-ink">
              Quà Tặng Việt
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
              Quà Doanh Nghiệp &amp; Thiệp QR
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink transition hover:bg-page hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Search + Actions */}
        <div className="hidden flex-1 items-center justify-end gap-2.5 md:flex">
          <form
            onSubmit={handleSearchSubmit}
            className="relative w-full max-w-xs"
            role="search"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm combo quà tặng..."
              aria-label="Tìm kiếm hộp quà"
              className="w-full rounded-xl border border-border bg-page py-2 pr-9 pl-3.5 text-sm text-ink placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Tìm kiếm"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition hover:text-primary"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <SeasonalEffectToggle />

          <Link
            href="/cart"
            aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
            className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink transition hover:border-primary hover:bg-page"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">
              {cartBadgeText}
            </span>
          </Link>

          {/* Khu Tài khoản nối thật useAuth() */}
          {isLoading ? (
            <div
              aria-hidden="true"
              className="h-10 w-28 animate-pulse rounded-xl bg-page"
            />
          ) : !isAuthenticated || !user ? (
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-page"
              >
                <LogIn className="h-4 w-4" />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white transition hover:opacity-95"
              >
                <UserPlus className="h-4 w-4" />
                <span>Đăng ký</span>
              </Link>
            </div>
          ) : (
            <div ref={dropdownRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                aria-expanded={isAccountMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink transition hover:border-primary hover:bg-page"
              >
                <span className="max-w-32 truncate">{user.hoTen}</span>
                {isBusinessAccount ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-page px-2 py-0.5 text-[11px] font-semibold text-ink">
                    <Building2 className="h-3 w-3" aria-hidden="true" />
                    Doanh nghiệp
                  </span>
                ) : null}
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>

              {isAccountMenuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl border border-border bg-surface p-2 shadow-lg"
                >
                  <div className="mb-1.5 border-b border-border px-3 py-2">
                    <p className="truncate text-sm font-bold text-ink">
                      {user.hoTen}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    href="/account/events"
                    role="menuitem"
                    onClick={() => setIsAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                  >
                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    <span>Lịch sự kiện</span>
                  </Link>

                  {isAdminAccount ? (
                    <Link
                      href="/admin/dashboard"
                      role="menuitem"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                    >
                      <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                      <span>Admin Dashboard</span>
                    </Link>
                  ) : null}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>
                      {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Mobile Actions (< 768px): Giỏ hàng + Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/cart"
            aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-ink"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">
              {cartBadgeText}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            aria-label="Mở menu điều hướng"
            aria-expanded={isMobileDrawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-ink"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <span className="text-base font-bold text-ink">
                Quà Tặng Việt
              </span>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label="Đóng menu"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-page hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-4">
              {/* Mobile Search */}
              <form
                onSubmit={handleSearchSubmit}
                className="relative"
                role="search"
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Tìm combo quà tặng..."
                  aria-label="Tìm kiếm hộp quà"
                  className="w-full rounded-xl border border-border bg-page py-2.5 pr-10 pl-3.5 text-sm text-ink placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                >
                  <Search className="h-4 w-4" />
                </button>
              </form>

              {/* Mobile Nav Links */}
              <nav aria-label="Menu di động" className="space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsMobileDrawerOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink transition hover:bg-page"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              {/* Seasonal Effect Toggle */}
              <div className="border-t border-border pt-4">
                <SeasonalEffectToggle
                  showDefaultNote
                  className="w-full justify-center"
                />
              </div>

              {/* Mobile Auth Area */}
              <div className="border-t border-border pt-4">
                {isLoading ? (
                  <div className="h-10 animate-pulse rounded-xl bg-page" />
                ) : !isAuthenticated || !user ? (
                  <div className="grid grid-cols-1 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Đăng nhập</span>
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Đăng ký</span>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-border bg-page p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-ink">
                          {user.hoTen}
                        </p>
                        {isBusinessAccount ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink">
                            <Building2 className="h-3 w-3" />
                            Doanh nghiệp
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>

                    <Link
                      href="/account/events"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-page"
                    >
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      <span>Lịch sự kiện</span>
                    </Link>

                    {isAdminAccount ? (
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setIsMobileDrawerOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-page"
                      >
                        <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                        <span>Admin Dashboard</span>
                      </Link>
                    ) : null}

                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>
                        {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}