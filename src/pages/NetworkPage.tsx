import { Network } from 'lucide-react';
import { SectionHeader } from '../components/ui';
import { EmptyState } from './EmptyState';

export default function NetworkPage() {
  return (
    <div className="flex flex-col gap-8">
      <SectionHeader eyebrow="Network Explorer" title="Cross-bank mule network" />
      <EmptyState
        icon={Network}
        headline="Cross-bank network explorer"
        description="The cross-bank transaction graph and detected mule clusters will appear here."
      />
    </div>
  );
}
