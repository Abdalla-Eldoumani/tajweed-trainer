/** `also` is a place that belongs to this one and has its own address. */
export const NAV_ITEMS: { href: string; label: string; labelAr: string; also?: string }[] = [
  { href: "/learn", label: "Learn", labelAr: "تعلّم" },
  { href: "/mushaf", label: "Mushaf", labelAr: "المصحف" },
  { href: "/practice", label: "Practice", labelAr: "تدريب", also: "/memorize" },
  { href: "/progress", label: "Progress", labelAr: "تقدّم" },
  { href: "/search", label: "Search", labelAr: "بحث" },
];
