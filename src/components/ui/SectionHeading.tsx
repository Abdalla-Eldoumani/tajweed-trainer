import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  children: React.ReactNode;
  as?: "h2" | "h3";
  className?: string;
}

export function SectionHeading({ children, as: Heading = "h2", className }: SectionHeadingProps) {
  return <Heading className={cn("font-bold", Heading === "h2" ? "text-h2" : "text-h3", className)}>{children}</Heading>;
}
