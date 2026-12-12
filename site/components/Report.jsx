import { RAW } from "../config.js";
import React, { useState } from "react";
import { timestamp } from "../data.js";
import { useLocale } from "../locale.jsx";
import Modal from "./Modal.jsx";
import { Flag } from "./Network.jsx";
import { Icon } from "./Primitives.jsx";

export default function Report({ network, dismiss }) {
  const { t, country, language } = useLocale();
  const [places,setPlaces] = useState(false);
  const { stats, retry } = network;
  const data = stats.data;
  const total = data?.published_full;
  const group = places ? data?.by_country : data?.by_protocol;
  const rows = group && typeof group === "object" ? Object.entries(group)
    .filter(([name,count]) => (places ? /^[A-Z]{2}$/.test(name) : ["vless","vmess","hysteria2","trojan","ss","tuic"].includes(name))
      && Number.isSafeInteger(count) && count > 0 && count <= total)
    .sort((a,b) => b[1]-a[1]) : [];
  const measured = n => Number.isFinite(n) && n >= 0 ? n.toLocaleString(language) : "—";
  return <Modal title={t("Network report","Отчёт о сети")} dismiss={dismiss} className="report">
    <div className="time-line">
      <span>{data ? new Date(timestamp(data.updated)).toLocaleString(language) : t("No data","Нет данных")} · {stats.source || "—"}</span>
      <button className="icon-button" disabled={stats.status === "loading"} onClick={retry} aria-label={t("Reload report","Обновить отчёт")}><Icon name="refresh" size={17}/></button>
    </div>
    {stats.error && <p role="status">{t("Cannot refresh these figures.","Не удалось обновить отчёт.")}</p>}
    {data && <>
      <dl className="readings">
        {[
          [t("Full network","Вся сеть"),measured(total)],
          [t("Everyday list","Основной список"),measured(data.published)],
          [t("Passed HTTPS","Прошли HTTPS"),measured(data.tls_ok)],
          [t("Sources available","Доступно источников"),measured(data.sources_ok) + " / " + measured(data.sources_total)],
          [t("Median latency, ms","Медианная задержка, мс"),measured(data.median_latency_ms)],
          [t("Median speed, Mbps","Медианная скорость, Мбит/с"),measured(data.median_speed_mbps)],
        ].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="switcher">
        <button aria-pressed={!places} onClick={() => setPlaces(false)}>{t("Protocols","Протоколы")}</button>
        <button aria-pressed={places} onClick={() => setPlaces(true)}>{t("Countries","Страны")}</button>
      </div>
      <p className="hint">{t("Full network · open a row for its TXT list","Вся сеть · нажмите строку для открытия списка TXT")}</p>
      <div className="histogram" key={String(places)}>
        {rows.length ? rows.map(([name,count]) => <div key={name}>
          <a className="group-link" href={RAW + (places ? "by-country/" : "") + name.toLowerCase() + ".txt"} target="_blank" rel="noreferrer">
          <span>{places ? <><Flag code={name}/> {country(name)}</> : name.toUpperCase()}</span>
          <span className="track"><i style={{width:100 * count / total + "%"}}/></span><b>{measured(count)}</b>
          <Icon name="external" size={14}/></a>
        </div>) : <p>{t("No breakdown available","Нет разбивки по группам")}</p>}
      </div>
    </>}
  </Modal>;
}
