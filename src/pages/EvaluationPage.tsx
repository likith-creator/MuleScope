import { FlaskConical } from 'lucide-react';
import { SectionHeader } from '../components/ui';
import { EmptyState } from './EmptyState';

export default function EvaluationPage() {
  return (
    <div className="flex flex-col gap-8">
      <SectionHeader eyebrow="Evaluation Lab" title="Detector performance" />
      <EmptyState
        icon={FlaskConical}
        headline="Detector evaluation"
        description="Precision, recall and ablation results for the detector will appear here."
      />
    </div>
  );
}
