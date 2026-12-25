import { ruleColor, TAJWEED_COLORS } from "@/lib/tajweed-colors";
import { TAJWEED_RULE_LINKS } from "@/lib/tajweed-rule-links";

/** The colours a lesson explains. */
export function RuleDots({ lesson }: { lesson: string }) {
  // Both kinds of idgham are the same green.
  const colors = TAJWEED_COLORS.filter((c) => TAJWEED_RULE_LINKS[c.cssClass] === `/learn/${lesson}`).filter(
    (c, i, all) => all.findIndex((other) => other.hex === c.hex) === i,
  );
  if (colors.length === 0) return null;
  return (
    <span className="inline-flex gap-1" aria-hidden="true">
      {colors.map((c) => (
        <span
          key={c.cssClass}
          className="size-2.5 rounded-full"
          style={{ backgroundColor: ruleColor(c.cssClass) }}
        />
      ))}
    </span>
  );
}
