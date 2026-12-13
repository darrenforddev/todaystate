import Link from "next/link";

export const metadata = {
  title: "Wealth & Tax | TodayState",
  description: "Illustrative UK wealth, retirement income and withdrawal planning.",
};

export default function WealthPage() {
  return (
    <main style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#0e0e16", color: "#fff" }}>
      <nav aria-label="Wealth navigation" style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", padding: "12px 3.5%", background: "#07111f", borderBottom: "1px solid #303041" }}>
        <Link href="/" style={{ color: "#83e1ca" }}>← TodayState markets</Link>
        <a href="/wealth-21w.html" download="TodayState_21W.html" style={{ color: "#ffab75" }}>Download offline planner ↓</a>
      </nav>
      <iframe title="Wealth, retirement and UK tax planner" src="/wealth-21w.html" allowFullScreen style={{ flex: 1, width: "100%", minHeight: 0, border: 0 }} />
    </main>
  );
}
