import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getColorSchemeDirective,
  resolveThemeAtHour,
} from "./theme.ts";

describe("resolveThemeAtHour (mode siang & malam otomatis)", () => {
  it("mengembalikan Mode Siang pada jam 06:00 sampai 17:59 (termasuk 07:31)", () => {
    assert.equal(resolveThemeAtHour("auto", 6), "light");
    assert.equal(resolveThemeAtHour("auto", 7), "light");
    assert.equal(resolveThemeAtHour("auto", 12), "light");
    assert.equal(resolveThemeAtHour("auto", 17), "light");
  });

  it("mengembalikan Mode Malam pada jam 18:00 sampai 05:59", () => {
    assert.equal(resolveThemeAtHour("auto", 18), "dark");
    assert.equal(resolveThemeAtHour("auto", 22), "dark");
    assert.equal(resolveThemeAtHour("auto", 0), "dark");
    assert.equal(resolveThemeAtHour("auto", 5), "dark");
  });

  it("selalu memaksa mode terang di halaman landing (/) dan menghormati pilihan manual", () => {
    assert.equal(resolveThemeAtHour("auto", 21, true), "light");
    assert.equal(resolveThemeAtHour("dark", 10, true), "light");
    assert.equal(resolveThemeAtHour("light", 22, false), "light");
    assert.equal(resolveThemeAtHour("dark", 7, false), "dark");
  });

  it("mengembalikan color-scheme 'only light' saat mode terang agar Android/Chrome tidak Force-Dark", () => {
    assert.equal(getColorSchemeDirective("light"), "only light");
    assert.equal(getColorSchemeDirective("dark"), "dark");
  });
});
