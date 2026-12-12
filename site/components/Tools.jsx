import React, { useState } from "react";
import { useLocale } from "../locale.jsx";
import { downloadList, viewLink, asText } from "../selection.js";
import Modal from "./Modal.jsx";
import { CopyButton, Icon } from "./Primitives.jsx";

export function ExportList({ rules, matches, dismiss }) {
  const { t } = useLocale();
  const [encoded,setEncoded] = useState(false);
  return <Modal title={t("Export selection","Экспорт подборки")} dismiss={dismiss}>
    <p className="hint">{t("All matching configurations, including hidden rows","Все подходящие конфигурации, включая скрытые строки")} · {matches.length}</p>
    <div className="switcher">
      <button aria-pressed={!encoded} onClick={() => setEncoded(false)}>{t("Plain links","Ссылки")}</button>
      <button aria-pressed={encoded} onClick={() => setEncoded(true)}>Base64</button>
    </div>
    <div className="tool-actions">
      <button className="button filled" onClick={() => downloadList(matches,encoded)}><Icon name="download" size={17}/>{t("Download .txt","Скачать .txt")}</button>
      <CopyButton value={asText(matches,encoded)}>{t("Copy list","Копировать")}</CopyButton>
    </div>
    <p className="hint">{t("The file is a snapshot. Import it only in a compatible client. It will not update automatically.","Файл содержит текущий список для импорта в совместимый клиент. Автообновления нет.")}</p>
    <hr/>
    <h4>{t("Share filters","Поделиться фильтрами")}</h4>
    <p className="hint">{t("This link opens the latest list with these filters and sorting. Favorites and the search text stay private.","Ссылка откроет актуальный список с этими фильтрами и сортировкой. Избранное и текст поиска в ссылку не попадут.")}</p>
    <CopyButton value={viewLink(rules)}>{t("Copy filter link","Скопировать ссылку")}</CopyButton>
  </Modal>;
}

export function Detail({ node, dismiss, favorite, toggle }) {
  const { t, country } = useLocale();
  return <Modal title={country(node.cc)} dismiss={dismiss}>
    <p className="address">{node.addr}</p>
    <dl className="readings">
      <div><dt>{t("Protocol","Протокол")}</dt><dd>{node.proto}</dd></div>
      <div><dt>{t("Latency","Задержка")}</dt><dd>{node.ms == null ? "—" : node.ms + t(" ms"," мс")}</dd></div>
      <div><dt>{t("Speed","Скорость")}</dt><dd>{node.mbps == null ? "—" : node.mbps + t(" Mbps"," Мбит/с")}</dd></div>
      <div><dt>HTTPS</dt><dd>{node.tls ? t("Passed","Пройдено") : t("Not verified","Нет проверки")}</dd></div>
    </dl>
    <div className="tool-actions">
      <CopyButton value={node.url} className="filled">{t("Copy server","Копировать")}</CopyButton>
      <button className="button" aria-pressed={favorite} onClick={toggle}><Icon name="star" size={16} fill={favorite ? "currentColor" : "none"}/>{favorite ? t("Saved","Сохранено") : t("Save","В избранное")}</button>
    </div>
    <p className="hint">{t("Favorites group configurations with the same address and protocol on this device.","Избранное объединяет конфигурации с одинаковым адресом и протоколом на этом устройстве.")}</p>
  </Modal>;
}

export function Refine({ rules, update }) {
  const { t } = useLocale();
  return <div className="refine" id="refine">
    <label>{t("Max latency","Задержка до")}
      <select value={rules.max} onChange={e => update({max:Number(e.target.value)})}>
        {[...new Set([0,50,100,200,300,500,1000,rules.max])].sort((a,b) => a-b).map(n =>
          <option value={n} key={n}>{n ? n+t(" ms"," мс") : t("Any","Любая")}</option>)}
      </select>
    </label>
    <label>{t("Sort by","Сортировка")}
      <select value={rules.sort} onChange={e => update({sort:e.target.value})}>
        <option value="ms">{t("Lowest latency","Задержка ↑")}</option>
        <option value="mbps">{t("Highest speed","Скорость ↓")}</option>
      </select>
    </label>
    <label><input type="checkbox" checked={rules.speed} onChange={e => update({speed:e.target.checked})}/>{t("Measured speed only","С измеренной скоростью")}</label>
    <label><input type="checkbox" checked={rules.unique} onChange={e => update({unique:e.target.checked})}/>{t("One per address and protocol","Один на адрес и протокол")}</label>
  </div>;
}
