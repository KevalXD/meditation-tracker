type DayAdherence = {
  date: string;
  label: string;
  taken: number;
  total: number;
  adherence: number;
};

export function WeeklyAdherence({ days }: { days: DayAdherence[] }) {
  return (
    <div className="grid grid-cols-7 gap-2" aria-label="Weekly medication adherence">
      {days.map((day) => {
        const height = Math.max(12, Math.round((day.adherence / 100) * 96));
        return (
          <div key={day.date} className="flex min-w-0 flex-col items-center gap-2">
            <div className="flex h-28 w-full items-end rounded-lg bg-[var(--color-surface)] p-1">
              <div
                className="w-full rounded-md bg-[var(--color-primary)] transition-all"
                style={{ height }}
                aria-label={`${day.label}: ${day.taken} of ${day.total} doses taken`}
              />
            </div>
            <span className="text-sm font-semibold text-[var(--color-muted)]">
              {day.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
