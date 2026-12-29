import type { ComponentProps } from "react";

/** A text field with its label above it. */
export function Field({
  label,
  ...input
}: { label: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-normal">{label}</span>
      <input
        required
        className="block w-full rounded-xs border-b border-line bg-foreground/5 px-3 py-2 outline-none transition-colors focus:border-foreground"
        {...input}
      />
    </label>
  );
}
