"use client";

/**
 * ThemeInput — controlled form for entering a world-generation theme.
 *
 * Trims whitespace and guards against empty submissions before delegating
 * to the parent via `onSubmit`. Disables the field and button while the
 * parent is already generating a world.
 */

interface ThemeInputProps {
  /** Called with the trimmed theme string when the form is submitted. */
  onSubmit: (theme: string) => void;
  /** When true, the input and button are disabled. */
  loading: boolean;
}

/**
 * Renders a labeled text input and a submit button for entering a theme.
 *
 * @param onSubmit - Callback invoked with the non-empty, trimmed theme value.
 * @param loading  - Disables the form while a world is being generated.
 */
export default function ThemeInput({ onSubmit, loading }: ThemeInputProps) {
  /** Extracts the theme value from the form and calls `onSubmit`. */
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);
    const theme = (data.get("theme") as string).trim();

    if (!theme) return;

    onSubmit(theme);
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-lg flex-col gap-3">
      <label htmlFor="theme-input" className="text-sm font-medium text-ink-muted">
        Enter a world theme
      </label>

      <div className="flex gap-2">
        <input
          id="theme-input"
          name="theme"
          type="text"
          placeholder="e.g. haunted candy forest, cyberpunk city…"
          disabled={loading}
          className="flex-1 rounded-md border border-ink-muted bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50"
          autoComplete="off"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Generating…" : "Generate"}
        </button>
      </div>
    </form>
  );
}
