import { BookOpen } from 'lucide-react';
import { SectionHeader } from '../components/ui';
import { EmptyState } from './EmptyState';

export default function MethodologyPage() {
  return (
    <div className="flex flex-col gap-8">
      <SectionHeader eyebrow="Methodology" title="Detection methodology" />
      <EmptyState
        icon={BookOpen}
        headline="How detection works"
        description="How the graph features and scoring work will be documented here."
      />
    </div>
  );
}
