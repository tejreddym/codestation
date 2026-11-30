import Link from "next/link";
import FeaturePage from "@/components/FeaturePage";
import PersonalTools from "@/components/PersonalTools";
import ProjectCollections from "@/components/ProjectCollections";
import ClipboardOmniTriage from "@/components/ClipboardOmniTriage";
import BannerAd from "@/components/BannerAd";
import MultiToolWorkbench from "@/components/MultiToolWorkbench";
import { metadataForPage } from "@/config/site";
import styles from "./WorkbenchPage.module.css";

export const metadata = metadataForPage(
  "/workbench",
  "Your tools. Within reach.",
  "Open two or three tools side by side, send outputs between panes, and save named local workspace layouts with optional text snapshots."
);

export default function Page() {
  return (
    <FeaturePage
      className={styles.page}
      title="Your tools. Within reach."
      intro="Open tools side by side, send outputs between panes, and save the workspace layouts you use every day."
    >
      <MultiToolWorkbench />
      <ClipboardOmniTriage />
      <PersonalTools always />
      <ProjectCollections />
      <div style={{ display: "flex", justifyContent: "center", margin: "32px 0" }}>
        <BannerAd size="leaderboard" />
      </div>
      <div className="feature-links">
        <Link href="/workflows">
          <strong>Connected workflows</strong>
          <span>Run recipes on local files, retry errors, download ZIP results, or export supported text recipes for the CLI.</span>
          <b aria-hidden="true">↗</b>
        </Link>
        <Link href="/batch-images">
          <strong>Batch images</strong>
          <span>Convert a queue of PNG files and download a ZIP.</span>
          <b aria-hidden="true">↗</b>
        </Link>
        <Link href="/settings">
          <strong>Make it yours</strong>
          <span>Search privacy, recent tools and offline access.</span>
          <b aria-hidden="true">↗</b>
        </Link>
        <Link href="/feedback">
          <strong>Help shape Code Station</strong>
          <span>Report an issue or suggest a feature.</span>
          <b aria-hidden="true">↗</b>
        </Link>
      </div>
    </FeaturePage>
  );
}
