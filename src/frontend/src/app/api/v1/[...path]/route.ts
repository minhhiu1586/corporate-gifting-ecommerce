import type { NextRequest } from "next/server";

const local = "http://localhost:3100";
const azure = "https://quatangviet.tech";

async function forward(request: NextRequest) {
  if (process.env.NODE_ENV !== "development" || process.env.QTV_AZURE_DEV !== "1") {
    return new Response(null, { status: 404 });
  }

  const origin = request.headers.get("origin");
  const readOnly = request.method === "GET" || request.method === "HEAD";
  if (request.headers.get("host") !== "localhost:3100" ||
      ((!readOnly || origin !== null) && origin !== local)) {
    return new Response(null, { status: 403 });
  }

  const { pathname, search } = request.nextUrl;
  const target = new URL(azure + pathname + search);
  if (target.origin !== azure || !target.pathname.startsWith("/api/v1/")) {
    return new Response(null, { status: 400 });
  }

  const headers = new Headers();
  for (const name of ["authorization", "content-type", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const auth = pathname.startsWith("/api/v1/auth/");
  const refresh = request.cookies.get("qtvAzureRefresh")?.value;
  if (auth && refresh && /^[\w.-]+$/.test(refresh)) {
    headers.set("cookie", "refreshToken=" + refresh);
  }

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: readOnly ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    const result = new Headers({ "cache-control": "no-store" });
    for (const name of ["content-type", "content-disposition", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) result.set(name, value);
    }
    const cookie = upstream.headers.get("set-cookie");
    if (auth && cookie?.startsWith("refreshToken=")) {
      result.set("set-cookie", cookie.replace(/^refreshToken=/, "qtvAzureRefresh="));
    }
    return new Response(upstream.body, { status: upstream.status, headers: result });
  } catch {
    return Response.json({ success: false, error: {
      code: "NETWORK_ERROR", message: "Không thể kết nối đến máy chủ Azure",
    } }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
