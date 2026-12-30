import Link from "next/link";
import type { ComponentProps } from "react";

const pendingPages = new Set(["/studio", "/cart", "/account/events", "/admin/dashboard"]);

export function StoreLink(props: ComponentProps<typeof Link>) {
  const path = typeof props.href === "string" ? props.href.split(/[?#]/, 1)[0] : props.href.pathname;
  if (!path || !pendingPages.has(path)) return <Link {...props} />;

  return (
    <span
      role="link"
      aria-disabled="true"
      aria-label={props["aria-label"]}
      className={props.className}
      style={{ cursor: "not-allowed", opacity: 0.6 }}
      title="Tính năng này chưa được mở"
    >
      {props.children}
    </span>
  );
}
