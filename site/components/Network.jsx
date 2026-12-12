import { useLocale } from "../locale.jsx";
import { defaults, endpoint, readSelection, selectNodes } from "../selection.js";
import { Detail, ExportList, Refine } from "./Tools.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { RAW } from "../config.js";
import { snapshotState } from "../data.js";
import { CopyButton, Icon } from "./Primitives.jsx";
import { useCountUp } from "../hooks/useEffects.js";

const number = value => Number.isFinite(value) ? value.toLocaleString("en-US") : "—";

export function Flag({ code }) {
  if (!code || code === "XX") return <Icon name="globe" />;
  return <span className="flag" aria-hidden="true">{Array.from(code, c => String.fromCodePoint(c.charCodeAt(0) + 127397)).join("")}</span>;
}

function Metric({ label, value, unit }) {
  const animated = useCountUp(value, 680);
  return <div><dt>{label}</dt><dd className="stat-value">{number(animated)}{unit && animated != null && <small>{unit}</small>}</dd></div>;
}

function Notices({ network }) {
  const { t } = useLocale();
  const { stats, nodes, now, retry, consistent } = network;
  const failed = stats.error || nodes.error;
  const state = snapshotState(stats.data?.updated, now);
  return <>
    {failed && <div className="error-banner" role="status">
      <strong>{stats.error && nodes.error ? t("Live data is taking a break.","Данные временно недоступны.") : t("Some network data is unavailable.","Часть данных недоступна.")}</strong>
      <button className="text-link" onClick={retry}><Icon name="refresh" size={16}/>{t("Retry","Повторить")}</button>
    </div>}
    {stats.status === "ready" && nodes.status === "ready" && !consistent && <p className="inline-notice" role="status">{t("Stats and nodes came from different mirrors. Their update times may differ.","Статистика и серверы загружены с разных зеркал. Время обновления может отличаться.")}</p>}
    {state === "stale" && <p className="inline-notice" role="status">{t("This snapshot is older than 8 hours. Some servers may be offline.","Данные старше 8 часов. Часть серверов может быть недоступна.")}</p>}
    {state === "future" && <p className="inline-notice" role="status">{t("This snapshot has a future timestamp. Its freshness cannot be verified.","Дата обновления в будущем. Актуальность данных неизвестна.")}</p>}
  </>;
}

// A favorite is an endpoint, not a stored copy of a server's credentials.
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

function Server({ node, favorite, toggle, index, details }) {
  const { t, country:countryName } = useLocale();
  const label = countryName(node.cc) + " " + node.proto;
  return <tr className="server-row" style={{ "--order": index % 6 }}>
    <td><button className="location-cell" onClick={details} title={t("Server details","Подробности")} aria-label={t("Details for ","Подробнее — ") + label + ", " + node.addr}>
      <Flag code={node.cc} />
      <span className="address-label"><strong>{countryName(node.cc)}</strong><span className="server-address" title={node.addr}>{node.addr}</span></span>
    </button></td>
    <td><span className="protocol-tag">{node.proto}</span></td>
    <td><span className="latency">{number(node.ms)}{node.ms !== null && <small>{t(" ms"," мс")}</small>}</span>
      {node.ms !== null && <span className="meter" aria-hidden="true"><i style={{ "--score": 1 / (1 + node.ms/90) }}/></span>}
    </td>
    <td className="wide">{number(node.mbps)}{node.mbps != null && <small>{t(" Mbps"," Мбит/с")}</small>}</td>
    <td className="wide">{node.tls ? <span className="passed"><Icon name="check" size={16}/> {t("Passed","Да")}</span> : t("Not verified","Нет")}</td>
    <td><div className="row-tools">
      <button className="icon-button" aria-label={t(`Favorite ${label} endpoint`,`Избранное — ${label}`)} title={t("Favorite this address and protocol","Сохранить адрес и протокол")} aria-pressed={favorite} onClick={toggle}>
        <Icon name="star" size={17} fill={favorite ? "currentColor" : "none"}/>
      </button>
      <CopyButton value={node.url} className="icon-button" iconOnly label={t(`Copy ${label} server`,`Скопировать ${label}`)} />
    </div></td>
  </tr>;
}

