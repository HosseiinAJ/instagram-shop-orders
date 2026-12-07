export default function AdminLoading() {
  return (
    <div className="grid gap-5" role="status">
      <div className="rounded-[2.25rem] border border-white/90 bg-white/82 p-5 shadow-panel backdrop-blur-2xl">
        <div className="h-7 w-40 animate-pulse rounded-full bg-primary-soft" />
        <div className="mt-4 h-4 w-full max-w-xl animate-pulse rounded-full bg-surface-soft" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {["فروش", "سفارش", "مشتری", "ارسال"].map((item) => (
          <div
            className="h-32 animate-pulse rounded-[2.25rem] border border-white/90 bg-white/72 shadow-soft"
            key={item}
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-[2.25rem] border border-white/90 bg-white/72 shadow-panel" />
      <span className="sr-only">در حال بارگذاری</span>
    </div>
  );
}
