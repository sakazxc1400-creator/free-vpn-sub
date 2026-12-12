import { useLocale } from "../locale.jsx";
import Modal from "./Modal.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { age, snapshotState } from "../data.js";
import coordinates from "../coordinates.json";
import { Icon } from "./Primitives.jsx";
import { Flag } from "./Network.jsx";
import Subscription from "./Subscription.jsx";
import Earth from "./Earth.jsx";

function Picker({ nodes, places, selected, pick, dismiss }) {
  const { t, country } = useLocale();
  const [query,setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const choices = places.filter(cc => (cc+" "+country(cc)).toLowerCase().includes(q));
  return <Modal title={t("Choose a country","Выберите страну")} dismiss={dismiss} className="picker">
    <label className="search-field">
      <Icon name="search" size={18}/><input data-autofocus aria-label={t("Search countries","Поиск страны")} placeholder={t("Country or code","Страна или код")} value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && choices[0]) pick(choices[0]); }}/>
    </label>
    <p className="hint">{t("Everyday servers · best latency","Основной список · минимальная задержка")}</p>
    <div className="picker-list">
      {choices.map(cc => {
        const list = nodes.filter(n => n.cc === cc);
        const best = Math.min(...list.map(n => n.ms ?? Infinity));
        return <button key={cc} onClick={() => pick(cc)} aria-pressed={selected === cc}>
          <Flag code={cc}/>{country(cc)} <small>{list.length}</small>
          <span>{Number.isFinite(best) ? best + t(" ms"," мс") : "—"}</span>
          <Icon name={selected === cc ? "check" : "next"} size={15}/>
        </button>;
      })}
      {!choices.length && <p>{t("No matching countries","Страны не найдены")}</p>}
    </div>
  </Modal>;
}

export default function Hero({ network, onExplore, country, picker, setPicker }) {
  const { t, ru, country:countryName, language } = useLocale();
  const [wide,setWide] = useState(false);
  const touch = useRef(null);
  const { stats, now, retry, nodes } = network;
  const freshness = snapshotState(stats.data?.updated, now);
  const fresh = stats.status === "ready" && freshness === "fresh";
  const [picked, setPicked] = useState("");
  const ref = useRef(null);
  const places = useMemo(() => {
    const all = [...new Set(nodes.data.map(node => node.cc))].filter(cc => coordinates[cc]);
    return all.sort((a,b) => countryName(a).localeCompare(countryName(b),language));
  }, [nodes.data,countryName,language]);
  useEffect(() => { if (country) setPicked(country); }, [country]);
  const selected = [picked, "NL", "DE", "FR"].find(cc => places.includes(cc)) || places[0];
  const count = nodes.data.filter(node => node.cc === selected).length;
  function swipe(event) {
    const start = touch.current;
    if (!start || !places.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)*1.5) step(dx < 0 ? 1 : -1);
  }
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

  let state = age(stats.data?.updated, now, ru);
  if (stats.status === "error") state = stats.data ? t("Refresh failed","Ошибка обновления") : t("Public data unavailable","Данные недоступны");
  else if (stats.status === "loading") state = t("Checking network…","Загрузка…");
  return <div className={"hero" + (wide ? " globe-view" : "")} ref={ref}>
    <div className="scene">
      <Earth locations={places} country={selected} wide={wide} />
    </div>
    <div className="hero-content width">
      <div className="hero-copy">
        <div className="glass-snapshot">
          <span className={`status-dot ${fresh ? "" : "neutral"}`} />
          <span aria-live="polite">{state}</span>
          <button type="button" aria-label={t("Refresh network data","Обновить данные")} title={t("Refresh network data","Обновить данные")} onClick={retry} disabled={stats.status === "loading"}><Icon name="refresh" size={14} /></button>
        </div>
        <h1>{ru ? <><span className="headline">Бесплатный</span> <span>VPN</span></> : <><span className="headline">Free VPN</span> <span>subscription</span></>}</h1>
      </div>
      <div className="viewport" onTouchStart={e => { touch.current = e.touches[0]; }} onTouchEnd={swipe}>
        {selected && <div className="explorer" role="group" aria-label={t("Browse server locations","Страны серверов")}>
          <button aria-label={t("Previous country","Предыдущая страна")} onClick={() => step(-1)} disabled={places.length < 2}><Icon name="back" /></button>
          <button className="destination" aria-live="polite" onClick={() => onExplore(selected)} title={t("Filter the server list by country","Показать серверы страны")}>
            <span key={selected}><Flag code={selected}/>{countryName(selected)} <small>{count}</small></span><Icon name="external" size={16}/>
          </button>
          <button aria-label={t("Next country","Следующая страна")} onClick={() => step(1)} disabled={places.length < 2}><Icon name="next" /></button>
        </div>}
        <div className="map-tools">
          <button className="map-button" onClick={() => setPicker(true)} title={t("Choose a country","Выбрать страну")} disabled={!selected}><Icon name="globe" size={20}/></button>
          <button className="map-button" onClick={() => setWide(!wide)} aria-pressed={wide} title={t("Globe view","Вид из космоса")}><Icon name={wide ? "shrink" : "expand"} size={18}/></button>
        </div>
      </div>
      <Subscription network={network} />
    </div>
    {picker && <Picker nodes={nodes.data} places={places} selected={selected}
      pick={cc => { setPicked(cc); setPicker(false); ref.current.scrollIntoView(); }} dismiss={() => setPicker(false)}/>}
  </div>;
}