export default function Network({ network, location, onCountry, showReport }) {
  const { stats, nodes } = network;
  const { t, country, language } = useLocale();
  const data = stats.data;
  const [filters,setFilters] = useState(() => ({...readSelection(),search:"",onlySaved:false}));
  const [advanced,setAdvanced] = useState(() => Boolean(filters.max || filters.speed || filters.unique || filters.sort !== "ms"));
  const [modal,setModal] = useState(null);
  const [limit,setLimit] = useState(6);
  const [favorites,toggle] = useFavorites();
  const input = useRef(null);
  const cc = location.code;
  const rules = useMemo(() => ({ ...filters, code:cc }),[filters,cc]);
  const { search, protocol, onlySaved, sort } = rules;
  const countries = useMemo(() => [...new Set(nodes.data.map(n => n.cc).filter(Boolean))]
    .sort((a,b) => country(a).localeCompare(country(b),language)), [nodes.data,country,language]);
  const protocols = useMemo(() => [...new Set(nodes.data.map(n => n.proto))].sort(), [nodes.data]);
  const matches = useMemo(() => selectNodes(nodes.data,rules,favorites,country),[nodes.data,rules,favorites,country]);
  const update = patch => { setFilters(prev => ({...prev,...patch})); setLimit(6); };
  const clear = () => { setFilters({...defaults,search:"",onlySaved:false}); setLimit(6); };
  const reset = () => { clear(); onCountry(""); };
  useEffect(() => {
    if (location.explore) clear();
    setLimit(6);
  },[location]);
  useEffect(() => {
    const focusSearch = e => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown",focusSearch);
    return () => document.removeEventListener("keydown",focusSearch);
  },[]);
  const loading = nodes.status === "loading" && !nodes.data.length;
  const active = rules.max || rules.speed || rules.unique || sort !== "ms";
  const detail = modal && nodes.data.find(n => n.url === modal);
  const dismiss = () => setModal(null);
  return <section id="network" className="width" aria-labelledby="network-title">
    <div className="summary-bar">
      <dl className="metrics" data-reveal>
        <Metric value={data?.published_full} label={t("Full network","Вся сеть")}/>
        <Metric value={data?.countries} label={t("Countries","Страны")}/>
        <Metric value={data?.best_latency_ms} label={t("Best latency","Мин. задержка")} unit={t("ms","мс")}/>
        <Metric value={data?.stable} label={t("Stable servers","Стабильные")}/>
      </dl>
      <button className="report-link" onClick={showReport}><Icon name="chart" size={17}/>{t("View report","Отчёт о сети")}<Icon name="next" size={14}/></button>
    </div>
    <Notices network={network}/>
    <div className="table-toolbar">
      <h2 id="network-title">{t("Everyday servers","Основной список")} <span aria-live="polite">{!loading && !nodes.error && matches.length}</span></h2>
      <button className="report-link" disabled={!matches.length} onClick={() => setModal("export")}><Icon name="download" size={16}/>{t("Export","Экспорт")}</button>
    </div>
    <div className="filters">
      <label className="search-field"><Icon name="search" size={16}/><span className="sr-only">{t("Search servers","Поиск серверов")}</span>
        <input ref={input} type="search" placeholder={t("Country, address or protocol","Страна, адрес или протокол")} value={search} onChange={e => update({search:e.target.value})}/><kbd>/</kbd>
      </label>
      <select aria-label={t("Filter by country","Фильтр по стране")} value={cc} onChange={e => onCountry(e.target.value)}>
        <option value="">{t("All countries","Все страны")}</option>
        {cc && !countries.includes(cc) && <option value={cc}>{country(cc)}</option>}
        {countries.map(c => <option key={c} value={c}>{country(c)}</option>)}
      </select>
      <select aria-label={t("Filter by protocol","Фильтр по протоколу")} value={protocol} onChange={e => update({protocol:e.target.value})}>
        <option value="">{t("All protocols","Все протоколы")}</option>
        {protocol && !protocols.includes(protocol) && <option value={protocol}>{protocol}</option>}
        {protocols.map(p => <option key={p}>{p}</option>)}
      </select>
      <button className="icon-button" aria-label={t("Favorites only","Только избранное")} title={t("Favorites only","Только избранное")} aria-pressed={onlySaved} onClick={() => update({onlySaved:!onlySaved})}>
        <Icon name="star" size={18} fill={onlySaved ? "currentColor" : "none"}/>
      </button>
      <button className="icon-button more-filters" aria-label={t("More filters","Ещё фильтры")} title={t("More filters","Ещё фильтры")} aria-expanded={advanced} data-active={!!active} onClick={() => setAdvanced(!advanced)}><Icon name="tune" size={19}/></button>
    </div>
    {advanced && <Refine rules={rules} update={update}/>}
    {!!(active || search || cc || protocol || onlySaved) && matches.length > 0 && <button className="text-link reset" onClick={reset}><Icon name="close" size={14}/>{t("Reset filters","Сбросить фильтры")}</button>}
    <table><caption className="sr-only">{t("Everyday subscription servers","Серверы основной подписки")}</caption>
      <thead><tr>
        <th scope="col">{t("Location","Страна")}</th><th scope="col">{t("Protocol","Протокол")}</th>
        <th scope="col" aria-sort={sort === "ms" ? "ascending" : "none"}>
          <button onClick={() => update({sort:"ms"})}>{t("Latency","Пинг")} <Icon name="down" size={14}/></button>
        </th>
        <th className="wide" scope="col" aria-sort={sort === "mbps" ? "descending" : "none"}>
          <button onClick={() => update({sort:"mbps"})}>{t("Speed","Скорость")} <Icon name="down" size={14}/></button>
        </th>
        <th scope="col" className="wide">HTTPS</th><th scope="col"><span className="sr-only">{t("Save or copy a server","Сохранить или скопировать сервер")}</span></th>
      </tr></thead>
      <tbody key={sort}>
        {loading ? <tr><td colSpan={6}>{t("Loading servers…","Загрузка…")}</td></tr> : matches.slice(0,limit).map((node,i) =>
          <Server key={node.url} node={node} index={i} favorite={favorites.has(endpoint(node))} toggle={() => toggle(endpoint(node))} details={() => setModal(node.url)}/>)}
      </tbody>
    </table>
    {!loading && !matches.length && <div className="empty-state">
      <h3>{nodes.error ? t("Server list unavailable","Список недоступен") : t("No servers found","Серверы не найдены")}</h3>
      <p>{nodes.error ? t("You can still copy a subscription link.","Ссылку на подписку можно скопировать.") : onlySaved ? t("Star a server to save its address and protocol in this browser.","Нажмите звезду для сохранения адреса и протокола в браузере.") : t("Try another location or protocol.","Выберите другую страну или протокол.")}</p>
      <button className="text-link" onClick={nodes.error ? network.retry : reset}>{nodes.error ? t("Retry loading","Повторить загрузку") : t("Reset filters","Сбросить фильтры")}</button>
    </div>}
    <div className="table-footer">
      <span>{stats.source && network.consistent ? t("Data from ","Данные — ") + stats.source : t("Stats / nodes","Статистика / серверы") + " · " + (stats.source || "—") + " / " + (nodes.source || "—")}</span>
      {matches.length > limit ? <button className="text-link" onClick={() => setLimit(limit + 12)}>{t("Show more servers","Показать ещё")} <Icon name="down" size={16}/></button> :
        <a className="text-link" href={RAW + "all-full.txt"} target="_blank" rel="noreferrer">{t("View full list","Полный список")} <Icon name="external" size={15}/></a>}
    </div>
    <p className="measurement">{t("Latency and speed are measured from the test runner. Your connection may differ.","Скорость и задержка измерены на сервере проверки. У вас они могут отличаться.")}</p>
    {modal === "export" && !!matches.length && <ExportList matches={matches} rules={rules} dismiss={dismiss}/>}
    {detail && <Detail node={detail} dismiss={dismiss} favorite={favorites.has(endpoint(detail))} toggle={() => toggle(endpoint(detail))}/>}
  </section>;
}
