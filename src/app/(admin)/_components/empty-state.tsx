import type { LucideIcon } from "lucide-react";

type EmptyStateProps = {
  action?: React.ReactNode;
  description: string;
  icon: LucideIcon;
  title: string;
};

export function EmptyState({ action, description, icon: Icon, title }: EmptyStateProps) {
  return (
    <div className="px-5 py-14 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-[1.6rem] border border-white/90 bg-primary-soft text-primary shadow-soft">
        <Icon aria-hidden="true" size={22} strokeWidth={2} />
      </span>
      <p className="mt-4 text-base font-extrabold text-foreground">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
