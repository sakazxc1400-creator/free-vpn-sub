import React, { useLayoutEffect, useRef, useState } from "react";
import { MIRRORS, PLANS, importUrl } from "../config.js";
import { snapshotState } from "../data.js";
import { CopyButton, Icon } from "./Primitives.jsx";
import QR from "./QR.jsx";
import useGlassPointer from "../hooks/useEffects.js";

export default function Subscription({ network }) {
  const [selected, setSelected] = useState(0);
  const [mirror, setMirror] = useState(0);
  const tablist = useRef(null);
  const panel = useRef(null);
  useGlassPointer(panel);
  const plan = PLANS[selected];
  const url = MIRRORS[mirror][1] + plan.file;
  const clash = plan.file === "clash.yaml";
  const stats = network.stats.data;
  const count = network.stats.status === "ready" ? stats?.[plan.key] : null;
  const fresh = count > 0 && snapshotState(stats?.updated, network.now) === "fresh";
  const stableEmpty = plan.key === "stable" && count === 0;
  const countLabel = clash ? "HTTPS-verified selection" : count == null ? "Server count unavailable"
    : `${count.toLocaleString("en-US")} ${count === 1 ? "server" : "servers"} in this snapshot`;

  useLayoutEffect(() => {
    const list = tablist.current;
    const active = list?.querySelector('[aria-selected="true"]');
    if (!list || !active) return;
    const measure = () => {
      list.style.setProperty("--tab-x", `${active.offsetLeft}px`);
      list.style.setProperty("--tab-width", `${active.offsetWidth}px`);
    };
    measure();
    if (!("ResizeObserver" in window)) {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(active);
    return () => observer.disconnect();
  }, [selected]);

  return <section ref={panel} id="connect" aria-labelledby="connect-title">
    <h2 className="sr-only" id="connect-title">Subscription options</h2>
    <div className="plan-tabs glass" role="tablist" aria-label="Subscription type" ref={tablist}>
      <span className="tab-indicator" aria-hidden="true" />
      {PLANS.map((item, index) => <button key={item.file} id={`tab-${index}`} role="tab" aria-label={item.name}
        aria-selected={index === selected} aria-controls="subscription-panel" tabIndex={index === selected ? 0 : -1}
        onClick={() => setSelected(index)} onKeyDown={(event) => {
          const next = event.key === "ArrowRight" ? (index + 1) % PLANS.length : event.key === "ArrowLeft" ? (index + PLANS.length - 1) % PLANS.length : event.key === "Home" ? 0 : event.key === "End" ? PLANS.length - 1 : null;
          if (next !== null) { event.preventDefault(); setSelected(next); document.getElementById(`tab-${next}`)?.focus(); }
        }}>{item.compact || item.name}{item.compact && <span className="long-name">{item.name.slice(item.compact.length)}</span>}</button>)}
    </div>
    <div className="plan-panel" id="subscription-panel" role="tabpanel" aria-labelledby={`tab-${selected}`} key={plan.file}>
      <p className="plan-description">{plan.description}</p>
      <div className="link-field">
        <Icon name="link" size={17} />
        <input id="subscription-link" aria-label="Subscription URL" value={url} readOnly onFocus={(event) => event.target.select()} spellCheck={false} />
        <div className="mirror-select">
          <label className="sr-only" htmlFor="mirror">Can't reach GitHub? Try a mirror</label>
          <select id="mirror" value={mirror} onChange={(event) => setMirror(Number(event.target.value))}>
            {MIRRORS.map(([name], index) => <option key={name} value={index}>{name}</option>)}
          </select>
          <Icon name="down" size={14} />
        </div>
      </div>
      <div className="actions">
        <CopyButton value={url} className="primary">Copy subscription</CopyButton>
        <a className="button secondary" href={importUrl(plan, url)} title="Requires the app on your device">
          Open in {clash ? "Clash" : "Hiddify"}<Icon name="external" size={16} />
        </a>
        <QR url={url} name={plan.name}/>
      </div>
      <div className="plan-meta">
        <span className="plan-count"><span className={`status-dot ${fresh ? "" : "neutral"}`} />{countLabel}</span>
        <span>{clash ? "YAML" : "Base64"}</span>
      </div>
      {stableEmpty && <p className="inline-notice" role="status">The stable list is empty in this snapshot. Each server needs {stats.stable_runs ?? 6} consecutive HTTPS checks. Gaps over 8 hours reset the count.</p>}
      {mirror === 1 && <p className="inline-notice">jsDelivr may serve a cached version.</p>}
    </div>
  </section>;
}
