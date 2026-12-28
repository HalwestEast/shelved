import { Icon } from "@/components/icon";

const LABELS = {
  shelf: "Show on a shelf",
  grid: "Show as covers",
  list: "Show as a list",
};

export type View = keyof typeof LABELS;

export function ViewToggle<Shown extends View>({
  views,
  value,
  onChange,
}: {
  views: readonly Shown[];
  value: Shown;
  onChange: (view: Shown) => void;
}) {
  return (
    <div role="group" aria-label="View" className="flex">
      {views.map((view) => (
        <button
          key={view}
          type="button"
          aria-label={LABELS[view]}
          title={LABELS[view]}
          aria-pressed={value === view}
          onClick={() => view !== value && onChange(view)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-xs text-muted transition-colors hover:text-foreground aria-pressed:bg-foreground/10 aria-pressed:text-foreground"
        >
          <Icon name={view} />
        </button>
      ))}
    </div>
  );
}
