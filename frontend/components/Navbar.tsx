import Link from "next/link";

export default function Navbar() {
  return (
    <header className="border-b border-cyan-400/10 bg-[#101018]">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight">
            TODAY<span className="text-orange-400">STATE</span>
          </h1>

          <p className="text-xs text-slate-500">Market Intelligence</p>
        </div>

        <nav aria-label="Market sections" className="hidden gap-5 text-sm text-slate-300 xl:flex">
          <a href="#market-command" className="font-semibold text-orange-300">Market Brain</a>
          <a href="#mc-evidence" className="hover:text-white">Evidence</a>
          <a href="#mc-markets" className="hover:text-white">Markets</a>
          <a href="#market-calendar" className="hover:text-white">Calendar</a>
          <a href="#mc-themes" className="hover:text-white">Themes</a>
        </nav>

        <Link href="/wealth" className="text-sm font-semibold text-orange-300 hover:text-white">Wealth &amp; Tax</Link>

        <div className="hidden 2xl:block rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-300">
          ● Prototype
        </div>
      </div>
    </header>
  );
}
