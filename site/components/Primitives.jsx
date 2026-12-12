import { useLocale } from "../locale.jsx";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

const paths = {
  chart: <path d="M4 20v-7m8 7V4m8 16V9" strokeWidth="2.5"/>,
  tune: <path d="M3 7h3m4 0h11M3 17h11m4 0h3M6 4v6m12 4v6"/>,
  share: <path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>,
  expand: <path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>,
  shrink: <path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>,
  layers: <path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/> ,
  qr: <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14v3h3v4m4-7v3m0 4h-.1M6.5 6.5h.1m11 0h.1M6.5 17.5h.1" />,
  back: <path d="m15 5-7 7 7 7"/>,
  next: <path d="m9 5 7 7-7 7"/>,
  close: <path d="M5 5l14 14M19 5 5 19"/>,
  download: <path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>,
  star: <path d="m12 2 3.09 6.26 6.91 1-5 4.88L18.18 21 12 17.74 5.82 21 7 14.14 2 9.26l6.91-1Z"/>,
  sort: <path d="M7 3v18m-5-5 5 5 5-5m5 5V3m-5 5 5-5 5 5"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  heart: <path d="M12 21 3.5 12.5a5.6 5.6 0 0 1 8-8L12 5l.5-.5a5.6 5.6 0 0 1 8 8Z"/>,
  bolt: <path d="M14 2 4 14h7l-1 8 10-12h-7z"/>,
  server: <><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h1M7 17.5h1"/></>,
  github: <path fill="currentColor" stroke="none" d="M12 .7a11.55 11.55 0 0 0-3.65 22.5c.58.1.79-.25.79-.56v-2.16c-3.22.7-3.9-1.36-3.9-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.57-.29-5.27-1.28-5.27-5.7 0-1.26.45-2.3 1.2-3.11-.12-.29-.52-1.47.11-3.06 0 0 .98-.31 3.18 1.19a11 11 0 0 1 5.79 0c2.2-1.5 3.17-1.19 3.17-1.19.64 1.59.24 2.77.12 3.06.75.81 1.19 1.85 1.19 3.1 0 4.44-2.71 5.42-5.29 5.71.42.36.79 1.07.79 2.15v3.16c0 .31.21.67.79.56A11.55 11.55 0 0 0 12 .7Z"/>,

  arrow: <><path d="M5 12h14M12 5l7 7-7 7" /></>,
  external: <><path d="M7 17 17 7M7 7h10v10" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" /><path d="m8 12 3 3 5-6" /></>,
  link: <><path d="m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 0) scale(.92 1)" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
  code: <><path d="m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 7a8 8 0 0 1 13-2L20 8M4 16l1.5 3a8 8 0 0 0 13-2" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" /></>,
  moon: <path d="M20.7 13.1A8.5 8.5 0 0 1 10.9 3.3 8.5 8.5 0 1 0 20.7 13.1Z" />,
  system: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
};

export function Icon({ name = "arrow", size = 20, ...props }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.arrow}</svg>;
}

export function Brand() {
  const { t } = useLocale();
  return <a className="brand" href="#" aria-label={t("Free VPN Sub home","Free VPN Sub, на главную")}>
    <img src="./favicon.svg" alt="" width="33" height="33" />
    <span>FreeVPN Sub</span>
  </a>;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* Fall back to a selection copy. */ }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.cssText = "position:fixed;opacity:0;inset:0;pointer-events:none";
  document.body.append(area);
  const focused = document.activeElement;
  try { area.select(); return document.execCommand("copy"); } catch { return false; }
  finally { area.remove(); focused?.focus(); }
}

export function CopyButton({ value, children = "Copy link", className = "", iconOnly = false, label = "Copy server link" }) {
  const { t } = useLocale();
  const [result, setResult] = useState("");
  const timer = useRef(null);
  useEffect(() => { setResult(""); return () => clearTimeout(timer.current); }, [value]);
  const copy = async () => {
    const success = await copyText(value);
    setResult(success ? "Copied" : "Copy failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(""), 2400);
  };
  const message = result === "Copied" ? t("Copied","Готово") : result && t("Copy failed","Ошибка копирования");
  return <button type="button" className={`button ${className} ${result === "Copied" ? "copied" : ""}`} onClick={copy} aria-label={iconOnly ? (message || label) : undefined}>
    <Icon name={result === "Copied" ? "check" : "copy"} size={18} />
    <span className={iconOnly ? "sr-only" : ""} aria-live="polite" aria-atomic="true">{message || children}</span>
  </button>;
}

const themeOptions = t => [["system", "system", t("System","Системная")], ["light", "sun", t("Light","Светлая")], ["dark", "moon", t("Dark","Тёмная")]];

export function ThemeControl({ theme }) {
  const { t } = useLocale();
  const THEME_OPTIONS = themeOptions(t);
  const list = useRef(null);
  const measure = () => {
    const element = list.current;
    const active = element?.querySelector('[aria-checked="true"]');
    if (!element || !active) return;
    element.style.setProperty("--theme-x", `${active.offsetLeft}px`);
    element.style.setProperty("--theme-width", `${active.offsetWidth}px`);
  };
  useLayoutEffect(measure, [theme.preference]);
  useEffect(() => {
    const element = list.current;
    if (!element || !("ResizeObserver" in window)) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const onKeyDown = (event) => {
    const index = THEME_OPTIONS.findIndex(([value]) => value === theme.preference);
    const next = event.key === "ArrowRight" ? (index + 1) % THEME_OPTIONS.length : event.key === "ArrowLeft" ? (index + THEME_OPTIONS.length - 1) % THEME_OPTIONS.length : event.key === "Home" ? 0 : event.key === "End" ? THEME_OPTIONS.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    theme.setPreference(THEME_OPTIONS[next][0]);
    list.current?.querySelectorAll('[role="radio"]')[next]?.focus();
  };
  return <div className="theme-control glass" role="radiogroup" aria-label={t("Theme","Тема")} ref={list} onKeyDown={onKeyDown}><span className="theme-indicator" aria-hidden="true" />{THEME_OPTIONS.map(([value, icon, label]) => <button key={value} type="button" role="radio" title={label} aria-checked={theme.preference === value} tabIndex={theme.preference === value ? 0 : -1} onClick={() => theme.setPreference(value)}><Icon name={icon} size={16} /><span className="sr-only">{label}</span></button>)}</div>;
}
