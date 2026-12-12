import { useLocale } from "../locale.jsx";
import React, { useState } from "react";
import { CopyButton, Icon } from "./Primitives.jsx";
import { DONATION_URL, GITHUB, TON, PROTOCOLS } from "../config.js";

const stepsFor = t => [
  [t("Install a client","Установите приложение"), t(<>Choose <a href="https://github.com/hiddify/hiddify-app/releases">Hiddify</a>, v2rayNG or a Mihomo client for Clash YAML.</>,<>Выберите <a href="https://github.com/hiddify/hiddify-app/releases">Hiddify</a>, v2rayNG или клиент Mihomo для Clash YAML.</>)],
  [t("Add your subscription","Добавьте подписку"), t(<><a href="#connect">Copy the link</a> and add it as a new profile from a URL. For a second device, scan the QR code in your app.</>,<><a href="#connect">Скопируйте ссылку</a> и добавьте профиль по URL. На другом устройстве отсканируйте QR-код в приложении.</>)],
  [t("Select a location","Выберите страну"), t("Refresh the profile in your app. Choose a server from the list and connect. Return to the app to disconnect.","Обновите профиль в приложении, выберите сервер и подключитесь. Отключить VPN можно в том же приложении.")],
];

export function Guide() {
  const { t, country } = useLocale();
  const steps = stepsFor(t);
  const [active, setActive] = useState(0);
  return <section id="how-it-works" className="width guide" aria-labelledby="guide-title" data-reveal>
    <div>
      <h2 id="guide-title">{t("Setup guide","Как подключиться")}</h2>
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
          <strong>{[t("VPN client","VPN-клиент"),t("New profile","Новый профиль"),t("Locations","Страны")][active]}</strong>
          {active === 0 && <span className="demo-button">{t("Install","Установить")}</span>}
          {active === 1 && <><span className="demo-url">https://raw.github…</span><span className="demo-button">{t("Import","Импорт")}</span></>}
          {active === 2 && ["NL","DE","JP"].map(country).map((name,i) => <div className="demo-line" key={name}>{name}{!i && <Icon name="check" size={16}/>}</div>)}
        </div>
      </div>
    </div>
  </section>;
}

export function Principles() {
  const { t } = useLocale();
  return <aside className="principles-grid" data-reveal>
    <Icon name="shield" size={19} />
    <p>{t("These servers are run by third parties. HTTPS checks test connectivity. Avoid using public proxies for sensitive accounts.","Серверами управляют третьи лица. Проверка HTTPS подтверждает доступность. Не используйте публичные серверы для входа в важные аккаунты.")} <a href={GITHUB + "#readme"}>{t("Learn more","Подробнее")}</a></p>
  </aside>;
}

export function Support() {
  const { t } = useLocale();
  return <details className="support">
    <summary><Icon name="heart" size={17} />{t("Support the project","Поддержать проект")}<Icon name="down" size={15}/></summary>
    <div className="support-body">
      <img src="./assets/ton-qr.png" alt="TON donation wallet QR code" width="100" height="100" loading="lazy" />
      <div><code>{TON}</code>
        <div className="actions"><CopyButton className="secondary" value={TON}>{t("Copy TON address","Скопировать адрес TON")}</CopyButton>
        <a href={DONATION_URL}>DonationAlerts <Icon name="external" size={15} /></a></div>
      </div>
    </div>
  </details>;
}

export function Footer() {
  const { t } = useLocale();
  return <footer className="width"><a className="home" href="#">FreeVPN Sub ↑</a><a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">{t("Earth imagery by NASA","Снимки Земли от NASA")}</a><a href={GITHUB}>GitHub</a><a href={GITHUB + "/blob/main/LICENSE"}>{t("MIT License","Лицензия MIT")}</a><a href={GITHUB + "/issues"}>{t("Feedback","Обратная связь")}</a></footer>;
}
