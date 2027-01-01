const pages = new Set([
  "/account/premium", "/account/events", "/admin/store", "/cart",
  "/checkout", "/orders", "/products", "/studio",
]);

export function loginReturnPath(next: string | null) {
  if (!next) return "/";
  if (pages.has(next)) return next;
  if (/^\/(orders|products)\/[a-zA-Z0-9_-]+$/.test(next)) return next;
  return "/";
}
