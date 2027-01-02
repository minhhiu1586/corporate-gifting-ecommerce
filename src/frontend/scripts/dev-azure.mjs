import { createRequire } from "node:module";
import { spawn } from "node:child_process";

const require = createRequire(import.meta.url);
const site = "http://localhost:3100";
console.log("Mở http://localhost:3100 để dùng dữ liệu Azure của nhóm.");
const child = spawn(process.execPath, [
  require.resolve("next/dist/bin/next"), "dev", "--webpack", "-H", "127.0.0.1", "-p", "3100",
], {
  stdio: "inherit",
  env: {
    ...process.env,
    QTV_AZURE_DEV: "1",
    NEXT_PUBLIC_API_URL: site + "/api/v1",
    NEXT_PUBLIC_SITE_URL: site,
  },
});
child.on("exit", (code) => process.exit(code ?? 1));
