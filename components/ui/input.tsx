import type { InputHTMLAttributes } from "react";

export function Input({
  className = "",
  id,
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-lg font-semibold text-[var(--color-text)]">
        {label}
      </label>
      <input
        id={id}
        className={`min-h-[52px] rounded-lg border border-[var(--color-border)] bg-white px-4 text-xl text-[var(--color-text)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-[var(--color-focus)] ${className}`}
        {...props}
      />
    </div>
  );
}
