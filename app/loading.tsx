export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-screen flex-col items-center justify-center gap-7 overflow-hidden bg-white dark:bg-neutral-950"
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-72 w-72 animate-pulse rounded-full bg-indigo-500/15 blur-3xl motion-reduce:animate-none" />
      </div>

      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-neutral-200 dark:border-neutral-800" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-500 border-r-indigo-500 motion-reduce:animate-none" />
        <div className="absolute inset-2 rounded-full bg-white/60 backdrop-blur-sm dark:bg-neutral-950/60" />
      </div>

      <div className="flex items-center gap-2">
        <p className="text-lg font-medium tracking-tight text-neutral-700 dark:text-neutral-300">
          Loading
        </p>
        <span className="flex items-center gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 motion-reduce:animate-none"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      </div>

      <div className="h-1 w-44 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 animate-[loading-bar_1.4s_ease-in-out_infinite] motion-reduce:animate-none" />
      </div>

      <span className="sr-only">Loading, please wait…</span>

      <style>{`
        @keyframes loading-bar {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </div>
  );
}