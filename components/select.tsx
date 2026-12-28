import type { ReactNode } from "react";
import { Icon } from "@/components/icon";

/** A native select that looks like plain text with a thin arrow. */
export function Select({
  label,
  value,
  onChange,
  className = "",
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className="relative flex items-center">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`field-sizing-content h-9 max-w-48 cursor-pointer appearance-none truncate bg-transparent pe-5 text-muted transition-colors hover:text-foreground [&>option]:bg-background [&>option]:text-foreground ${className}`}
      >
        {children}
      </select>
      <Icon
        name="chevron"
        className="pointer-events-none absolute end-0 text-muted"
      />
    </span>
  );
}
