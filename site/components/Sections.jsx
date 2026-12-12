import React from "react";
import { CopyButton, Icon } from "./Primitives.jsx";
import { DONATION_URL, GITHUB, TON, PROTOCOLS } from "../config.js";

export function Guide() {
  return <section id="how-it-works" aria-labelledby="guide-title" data-reveal>
    <h2 id="guide-title">Setup guide</h2>
    <ol className="steps">
      <li><h3>Install a client</h3><p>Choose <a href="https://github.com/hiddify/hiddify-app/releases">Hiddify</a>, v2rayNG or a Mihomo client for Clash YAML.</p></li>
      <li><h3>Import the link</h3><p><a href="#connect">Copy a subscription</a> and add it as a new profile from a URL in your app.</p></li>
      <li><h3>Choose a server</h3><p>Refresh your profile, pick a location and connect in the app.</p></li>
    </ol>
    <p className="protocols">Supported protocols · {PROTOCOLS.join(", ")}</p>
  </section>;
}

export function Principles() {
  return <aside className="principles-grid" data-reveal>
    <Icon name="shield" size={19} />
    <p>These servers are run by third parties. HTTPS checks test connectivity. Avoid using public proxies for sensitive accounts. <a href={GITHUB + "#readme"}>Learn more</a></p>
  </aside>;
}

export function Support() {
  return <details className="support">
    <summary><Icon name="heart" size={17} />Support the project<Icon name="down" size={15}/></summary>
    <div className="support-body">
      <img src="./assets/ton-qr.png" alt="TON donation wallet QR code" width="100" height="100" loading="lazy" />
      <div><code>{TON}</code>
        <div className="actions"><CopyButton className="secondary" value={TON}>Copy TON address</CopyButton>
        <a href={DONATION_URL}>DonationAlerts <Icon name="external" size={15} /></a></div>
      </div>
    </div>
  </details>;
}

export function Footer() {
  return <footer><span>Free VPN Sub</span><a href={GITHUB}>GitHub</a><a href={GITHUB + "/blob/main/LICENSE"}>MIT License</a><a href={GITHUB + "/issues"}>Feedback</a></footer>;
}
