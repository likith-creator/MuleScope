import { LayoutDashboard } from 'lucide-react';
import { SectionHeader } from '../components/ui';
import { EmptyState } from './EmptyState';

export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-8">
      <SectionHeader eyebrow="Overview" title="Network posture" />
      <EmptyState
        icon={LayoutDashboard}
        headline="Network posture at a glance"
        description="Network-wide risk posture and key signals will appear here."
      />
    </div>
  );
}
