import { randomBytes } from "node:crypto";

const origin = "http://localhost:3100";

async function check(path, expected, init = {}) {
  const response = await fetch(origin + "/api/v1" + path, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(40000),
  });
  if (response.status !== expected) {
    throw new Error(path + " HTTP " + response.status);
  }
  console.log(path, response.status);
  return response;
}

function post(body, headers = {}) {
  return {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  };
}

await check("/health", 200);
await check("/products", 200);
await check("/cart", 401);
await check("/auth/refresh", 403, post({}, { origin: "https://example.org" }));
await check("/auth/refresh", 403, { method: "POST" });

if (process.argv.includes("--create-test-user")) {
  const login = {
    email: "qtv-local-" + randomBytes(8).toString("hex") + "@example.com",
    password: "Az9" + randomBytes(16).toString("hex"),
  };
  await check("/auth/register", 201, post({
    ...login, hoTen: "Kiểm thử kết nối", soDienThoai: "0901234567", vaiTro: "KHACH_HANG",
  }));
  const response = await check("/auth/login", 200, post(login));
  const cookie = response.headers.get("set-cookie") ?? "";
  if (!["qtvAzureRefresh=", "HttpOnly", "Secure", "SameSite=Lax", "Path=/api/v1/auth"]
    .every((part) => cookie.includes(part))) {
    throw new Error("Thuộc tính cookie không đúng");
  }
  const renewed = await check("/auth/refresh", 200, post({}, { cookie: cookie.split(";")[0] }));
  const token = (await renewed.json()).data.accessToken;
  const headers = { authorization: "Bearer " + token };
  await check("/auth/me", 200, { headers });
  await check("/cart", 200, { headers });
  const logout = await check("/auth/logout", 200, post({}, headers));
  if (!logout.headers.get("set-cookie")?.includes("Max-Age=0")) {
    throw new Error("Cookie chưa hết hạn sau đăng xuất");
  }
}
