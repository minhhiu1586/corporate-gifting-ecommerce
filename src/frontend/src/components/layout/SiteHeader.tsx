"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import { usePathname, useRouter } from "next/navigation";
import {
  BookUser,
  CalendarDays,
  ChevronDown,
  Crown,
  Gift,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Package,
  Palette,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { SeasonalEffectToggle } from "@/components/seasonal/SeasonalEffectToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import {
  CART_UPDATED_EVENT,
  type CartUpdatedEventDetail,
} from "@/lib/cart-events";
import { formatVnd } from "@/lib/catalog-utils";
import { catalogService } from "@/services/catalog-service";
import { getCart } from "@/services/cart-service";
import type { CategoryResponse, ProductSummaryResponse } from "@/types/catalog";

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
  const pathname = usePathname();
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const { campaign } = useTheme();

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [quickCategories, setQuickCategories] = useState<CategoryResponse[]>([]);
  const [suggestions, setSuggestions] = useState<ProductSummaryResponse[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [activeHash, setActiveHash] = useState<string>("");
  const [cartCount, setCartCount] = useState<number>(0);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLFormElement | null>(null);

  const navItems: ReadonlyArray<NavItem> = (() => {
    const campaignSlug = campaign?.duongDanSlug?.trim();
    const campaignHref = campaignSlug
      ? `/campaigns/${encodeURIComponent(campaignSlug)}`
      : "/products";

    return [
      { label: "Tất cả hộp quà", href: "/products" },
      ...(campaign.maChienDich ? [{label:"Bộ sưu tập", href:campaignHref}] : []),
      { label: "Chọn theo người nhận", href: "/#chon-qua" },
      { label: "Thiết kế thiệp", href: "/studio" },
      { label: "Hướng dẫn", href: "/#huong-dan" },

    ];
  })();

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated || !user) {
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
    if (!isSearchOpen || quickCategories.length > 0) {
      return;
    }
    let active = true;
    catalogService
      .getCategories()
      .then((list) => {
        if (active) {
          setQuickCategories(list.slice(0, 6));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isSearchOpen, quickCategories.length]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!isSearchOpen || trimmed.length === 0) {
      const reset = window.setTimeout(() => {
        setSuggestions([]);
        setIsSearching(false);
      }, 0);
      return () => window.clearTimeout(reset);
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const result = await catalogService.getProducts({
          q: trimmed,
          page: 1,
          limit: 5,
        });
        if (active) {
          setSuggestions(result.items);
        }
      } catch {
        if (active) {
          setSuggestions([]);
        }
      } finally {
        if (active) {
          setIsSearching(false);
        }
      }
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, isSearchOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        event.target instanceof Node &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsAccountMenuOpen(false);
      }
      if (
        searchRef.current &&
        event.target instanceof Node &&
        !searchRef.current.contains(event.target)
      ) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAccountMenuOpen(false);
        setIsMobileDrawerOpen(false);
        setIsSearchOpen(false);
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
    setIsSearchOpen(false);
    router.push(targetUrl);
  };

  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash || "");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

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

  const isAdmin = user?.vaiTro === "QUAN_TRI_VIEN" || user?.vaiTro === "ADMIN";
  const roleLabel = isAdmin
    ? "Quản trị viên"
    : user?.vaiTro === "DOANH_NGHIEP"
      ? "Doanh nghiệp"
      : "Khách hàng";
  const userInitial = (user?.hoTen?.trim()?.[0] ?? "U").toUpperCase();
  const cartBadgeText = !isAuthenticated ? "0" : cartCount > 99 ? "99+" : String(cartCount);

  return (
    <header className="shop-header sticky top-0 z-30 border-b border-border bg-surface">
      <div className="relative z-20 mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 focus:outline-none"
        >
          <span className="shop-mark">
            <Gift size={27} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight text-primary sm:text-xl">
              Quà Tặng Việt
            </span>

          </div>
        </Link>

        {/* Desktop Search + Actions */}
        <div className="hidden min-w-0 flex-1 items-center justify-end gap-5 md:flex">
          <form
            ref={searchRef}
            onSubmit={handleSearchSubmit}
            className="shop-search relative mx-auto w-full max-w-xl"
            role="search"
          >
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setIsSearchOpen(true);
              }}
              placeholder="Tìm hộp quà, trà, bánh..."
              aria-label="Tìm kiếm hộp quà"
              className="w-full rounded-xl border border-border bg-page py-2 pr-9 pl-3.5 text-sm text-ink placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Tìm kiếm"
              className="absolute top-[3px] right-[3px] flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white transition hover:opacity-90"
            >
              <Search className="h-4 w-4" />
            </button>

            {isSearchOpen && (
              <div className="absolute top-[calc(100%+8px)] right-0 left-0 z-50 overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
                {searchQuery.trim().length === 0 ? (
                  <div className="p-4">
                    <p className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      Danh mục hộp quà
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickCategories.length > 0 ? (
                        quickCategories.map((cat) => (
                          <Link
                            key={cat.maDanhMuc}
                            href={`/products?category=${encodeURIComponent(cat.duongDanSlug)}`}
                            onClick={() => setIsSearchOpen(false)}
                            className="rounded-lg border border-border bg-page px-3 py-1.5 text-xs font-medium text-ink transition hover:border-primary hover:text-primary"
                          >
                            {cat.tenDanhMuc}
                          </Link>
                        ))
                      ) : (
                        <Link
                          href="/products"
                          onClick={() => setIsSearchOpen(false)}
                          className="rounded-lg border border-border bg-page px-3 py-1.5 text-xs font-medium text-ink transition hover:border-primary hover:text-primary"
                        >
                          Xem tất cả hộp quà
                        </Link>
                      )}
                    </div>
                  </div>
                ) : isSearching ? (
                  <div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                    <span>Đang tìm hộp quà...</span>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="flex items-center justify-between gap-3 px-4 py-4 text-sm">
                    <span className="text-muted-foreground">
                      Không tìm thấy hộp quà cho &ldquo;{searchQuery.trim()}&rdquo;.
                    </span>
                    <Link
                      href="/products"
                      onClick={() => setIsSearchOpen(false)}
                      className="shrink-0 font-semibold text-primary hover:underline"
                    >
                      Xem tất cả
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {suggestions.map((item) => (
                      <Link
                        key={item.maHopQua}
                        href={`/products/${encodeURIComponent(item.duongDanSlug)}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-page"
                      >
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg">
                          <ProductImage
                            productId={item.maHopQua}
                            src={item.anhDaiDienUrl}
                            alt={item.tenHopQua}
                            sizes="56px"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {item.tenHopQua}
                          </p>
                          <p className="text-xs font-bold text-primary">
                            {formatVnd(item.giaCoBan)}
                          </p>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const q = searchQuery.trim();
                        setIsSearchOpen(false);
                        router.push(`/products?q=${encodeURIComponent(q)}`);
                      }}
                      className="block w-full bg-page/70 px-4 py-2.5 text-center text-xs font-semibold text-primary transition hover:bg-page"
                    >
                      Xem tất cả kết quả cho &ldquo;{searchQuery.trim()}&rdquo;
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>

          <SeasonalEffectToggle />

          <Link
            href="/cart"
            aria-label={`Giỏ hàng (${isAuthenticated ? cartCount : 0} sản phẩm)`}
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
            <div ref={dropdownRef} className="relative z-30 shrink-0">
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                aria-expanded={isAccountMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface py-1.5 pr-3 pl-2 text-sm font-semibold text-ink transition hover:border-primary hover:bg-page"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                  {userInitial}
                </span>
                <span className="max-w-[200px] truncate">{user.hoTen}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>

              {isAccountMenuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-border bg-white p-2 shadow-xl"
                >
                  <div className="mb-1.5 flex items-center gap-2.5 border-b border-border px-3 py-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
                      {userInitial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {user.hoTen}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                      <span className="mt-1 inline-block rounded bg-page px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                        {roleLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    {isAdmin ? (
                      <>
                        <Link
                          role="menuitem"
                          href="/admin/dashboard"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl bg-primary/8 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/15"
                        >
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          <span>Quản trị cửa hàng</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          role="menuitem"
                          href="/account/profile"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                        >
                          <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Hồ sơ tài khoản</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href="/orders"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                        >
                          <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Đơn hàng của tôi</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href="/account/addresses"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                        >
                          <BookUser className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Sổ địa chỉ</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href="/account/events"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                        >
                          <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Lịch tặng quà</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href="/account/premium"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-page"
                        >
                          <Crown className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>Gói Premium</span>
                        </Link>
                      </>
                    )}
                  </div>

                  <div className="mt-1.5 border-t border-border pt-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isLoggingOut}
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>
                        {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Mobile Actions (< 768px): Giỏ hàng + Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/cart"
            aria-label={`Giỏ hàng (${isAuthenticated ? cartCount : 0} sản phẩm)`}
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

      <nav aria-label="Danh mục cửa hàng" className="shop-nav mx-auto hidden max-w-7xl items-center px-6 md:flex lg:px-8">
        {navItems.map((item) => {
          const hashPart = item.href.includes("#")
            ? "#" + item.href.split("#")[1]
            : null;
          const isCurrent = hashPart
            ? pathname === "/" && activeHash === hashPart
            : item.href === "/products"
              ? pathname.startsWith("/products")
              : item.href.startsWith("/campaigns/")
                ? pathname.startsWith("/campaigns")
                : item.href.startsWith("/")
                  ? pathname === item.href ||
                    pathname.startsWith(item.href + "/")
                  : false;
          return (
            <Link
              href={item.href}
              key={item.href}
              onClick={() => setActiveHash(hashPart ?? "")}
              aria-current={isCurrent ? "page" : undefined}
              className={isCurrent ? "nav-active" : undefined}
            >
              {item.href === "/products" && <Menu size={18} />}
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/orders"
          onClick={() => setActiveHash("")}
          aria-current={pathname.startsWith("/orders") ? "page" : undefined}
          className={pathname.startsWith("/orders") ? "ml-auto nav-active" : "ml-auto"}
        >
          <Package size={17} />Đơn hàng
        </Link>
      </nav>
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="shop-search relative mx-4 mb-3 md:hidden"
      >
        <input
          type="search"
          aria-label="Tìm hộp quà"
          placeholder="Tìm hộp quà, trà, bánh..."
          value={searchQuery}
          onFocus={() => setIsSearchOpen(true)}
          onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 180)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsSearchOpen(true);
          }}
        />
        <button type="submit" aria-label="Tìm kiếm">
          <Search size={18} />
        </button>

        {isSearchOpen && (
          <div className="absolute top-[calc(100%+6px)] right-0 left-0 z-50 overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
            {searchQuery.trim().length === 0 ? (
              <div className="p-3.5">
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Danh mục hộp quà
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {quickCategories.length > 0 ? (
                    quickCategories.map((cat) => (
                      <Link
                        key={cat.maDanhMuc}
                        href={`/products?category=${encodeURIComponent(cat.duongDanSlug)}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setIsSearchOpen(false)}
                        className="rounded-lg border border-border bg-page px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        {cat.tenDanhMuc}
                      </Link>
                    ))
                  ) : (
                    <Link
                      href="/products"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setIsSearchOpen(false)}
                      className="rounded-lg border border-border bg-page px-2.5 py-1 text-xs font-medium text-ink"
                    >
                      Xem tất cả hộp quà
                    </Link>
                  )}
                </div>
              </div>
            ) : isSearching ? (
              <div className="flex items-center gap-2 px-4 py-3.5 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Đang tìm hộp quà...</span>
              </div>
            ) : suggestions.length === 0 ? (
              <div className="px-4 py-3.5 text-xs text-muted-foreground">
                Không tìm thấy hộp quà cho &ldquo;{searchQuery.trim()}&rdquo;.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {suggestions.map((item) => (
                  <Link
                    key={item.maHopQua}
                    href={`/products/${encodeURIComponent(item.duongDanSlug)}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setIsSearchOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-page"
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-page">
                      <ProductImage
                        productId={item.maHopQua}
                        src={item.anhDaiDienUrl}
                        alt={item.tenHopQua}
                        aspectRatio="1/1"
                        sizes="40px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">
                        {item.tenHopQua}
                      </p>
                      <p className="text-xs font-bold text-primary">
                        {item.giaCoBan.toLocaleString("vi-VN")}đ
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {isMobileDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog" aria-label="Điều hướng"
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
                  placeholder="Tìm hộp quà, trà, bánh..."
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

                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>

                    {isAdmin ? (
                      <div className="space-y-1 pt-1">
                        <Link
                          href="/admin/dashboard"
                          onClick={() => setIsMobileDrawerOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl bg-primary/8 px-3 py-2.5 text-sm font-semibold text-primary"
                        >
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          <span>Quản trị cửa hàng</span>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-1 pt-1">
                        <Link
                          href="/orders"
                          onClick={() => setIsMobileDrawerOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-page"
                        >
                          <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Đơn hàng của tôi</span>
                        </Link>
                        <Link
                          href="/studio"
                          onClick={() => setIsMobileDrawerOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-page"
                        >
                          <Palette className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Thiết kế thiệp</span>
                        </Link>
                        <Link
                          href="/account/events"
                          onClick={() => setIsMobileDrawerOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-page"
                        >
                          <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>Lịch tặng quà</span>
                        </Link>
                        <Link
                          href="/account/premium"
                          onClick={() => setIsMobileDrawerOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-page"
                        >
                          <Crown className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>Gói Premium</span>
                        </Link>
                      </div>
                    )}
                    <Link
                      href="/orders"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-page"
                    >
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span>Đơn hàng của tôi</span>
                    </Link>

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