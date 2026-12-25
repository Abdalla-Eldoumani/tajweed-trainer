import { cn } from "@/lib/utils";

interface QuranFrameProps {
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "px-4 py-5",
  md: "px-4 py-7 sm:px-8",
  lg: "p-6 sm:p-8",
};

export function QuranFrame({ children, className, size = "md" }: QuranFrameProps) {
  return (
    <div
      className={cn(
        "quran-frame",
        sizeClasses[size],
        className
      )}
    >
      <div className="relative">{children}</div>
    </div>
  );
}
