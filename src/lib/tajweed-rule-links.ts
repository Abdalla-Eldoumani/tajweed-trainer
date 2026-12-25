// The lesson that explains each marked class. Four of the classes don't belong to one lesson
// (ham_wasl, slnt, idgham_mutajanisayn and idgham_mutaqaribayn), so they have no link.
export const TAJWEED_RULE_LINKS: Record<string, string> = {
  ghunnah: "/learn/ghunnah",
  idgham_ghunnah: "/learn/noon-sakinah",
  idgham_wo_ghunnah: "/learn/noon-sakinah",
  ikhafa: "/learn/noon-sakinah",
  iqlab: "/learn/noon-sakinah",
  idgham_shafawi: "/learn/meem-sakinah",
  ikhafa_shafawi: "/learn/meem-sakinah",
  qalaqah: "/learn/qalqalah",
  madda_normal: "/learn/madd",
  madda_permissible: "/learn/madd",
  madda_necessary: "/learn/madd",
  madda_obligatory: "/learn/madd",
  laam_shamsiyah: "/learn/laam-raa",
};

export function getLessonLinkForClass(cssClass: string): string | null {
  return TAJWEED_RULE_LINKS[cssClass] ?? null;
}
