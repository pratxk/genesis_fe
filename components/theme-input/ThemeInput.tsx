"use client";

interface ThemeInputProps {
  onSubmit: (theme: string) => void;
  loading: boolean;
}

export default function ThemeInput({ onSubmit, loading }: ThemeInputProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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
