// Check synthetic templates with the actual frontend parser; no browser or external assets.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const output = path.resolve(root, process.argv[2] ?? "data/exports/m1-3-2026");
const proof = path.join(output, "studio_verification.json");
await unlink(proof).catch((error) => { if (error.code !== "ENOENT") throw error; });
const sourcePath = "src/frontend/src/lib/studio-canvas.ts";
const source = await readFile(path.join(root, sourcePath), "utf8");
const dependency = 'import { resolveMediaUrl } from "@/lib/api-client";';
assert.ok(source.includes(dependency), "Review changed Studio imports");
// All fixture image URLs are null. Refuse non-null URLs instead of faking media loading.
const isolated = source.replace(dependency, `function resolveMediaUrl(value: unknown): null {
  if (value != null) throw new Error("This check does not load media assets");
  return null;
}`);
const javascript = stripTypeScriptTypes(isolated, { mode: "strip" });
const studio = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
const datasetPath = path.join(output, "fixture/dataset.json");
const datasetBytes = await readFile(datasetPath);
const { tables } = JSON.parse(datasetBytes);
let templates = 0;
for (const row of tables.mau_thiep) {
  for (const payload of [row.du_lieu_canvas_mau, JSON.stringify(row.du_lieu_canvas_mau)]) {
    const parsed = studio.parseTemplateCanvas({
      maMauThiep: row.ma_mau_thiep, dipLe: row.dip_le, fontMacDinh: row.font_mac_dinh,
      duLieuCanvasMau: payload, anhXemTruocUrl: row.anh_xem_truoc_url,
    });
    assert.deepStrictEqual(studio.serializeCanvasState(parsed), row.du_lieu_canvas_mau);
  }
  templates++;
}
assert.equal(templates, 35);
for (const row of tables.thiet_ke_ca_nhan) {
  const parsed = studio.parseTemplateCanvas({
    maMauThiep: row.ma_mau_thiep, fontMacDinh: "Be Vietnam Pro", dipLe: null,
    duLieuCanvasMau: JSON.stringify(row.du_lieu_canvas), anhXemTruocUrl: null,
  });
  assert.deepStrictEqual(studio.serializeCanvasState(parsed), row.du_lieu_canvas);
}
const result = {
  verified_at_utc: new Date().toISOString(), templates,
  personalized_designs: tables.thiet_ke_ca_nhan.length,
  object_and_string_template_payloads_verified: true,
  source: sourcePath,
  source_sha256: createHash("sha256").update(source.replaceAll("\r\n", "\n")).digest("hex"),
  dataset_sha256: createHash("sha256").update(datasetBytes).digest("hex"),
  browser_rendering_verified: false, visual_content_approved: false,
  media_loading_verified: false, external_services_called: false,
};
await writeFile(proof, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
