export default function PageTopBar({
  eyebrow,
  title,
  action
}: {
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="
        sticky
        top-0
        z-20
        border-b
        border-white/5
        bg-[#050b18]/85
        px-4
        py-3
        backdrop-blur-xl
        sm:px-6
        lg:px-10
      "
    >
      <div className="flex items-center justify-between gap-4">

        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-blue-400/80">
            {eyebrow}
          </p>
          <h1 className="truncate text-lg font-bold sm:text-xl">
            {title}
          </h1>
        </div>

        {action && <div className="shrink-0">{action}</div>}

      </div>
    </div>
  );
}
