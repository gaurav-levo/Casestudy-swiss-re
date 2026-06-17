"use client";

import { cn } from "@/lib/utils";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectProps<T extends string>
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange"> {
  value: T;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  className,
  ...props
}: SelectProps<T>) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className={cn(
        "rounded-input bg-surface-muted px-3 py-2 text-sm text-text-secondary outline-none transition focus:border-primary/30 focus:bg-white",
        "border border-transparent",
        className,
      )}
      {...props}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

