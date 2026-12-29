const STYLES = {
  food: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  transport: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  shopping: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  utilities: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  health: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  entertainment: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  investment: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  income: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  other: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
  uncategorized: "bg-muted text-muted-foreground",
};

export default function CategoryBadge({ category }) {
  return (
    <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
        STYLES[category] || STYLES.other
    }`}
    >
        {category}
    </span>
  );
}
