import { MethodologyContent } from '../components/methodology/MethodologyContent';
import { SectionHeader } from '../components/ui';

/** Methodology inside the dashboard shell: same content as the public page, without the marketing chrome. */
export default function MethodologyPage() {
  return (
    <div className="flex flex-col gap-10">
      <SectionHeader
        eyebrow="Methodology"
        title="How MuleScope detects mule rings"
        description="Every score is a sum of named signals, with protections that take points away for ordinary businesses."
      />
      <MethodologyContent embedded />
    </div>
  );
}
