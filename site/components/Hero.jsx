import React, { useEffect, useMemo, useRef, useState } from "react";
import { age, snapshotState } from "../data.js";
import coordinates from "../coordinates.json";
import { Icon } from "./Primitives.jsx";
import { countryName, Flag } from "./Network.jsx";
import Subscription from "./Subscription.jsx";
import Earth from "./Earth.jsx";

export default function Hero({ network, onExplore, country }) {
  const { stats, now, retry, nodes } = network;
  const freshness = snapshotState(stats.data?.updated, now);
  const fresh = stats.status === "ready" && freshness === "fresh";
  const [picked, setPicked] = useState("");
  const ref = useRef(null);
  const places = useMemo(() => {
    const all = [...new Set(nodes.data.map(node => node.cc))].filter(cc => coordinates[cc]);
    return all.sort((a,b) => countryName(a).localeCompare(countryName(b)));
  }, [nodes.data]);
  useEffect(() => { if (country) setPicked(country); }, [country]);
  const selected = [picked, "NL", "DE", "FR"].find(cc => places.includes(cc)) || places[0];
  const count = nodes.data.filter(node => node.cc === selected).length;
  const step = direction => setPicked(places[(places.indexOf(selected) + direction + places.length) % places.length]);

  useEffect(() => {
    const hero = ref.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    function paint() {
      frame = null;
      const rect = hero.getBoundingClientRect();
      const depth = reduce.matches ? 0 : Math.min(1,Math.max(0,-rect.top / rect.height));
      hero.style.setProperty("--depth",depth);
      const range = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty("--read",reduce.matches || range <= 0 ? 0 : Math.min(1,window.scrollY/range));
    }
    function scroll() { frame ??= requestAnimationFrame(paint); }
    paint();
    window.addEventListener("scroll",scroll,{ passive:true });
    reduce.addEventListener("change",scroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",scroll);
      reduce.removeEventListener("change",scroll);
    };
  }, []);

  let state = age(stats.data?.updated, now);
  if (stats.status === "error") state = stats.data ? "Refresh failed" : "Public data unavailable";
  else if (stats.status === "loading") state = "Checking network…";
  return <div className="hero" ref={ref}>
    <div className="scene">
      <Earth locations={places} country={selected} />
    </div>
    <div className="hero-content width">
      <div className="hero-copy">
        <div className="glass-snapshot">
          <span className={`status-dot ${fresh ? "" : "neutral"}`} />
          <span aria-live="polite">{state}</span>
          <button type="button" aria-label="Refresh network data" title="Refresh network data" onClick={retry} disabled={stats.status === "loading"}><Icon name="refresh" size={14} /></button>
        </div>
        <h1><span className="headline">Free VPN</span> <span>subscription</span></h1>
        <Subscription network={network} />
      </div>
      {selected && <div className="explorer" role="group" aria-label="Browse server locations">
        <button aria-label="Previous country" onClick={() => step(-1)} disabled={places.length < 2}><Icon name="back" /></button>
        <button className="destination" aria-live="polite" onClick={() => onExplore(selected)} title="Filter the server list by country">
          <span key={selected}><Flag code={selected}/>{countryName(selected)} <small>{count}</small></span><Icon name="external" size={16}/>
        </button>
        <button aria-label="Next country" onClick={() => step(1)} disabled={places.length < 2}><Icon name="next" /></button>
      </div>}
    </div>
  </div>;
}
