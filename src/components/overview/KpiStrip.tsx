import { StatTile } from "../ui";
import type { OverviewData } from "../../lib/overview";

export interface KpiStripProps {
  data: OverviewData;
}

/** One card per KPI: StatTile draws the only border, and its caption sits inside it. */
export function KpiStrip({ data }: KpiStripProps) {
  const volumeDecimals = data.ringFlowUnit === "L" ? 1 : 2;

  return (
    <div className="grid grid-cols-2 items-stretch gap-4 xl:grid-cols-5">
      <div className="col-span-2 xl:col-span-1">
        <StatTile label="Accounts monitored" value={data.accountCount} caption="accounts in the run" />
      </div>
      <StatTile label="Transactions" value={data.transactionCount} caption="ledger entries in the window" />
      <StatTile
        label="Accounts flagged"
        value={data.flaggedCount}
        delta={{
          value: `${data.flaggedSharePct.toFixed(1)}% of accounts`,
          direction: "neutral",
        }}
      />
      <StatTile label="Rings detected" value={data.ringCount} caption="clusters at medium or high" />
      <StatTile
        label="Volume in rings"
        value={data.ringFlowValue}
        prefix="₹"
        suffix={data.ringFlowUnit}
        decimals={volumeDecimals}
        caption="internal flow across flagged rings"
      />
    </div>
  );
}
