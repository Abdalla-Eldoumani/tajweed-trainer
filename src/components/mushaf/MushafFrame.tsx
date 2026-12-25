import { cn } from "@/lib/utils";

interface MushafFrameProps {
  children: React.ReactNode;
  className?: string;
}

export function MushafFrame({ children, className }: MushafFrameProps) {
  return (
    <div className={cn("mushaf-frame", className)}>
      <div className="relative p-5 sm:p-8">{children}</div>
    </div>
  );
}
