import FeaturePage from '@/components/FeaturePage';
import WorkflowBuilder from '@/components/WorkflowBuilder';
import { metadataForPage } from '@/config/site';

export const metadata = metadataForPage(
  '/workflows',
  'Universal Recipe Pipeline Studio',
  'Chain tools with input-preserving JSON/schema and CSV checks. Run saved recipes across local files with per-file errors, retry and ZIP downloads.'
);

export default function Page() {
  return (
    <FeaturePage
      title="Universal Recipe Pipeline Studio"
      intro="Chain compatible Code Station tools sequentially across data, text, encoding, and markdown with step reordering and intermediate previews. Add JSON field/schema, CSV key/row-count or nonempty checks that preserve passing data and stop failing files. Run the same recipe across local files with independent errors, retry and ZIP download."
    >
      <WorkflowBuilder />
    </FeaturePage>
  );
}
