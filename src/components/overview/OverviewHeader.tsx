import { SectionHeader } from "../ui";
import { Button } from "../ui";
import type { OverviewData } from "../../lib/overview";

export interface OverviewHeaderProps {
  data: OverviewData;
  onRegenerate: () => void;
}

export function OverviewHeader({ data, onRegenerate }: OverviewHeaderProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <SectionHeader
        eyebrow="OVERVIEW"
        title="Network posture"
        description={`Cross-bank monitoring across ${data.bankCount} banks, last ${data.windowDays} days (synthetic)`}
      />
      <div className="flex items-center gap-4">
        <span className="font-mono text-xs text-ink-muted">
          {`detection ran in ${Math.round(data.detectionRuntimeMs)} ms`}
        </span>
        <Button variant="ghost" onClick={onRegenerate}>
          Regenerate dataset
        </Button>
      </div>
    </div>
  );
}
