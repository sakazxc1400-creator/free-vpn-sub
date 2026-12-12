import React, { useState } from "react";
import { CopyButton, Icon } from "./Primitives.jsx";
import { DONATION_URL, GITHUB, TON, PROTOCOLS } from "../config.js";

const steps = [
  ["Install a client", <>Choose <a href="https://github.com/hiddify/hiddify-app/releases">Hiddify</a>, v2rayNG or a Mihomo client for Clash YAML.</>],
  ["Add your subscription", <><a href="#connect">Copy the link</a> and add it as a new profile from a URL. For a second device, scan the QR code in your app.</>],
  ["Select a location", <>Refresh the profile in your app. Choose a server from the list and connect. Return to the app to disconnect.</>],
];

export function Guide() {
  const [active, setActive] = useState(0);
  return <section id="how-it-works" className="width guide" aria-labelledby="guide-title" data-reveal>
    <div>
      <h2 id="guide-title">Setup guide</h2>
      {steps.map(([title,copy],i) => <div className="step" key={title}>
        <h3><button aria-controls={`instruction-${i}`} aria-expanded={i === active} aria-disabled={i === active} onClick={() => setActive(i)}>
          <span>{i+1}</span>{title}<Icon name="plus" size={18}/>
        </button></h3>
        <div className="instruction" id={`instruction-${i}`} aria-hidden={i !== active} inert={i !== active}>
          <div><p>{copy}</p></div>
        </div>
      </div>)}
      <p className="protocols">{PROTOCOLS.join(" · ")}</p>
    </div>
    <div className="demo" aria-hidden="true">
      <div className="device">
        <div className="device-screen" key={active}>
          <div className="demo-icon"><Icon name={["download","link","globe"][active]} size={39}/></div>
          <strong>{["VPN client","New profile","Locations"][active]}</strong>
          {active === 0 && <span className="demo-button">Install</span>}
          {active === 1 && <><span className="demo-url">https://raw.github…</span><span className="demo-button">Import</span></>}
          {active === 2 && ["Netherlands","Germany","Japan"].map((name,i) => <div className="demo-line" key={name}>{name}{!i && <Icon name="check" size={16}/>}</div>)}
        </div>
      </div>
    </div>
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
  return <footer className="width"><a className="home" href="#">FreeVPN Sub ↑</a><a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">Earth imagery by NASA</a><a href={GITHUB}>GitHub</a><a href={GITHUB + "/blob/main/LICENSE"}>MIT License</a><a href={GITHUB + "/issues"}>Feedback</a></footer>;
}
