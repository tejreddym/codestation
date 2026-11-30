import FeaturePage from "@/components/FeaturePage";
import WorkbenchSettings from "@/components/WorkbenchSettings";
import { metadataForPage } from "@/config/site";
export const metadata=metadataForPage("/settings","A workspace that fits.","Manage saved shortcuts, offline access and search privacy.");
export default function Page(){return <FeaturePage title="A workspace that fits." intro="Manage saved shortcuts, offline access and search privacy."><WorkbenchSettings/></FeaturePage>;}
