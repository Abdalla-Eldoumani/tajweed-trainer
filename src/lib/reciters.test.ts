import { describe, it, expect } from "vitest";
import {
  RECITATIONS,
  EVERYAYAH_FOLDER,
  DEFAULT_RECITER_ID,
  getRecitation,
  normalizeReciterId,
  resolveReciterIdOrNull,
  isEveryAyahReciter,
  styleGroup,
} from "@/lib/reciters";

const ID_PATTERN = /^(?:[0-9]{1,3}|ea-[a-z][a-z-]*)$/;
const VALID_STYLES = new Set(["Murattal", "Mujawwad", "Muallim"]);
const FOLDER_PATTERN = /^[A-Za-z0-9_.-]+$/;
// The app teaches Hafs, and playing another narration here would teach it wrong.
const NON_HAFS = /warsh|qaloon|qalon|saheeh|translation/i;
const hasArabicScript = (s: string) => /[؀-ۿ]/.test(s);

const ids = RECITATIONS.map((r) => r.id);
const eaIds = ids.filter((id) => id.startsWith("ea-"));

describe("reciter catalogue — ids", () => {
  it("the list is non-empty", () => {
    expect(RECITATIONS.length).toBeGreaterThan(0);
  });

  it("every id matches the id pattern", () => {
    for (const id of ids) expect(id, id).toMatch(ID_PATTERN);
  });

  it("ids are unique", () => {
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("reciter catalogue — attribution", () => {
  it("every numeric reciter has English and Arabic-script names", () => {
    const numeric = RECITATIONS.filter((r) => !r.id.startsWith("ea-"));
    for (const r of numeric) {
      expect(r.nameEn, r.id).toBeTruthy();
      expect(hasArabicScript(r.nameAr), `${r.id} nameAr=${r.nameAr}`).toBe(true);
    }
  });

  it("every ea-* reciter is attributed (Arabic script or documented nameAr === nameEn fallback)", () => {
    // nameAr repeats nameEn where no source gave the Arabic name.
    const ea = RECITATIONS.filter((r) => r.id.startsWith("ea-"));
    for (const r of ea) {
      expect(r.nameEn, r.id).toBeTruthy();
      expect(
        hasArabicScript(r.nameAr) || r.nameAr === r.nameEn,
        `${r.id} nameAr=${r.nameAr}`,
      ).toBe(true);
    }
  });
});

describe("reciter catalogue — styles", () => {
  it("every style is a known style or null", () => {
    for (const r of RECITATIONS) {
      if (r.style !== null) expect(VALID_STYLES.has(r.style), `${r.id}:${r.style}`).toBe(true);
    }
  });

  it("every ea-* style is null or a known style (no invented label)", () => {
    for (const r of RECITATIONS.filter((r) => r.id.startsWith("ea-"))) {
      if (r.style !== null) expect(VALID_STYLES.has(r.style), `${r.id}:${r.style}`).toBe(true);
    }
  });

  it("styleGroup buckets Mujawwad apart and everything else as murattal", () => {
    for (const r of RECITATIONS) {
      expect(styleGroup(r)).toBe(r.style === "Mujawwad" ? "mujawwad" : "murattal");
    }
  });
});

describe("reciter catalogue — the default is exactly 12 (Husary Muallim)", () => {
  it("DEFAULT_RECITER_ID is exactly 12 and present in the list", () => {
    expect(DEFAULT_RECITER_ID).toBe("12");
    expect(ids).toContain(DEFAULT_RECITER_ID);
  });

  it("id 12 resolves to Al-Husary in the Muallim (teaching) style", () => {
    const r = getRecitation("12");
    expect(r).toBeDefined();
    expect(r!.style).toBe("Muallim");
    expect(r!.nameEn).toMatch(/Husary/);
  });
});

describe("reciter catalogue — legacy aliases normalize to real ids", () => {
  it("husary / ar.husary normalize to 12", () => {
    expect(normalizeReciterId("husary")).toBe("12");
    expect(normalizeReciterId("ar.husary")).toBe("12");
  });

  it("alafasy / ar.alafasy normalize to 7", () => {
    expect(normalizeReciterId("alafasy")).toBe("7");
    expect(normalizeReciterId("ar.alafasy")).toBe("7");
  });

  it("the normalized alias targets are real ids in the list", () => {
    for (const target of ["12", "7"]) expect(ids).toContain(target);
  });

  it("a known id passes through and an unknown / malformed value falls back to the default", () => {
    expect(normalizeReciterId("7")).toBe("7");
    expect(normalizeReciterId("ea-ghamdi")).toBe("ea-ghamdi");
    expect(normalizeReciterId("not-a-reciter")).toBe(DEFAULT_RECITER_ID);
    expect(normalizeReciterId(undefined)).toBe(DEFAULT_RECITER_ID);
    expect(normalizeReciterId(42)).toBe(DEFAULT_RECITER_ID);
  });

  // His two channels cancel each other out on a phone with one speaker, so he was taken off the list.
  it("a saved choice of Al-Juhani becomes the default, and never a missing reciter", () => {
    expect(getRecitation("ea-juhani")).toBeUndefined();
    expect(normalizeReciterId("ea-juhani")).toBe(DEFAULT_RECITER_ID);
    expect(resolveReciterIdOrNull("ea-juhani")).toBeNull();
  });
});

describe("reciter catalogue — EveryAyah folders", () => {
  it("the folder map is non-empty and every ea-* reciter is present", () => {
    expect(Object.keys(EVERYAYAH_FOLDER).length).toBeGreaterThan(0);
    expect(eaIds.length).toBeGreaterThan(0);
  });

  it("the ea-* reciter count is sane (>= 28)", () => {
    expect(eaIds.length).toBeGreaterThanOrEqual(28);
  });

  it("every ea-* reciter has a folder", () => {
    const missing = eaIds.filter((id) => !isEveryAyahReciter(id));
    expect(missing, missing.join(", ")).toEqual([]);
  });

  it("no folder entry is orphaned (points at an id not in the list)", () => {
    const orphans = Object.keys(EVERYAYAH_FOLDER).filter((id) => !ids.includes(id));
    expect(orphans, orphans.join(", ")).toEqual([]);
  });

  it("every folder is a well-formed single path segment", () => {
    for (const [id, folder] of Object.entries(EVERYAYAH_FOLDER)) {
      expect(FOLDER_PATTERN.test(folder), `${id}:${folder}`).toBe(true);
    }
  });

  it("isEveryAyahReciter is true for ea-* ids and false for numeric ids", () => {
    expect(isEveryAyahReciter("ea-ghamdi")).toBe(true);
    expect(isEveryAyahReciter("12")).toBe(false);
    expect(isEveryAyahReciter("not-a-reciter")).toBe(false);
  });
});

describe("reciter catalogue — Hafs-only guard", () => {
  it("no reciter nameEn names a non-Hafs narration", () => {
    const offenders = RECITATIONS.filter((r) => NON_HAFS.test(r.nameEn));
    expect(offenders.map((r) => `${r.id}:${r.nameEn}`)).toEqual([]);
  });

  it("no EveryAyah folder names a non-Hafs narration", () => {
    const offenders = Object.entries(EVERYAYAH_FOLDER).filter(([, folder]) => NON_HAFS.test(folder));
    expect(offenders.map(([id, folder]) => `${id}:${folder}`)).toEqual([]);
  });
});
