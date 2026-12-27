// Where each rule is taught. The keys are the names the coloured text and the glyph data use. Hamzat al-wasl,
// the silent letters and two kinds of merging don't belong to one lesson, so they have no link.
export const TAJWEED_RULE_LINKS: Record<string, string> = {
  ghunnah: "/learn/ghunnah",
  idgham_ghunnah: "/learn/noon-sakinah#idgham-with-ghunnah",
  idgham_wo_ghunnah: "/learn/noon-sakinah#idgham-without-ghunnah",
  ikhafa: "/learn/noon-sakinah#ikhfaa",
  iqlab: "/learn/noon-sakinah#iqlab",
  idgham_shafawi: "/learn/meem-sakinah#idgham-shafawi",
  ikhafa_shafawi: "/learn/meem-sakinah#ikhfaa-shafawi",
  qalaqah: "/learn/qalqalah",
  madda_normal: "/learn/madd#madd-tabeeee",
  madda_permissible: "/learn/madd#madd-arid",
  madda_necessary: "/learn/madd#madd-lazim",
  madda_obligatory: "/learn/madd#madd-muttasil",
  laam_shamsiyah: "/learn/laam-raa#laam-shamsiyyah",
};

export function getLessonLinkForClass(cssClass: string): string | null {
  return TAJWEED_RULE_LINKS[cssClass] ?? null;
}
