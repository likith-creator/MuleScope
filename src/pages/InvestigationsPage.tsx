import { FolderSearch } from 'lucide-react';
import { SectionHeader } from '../components/ui';
import { EmptyState } from './EmptyState';

export default function InvestigationsPage() {
  return (
    <div className="flex flex-col gap-8">
      <SectionHeader eyebrow="Investigations" title="Case queue" />
      <EmptyState
        icon={FolderSearch}
        headline="Investigation queue"
        description="Case files for flagged account clusters will appear here."
      />
    </div>
  );
}
