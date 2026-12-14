import { connection } from "next/server";
import { utcDay } from "@/engine/releasePolicy";
import HomeClient from "./HomeClient";

import { buildMacroSnapshot } from "@/engine/macroEvidence";
import { getHistoricalOutcomes } from "@/engine/outcomes/outcomeRepository";

export default async function Home() {
  await connection();
  const historicalOutcomes = await getHistoricalOutcomes();

  const asOf = utcDay();
  const macroEvidence = buildMacroSnapshot(historicalOutcomes, asOf);

  return <HomeClient asOf={asOf} macroEvidence={macroEvidence} />;
}
