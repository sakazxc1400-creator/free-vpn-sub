import React, { useEffect, useRef } from "react";
import { age, snapshotState } from "../data.js";
import land from "../land.json";
import { Icon } from "./Primitives.jsx";
import Subscription from "./Subscription.jsx";

// Natural Earth 1:110m land sampled on latitude rings. Each row gives the
// latitude, number of positions around the ring, and occupied positions.
const rad = Math.PI / 180;
const points = land.flatMap(([lat, count, ...columns]) => columns.map((col) => {
  const phi = (col / count - .5) * 2 * Math.PI;
  const radius = Math.cos(lat * rad);
  return [radius * Math.sin(phi), Math.sin(lat * rad), radius * Math.cos(phi)];
}));

function Globe() {
  const canvas = useRef(null);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const hero = element.closest(".hero");
    let frame, start, turn = 0, target = 0;
    ctx.setTransform(2, 0, 0, 2, 300, 300);
    const paint = (angle) => {
      ctx.clearRect(-150, -150, 300, 300);
      const sin = Math.sin(angle), cos = Math.cos(angle);
      const tilt = 26 * rad, st = Math.sin(tilt), ct = Math.cos(tilt);
      ctx.beginPath();
      for (const [x, y, z] of points) {
        const depth = z * cos + x * sin;
        const facing = depth * ct + y * st;
        if (facing < .025) continue;
        const u = 148 * (x * cos - z * sin);
        const v = 148 * (depth * st - y * ct);
        const r = 1.65 * Math.sqrt(facing);
        ctx.moveTo(u + r, v);
        ctx.arc(u, v, r, 0, 2 * Math.PI);
      }
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.fill();
    };
    const draw = (time) => {
      start ??= time;
      const t = motion.matches ? 1 : Math.min(1, (time - start) / 2800);
      turn += (target - turn) * .095;
      paint((27 + turn - 38 * (1 - t) ** 3) * rad);
      frame = t < 1 || Math.abs(target - turn) > .04 ? requestAnimationFrame(draw) : null;
    };
    const move = (e) => {
      if (motion.matches || e.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      target = 30 * ((e.clientX - rect.left) / rect.width - .5);
      frame ??= requestAnimationFrame(draw);
    };
    const reset = () => {
      target = 0;
      if (motion.matches) { cancelAnimationFrame(frame); frame = null; turn = 0; paint(27 * rad); }
      else frame ??= requestAnimationFrame(draw);
    };
    reset();
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
    };
  }, []);
  return <div className="art" aria-hidden="true">
    <div className="bloom" />
    <svg className="orbits back" viewBox="0 0 480 380">
      <g transform="rotate(-23 240 190)">
        <ellipse cx="240" cy="190" rx="232" ry="66" />
        <ellipse cx="240" cy="190" rx="217" ry="63" />
      </g>
      <ellipse cx="240" cy="190" rx="221" ry="78" transform="rotate(32 240 190)" />
      <circle cx="240" cy="190" r="172" strokeDasharray="1 7" />
    </svg>
    <div className="planet">
      <svg viewBox="-150 -150 300 300" className="grid-lines">
        {[-75,-50,-25,0,25,50,75].map((deg) => <ellipse key={deg} rx={149*Math.cos(deg*rad)} ry="149" />)}
        {[-105,-70,-35,0,35,70,105].map((y) => <path key={y} d={`M-150 ${y}q150 52 300 0`} />)}
      </svg>
      <canvas ref={canvas} width="600" height="600" />
    </div>
    <svg className="orbits front" viewBox="0 0 480 380">
      <defs>
        <linearGradient id="arc-light"><stop stopColor="#92cbff"/><stop offset=".23" stopColor="white"/><stop offset=".76" stopColor="white"/><stop offset="1" stopColor="#b29aff"/></linearGradient>
        <radialGradient id="pearl" cx=".28" cy=".2" r=".86"><stop stopColor="white"/><stop offset=".32" stopColor="#c6efff"/><stop offset=".7" stopColor="#7091ff"/><stop offset="1" stopColor="#4158f0"/></radialGradient>
      </defs>
      <g transform="rotate(-23 240 190)">
        <path d="M8 190a232 66 0 0 0 464 0" stroke="url(#arc-light)" strokeWidth="2.6"/>
        <path d="M23 190a217 63 0 0 0 434 0" opacity=".65"/>
        <circle cx="63" cy="233" r="8" fill="url(#pearl)" />
        <circle cx="438" cy="156" r="5" fill="white"/>
        <path className="tracer" pathLength="100" d="M8 190a232 66 0 0 0 464 0" />
      </g>
      <g transform="rotate(32 240 190)">
        <path d="M19 190a221 78 0 0 0 442 0" opacity=".86" strokeWidth="1.5" />
        <circle cx="411" cy="239.4" r="6" fill="url(#pearl)"/>
      </g>
      <g fill="white" stroke="none">
        <path d="M89 66q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M407 235q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8" />
        <circle cx="361" cy="47" r="3"/><circle cx="52" cy="193" r="2"/><circle cx="138" cy="329" r="2.4"/>
      </g>
    </svg>
  </div>;
}

export default function Hero({ network }) {
  const { stats, now, retry } = network;
  const freshness = snapshotState(stats.data?.updated, now);
  const fresh = stats.status === "ready" && freshness === "fresh";
  let state = age(stats.data?.updated, now);
  if (stats.status === "error") state = stats.data ? "Refresh failed" : "Public data unavailable";
  else if (stats.status === "loading") state = "Checking network…";
  else if (freshness === "stale") state = <><span className="age-prefix">Older snapshot · </span>{state}</>;
  return <div className="hero">
    <svg className="waves" viewBox="0 0 680 400" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="silk" x1="0" x2="1">
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".84" />
          <stop offset="1" stopColor="#f8faff" />
        </linearGradient>
      </defs>
      {Array.from({ length: 19 }, (_, i) => <path key={i} stroke="url(#silk)"
        opacity={.85 - i * .035} strokeWidth={i === 0 ? 1.8 : .9}
        d={`M0 ${344 + i * 6} C180 ${365 - i * 7} 290 ${135 + i * 12} 460 ${206 + i * 6} S610 ${320 - i * 3} 690 ${132 - i * 6}`} />)}
    </svg>
    <Globe />
    <div className="hero-copy">
      <div className="glass-snapshot">
        <span className={`status-dot ${fresh ? "" : "neutral"}`} />
        <span aria-live="polite">{state}</span>
        <button type="button" aria-label="Refresh network data" title="Refresh network data" onClick={retry} disabled={stats.status === "loading"}><Icon name="refresh" size={14} /></button>
      </div>
      <h1>Free VPN <span>subscription</span></h1>
      <Subscription network={network} />
    </div>
  </div>;
}
