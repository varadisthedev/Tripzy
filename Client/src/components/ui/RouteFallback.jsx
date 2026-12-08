export default function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F9FD]">
      <div className="flex flex-col items-center gap-3">
        <span className="w-8 h-8 rounded-full border-2 border-[#386FA4]/25 border-t-[#386FA4] animate-spin" />
        <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#386FA4]/70 font-sans-dm">
          Loading
        </span>
      </div>
    </div>
  );
}
