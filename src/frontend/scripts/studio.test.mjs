import test from "node:test";
import assert from "node:assert/strict";
import { readableInk } from "../src/lib/card-contrast.ts";

test("Chữ trên thiệp rõ khi đổi nền tối sang sáng và ngược lại", () => {
  assert.equal(readableInk("#FFFFFF","#352520"),"#352520");
  assert.equal(readableInk("#1D2847","#352520"),"#FFF6DD");
  assert.equal(readableInk("#FFF9F0","#FFF6DD"),"#352520");
  assert.equal(readableInk("#123828","#FFFFFF"),"#FFFFFF");
});
