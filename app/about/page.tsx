import { InformationalPage } from "@/components/InformationalPage";
import { metadataForPage } from "@/config/site";

export const metadata = metadataForPage("/about", "About Code Station", "About Code Station, its browser-first developer toolbox, and Code Station Speed for internet speed, latency, bufferbloat, and stability testing.");

export default function AboutPage() {
  return (
    <InformationalPage title="About Code Station" intro="A browser-first toolbox for everyday developer work.">
      <p>Code Station provides focused utilities for formatting, converting, inspecting, generating, and testing technical data. The published tool contracts describe each tool’s supported inputs, outputs, and limits.</p>
      <h2>How processing works</h2>
      <p>Most tools process input in the browser. The API Request Tester is different: it sends a request only when its Send Request action is used, directly from the browser, subject to browser networking and CORS rules. Markdown SafePreview can render remote image URLs supplied in Markdown, so a browser may request those images while showing a preview.</p>
      <h2>Code Station Speed</h2>
      <p><a href="https://speed.codestation.in">Code Station Speed</a> is our companion internet connection test. It measures download and upload speeds, ping, jitter, packet loss, and bufferbloat, with a live throughput and latency chart. A 60-second Stability mode helps inspect lag spikes, and a transfer calculator estimates how long a file could take at the measured rate.</p>
      <p>Saved runs stay in your browser for comparison. Export your history as JSON or CSV, share one themed summary card, or copy a compact link that carries the same summary without hosted result storage.</p>
      <p>Speed sends generated test data between your browser and a Cloudflare edge, so it uses bandwidth and can consume metered data. A normal visit starts a Standard test automatically; you can stop it at any time. Results depend on your device, Wi-Fi, routing, other traffic, and the endpoint.</p>
      <p><a href="https://speed.codestation.in/?auto=0">Explore Speed before starting a test</a> or read <a href="https://speed.codestation.in/about">about Code Station Speed</a> and its <a href="https://speed.codestation.in/privacy">privacy details</a>.</p>
      <h2>Project status</h2>
      <p>Features and public notices are maintained as the product evolves. See the <a href="/site-directory">site directory</a>, <a href="/privacy">privacy notice</a>, and <a href="/licenses">licenses</a>.</p>
    </InformationalPage>
  );
}
