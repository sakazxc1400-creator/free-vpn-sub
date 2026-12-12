import React, { useEffect, useMemo, useRef, useState } from "react";
import { RAW } from "../config.js";
import { snapshotState } from "../data.js";
import { CopyButton, Icon } from "./Primitives.jsx";
import { useCountUp } from "../hooks/useEffects.js";

const regions = new Intl.DisplayNames(["en"], { type: "region" });
const number = value => Number.isFinite(value) ? value.toLocaleString("en-US") : "—";
export const countryName = code => /^[A-Z]{2}$/.test(code || "") && code !== "XX" ? regions.of(code) : "Unknown location";

export function Flag({ code }) {
  if (!code || code === "XX") return <Icon name="globe" />;
  return <span className="flag" aria-hidden="true">{Array.from(code, c => String.fromCodePoint(c.charCodeAt(0) + 127397)).join("")}</span>;
}

function Metric({ label, value, unit }) {
  const animated = useCountUp(value, 680);
  return <div><dt>{label}</dt><dd className="stat-value">{number(animated)}{unit && animated != null && <small>{unit}</small>}</dd></div>;
}

function Notices({ network }) {
  const { stats, nodes, now, retry, consistent } = network;
  const failed = stats.error || nodes.error;
  const state = snapshotState(stats.data?.updated, now);
  return <>
    {failed && <div className="error-banner" role="status">
      <strong>{stats.error && nodes.error ? "Live data is taking a break." : "Some network data is unavailable."}</strong>
      <button className="text-link" onClick={retry}><Icon name="refresh" size={16}/>Retry</button>
    </div>}
    {stats.status === "ready" && nodes.status === "ready" && !consistent && <p className="inline-notice" role="status">Stats and nodes came from different mirrors. Their update times may differ.</p>}
    {state === "stale" && <p className="inline-notice" role="status">This snapshot is older than 8 hours. Some servers may be offline.</p>}
    {state === "future" && <p className="inline-notice" role="status">This snapshot has a future timestamp. Its freshness cannot be verified.</p>}
  </>;
}

// A favorite is an endpoint, not a stored copy of a server's credentials.
const endpoint = node => [node.proto, node.addr].join("|");
function useFavorites() {
  const [saved, setSaved] = useState(() => {
    try {
      const keys = JSON.parse(localStorage.getItem("fvps-endpoints") || "[]");
      if (Array.isArray(keys)) return new Set(keys);
    } catch { /* Private browsing can disable storage. */ }
    return new Set();
  });
  const toggle = key => {
    const next = new Set(saved);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSaved(next);
    try { localStorage.setItem("fvps-endpoints",JSON.stringify([...next])); } catch { /* Memory only. */ }
  };
  return [saved,toggle];
}

function Server({ node, favorite, toggle, index }) {
  const label = countryName(node.cc) + " " + node.proto;
  return <tr className="server-row" style={{ "--order": index % 6 }}>
    <td><div className="location-cell">
      <Flag code={node.cc} />
      <div><strong>{countryName(node.cc)}</strong><span className="server-address" title={node.addr}>{node.addr}</span></div>
    </div></td>
    <td><span className="protocol-tag">{node.proto}</span></td>
    <td><span className="latency">{number(node.ms)}{node.ms !== null && <small> ms</small>}</span>
      {node.ms !== null && <span className="meter" aria-hidden="true"><i style={{ "--score": 1 / (1 + node.ms/90) }}/></span>}
    </td>
    <td className="wide">{number(node.mbps)}{node.mbps != null && <small> Mbps</small>}</td>
    <td className="wide">{node.tls ? <span className="passed"><Icon name="check" size={16}/> Passed</span> : "Not verified"}</td>
    <td><div className="row-tools">
      <button className="icon-button" aria-label={`Favorite ${label} endpoint`} title="Favorite this address and protocol" aria-pressed={favorite} onClick={toggle}>
        <Icon name="star" size={17} fill={favorite ? "currentColor" : "none"}/>
      </button>
      <CopyButton value={node.url} className="icon-button" iconOnly label={`Copy ${label} server`} />
    </div></td>
  </tr>;
}

export default function Network({ network, location, onCountry }) {
  const { stats, nodes } = network;
  const data = stats.data;
  const [search, setSearch] = useState("");
  const [protocol, setProtocol] = useState("");
  const [limit, setLimit] = useState(6);
  const [favorites, toggle] = useFavorites();
  const [onlySaved, setOnlySaved] = useState(false);
  const [sort, setSort] = useState("ms");
  const input = useRef(null);
  const cc = location.code;
  const countries = useMemo(() => [...new Set(nodes.data.map(n => n.cc).filter(Boolean))].sort((a,b) => countryName(a).localeCompare(countryName(b))), [nodes.data]);
  const protocols = useMemo(() => [...new Set(nodes.data.map(n => n.proto))].sort(), [nodes.data]);
  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return nodes.data.filter(n => (!cc || n.cc === cc) && (!protocol || n.proto === protocol)
      && (!onlySaved || favorites.has(endpoint(n)))
      && [n.cc,countryName(n.cc),n.proto,n.addr].join(" ").toLowerCase().includes(query))
      .sort((a,b) => sort === "mbps" ? (b.mbps ?? -1) - (a.mbps ?? -1) : (a.ms ?? Infinity) - (b.ms ?? Infinity));
  }, [nodes.data, search, cc, protocol, onlySaved, favorites, sort]);
  useEffect(() => {
    if (location.explore) { setSearch(""); setProtocol(""); setOnlySaved(false); }
    setLimit(6);
  }, [location]);
  useEffect(() => {
    const focusSearch = e => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);
  const loading = nodes.status === "loading" && !nodes.data.length;
  const reset = () => { setSearch(""); setOnlySaved(false); onCountry(""); setProtocol(""); setLimit(6); };
  return <section id="network" className="width" aria-labelledby="network-title">
    <dl className="metrics" data-reveal>
      <Metric value={data?.published_full} label="Total servers"/>
      <Metric value={data?.countries} label="Countries"/>
      <Metric value={data?.best_latency_ms} label="Best latency" unit="ms"/>
      <Metric value={data?.stable} label="Stable servers"/>
    </dl>
    <Notices network={network} />
    <div className="table-toolbar">
      <h2 id="network-title">Everyday servers <span aria-live="polite">{!loading && !nodes.error && matches.length}</span></h2>
      <div className="filters">
        <label className="search-field"><Icon name="search" size={16}/><span className="sr-only">Search servers</span>
          <input ref={input} type="search" placeholder="Search" value={search} onChange={e => { setSearch(e.target.value); setLimit(6); }}/><kbd>/</kbd>
        </label>
        <select aria-label="Filter by country" value={cc} onChange={e => onCountry(e.target.value)}>
          <option value="">All countries</option>
          {cc && !countries.includes(cc) && <option value={cc}>{countryName(cc)}</option>}
          {countries.map(c => <option key={c} value={c}>{countryName(c)}</option>)}
        </select>
        <select aria-label="Filter by protocol" value={protocol} onChange={e => { setProtocol(e.target.value); setLimit(6); }}>
          <option value="">All protocols</option>
          {protocol && !protocols.includes(protocol) && <option value={protocol}>{protocol}</option>}
          {protocols.map(p => <option key={p}>{p}</option>)}
        </select>
        <button className="icon-button" aria-label="Favorites only" title="Favorites only" aria-pressed={onlySaved} onClick={() => {setOnlySaved(!onlySaved); setLimit(6);}}>
          <Icon name="star" size={18} fill={onlySaved ? "currentColor" : "none"}/>
        </button>
      </div>
    </div>
    <table><caption className="sr-only">Everyday subscription servers</caption>
      <thead><tr>
        <th scope="col">Location</th><th scope="col">Protocol</th>
        <th scope="col" aria-sort={sort === "ms" ? "ascending" : "none"}>
          <button onClick={() => setSort("ms")}>Latency <Icon name="down" size={14}/></button>
        </th>
        <th className="wide" scope="col" aria-sort={sort === "mbps" ? "descending" : "none"}>
          <button onClick={() => setSort("mbps")}>Speed <Icon name="down" size={14}/></button>
        </th>
        <th scope="col" className="wide">HTTPS</th><th scope="col"><span className="sr-only">Save or copy a server</span></th>
      </tr></thead>
      <tbody key={sort}>
        {loading ? <tr><td colSpan={6}>Loading servers…</td></tr> : matches.slice(0,limit).map((node,i) =>
          <Server key={node.url} node={node} index={i} favorite={favorites.has(endpoint(node))} toggle={() => toggle(endpoint(node))} />)}
      </tbody>
    </table>
    {!loading && !matches.length && <div className="empty-state">
      <h3>{nodes.error ? "Server list unavailable" : "No servers found"}</h3>
      <p>{nodes.error ? "You can still copy a subscription link." : onlySaved ? "Star a server to save its address and protocol in this browser." : "Try another location or protocol."}</p>
      <button className="text-link" onClick={nodes.error ? network.retry : reset}>{nodes.error ? "Retry loading" : "Reset filters"}</button>
    </div>}
    <div className="table-footer">
      <span>{stats.source && network.consistent ? `Data from ${stats.source}` : `Stats: ${stats.source || "unavailable"} · Nodes: ${nodes.source || "unavailable"}`}</span>
      {matches.length > limit ? <button className="text-link" onClick={() => setLimit(limit + 12)}>Show more servers <Icon name="down" size={16}/></button> :
        <a className="text-link" href={RAW + "all-full.txt"} target="_blank" rel="noreferrer">View full list <Icon name="external" size={15}/></a>}
    </div>
    <p className="measurement">Latency and speed are measured from the test runner. Your connection may differ.</p>
  </section>;
}
