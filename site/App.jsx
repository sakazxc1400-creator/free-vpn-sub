import { readSelection } from "./selection.js";
import { LocaleProvider, useLocale } from "./locale.jsx";
import Report from "./components/Report.jsx";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import useNetwork from "./hooks/useNetwork.js";
import useTheme from "./hooks/useTheme.js";
import { useReveal } from "./hooks/useEffects.js";
import { Brand, ThemeControl, Icon } from "./components/Primitives.jsx";
import Hero from "./components/Hero.jsx";
import Network from "./components/Network.jsx";
import { Footer, Guide, Principles, Support } from "./components/Sections.jsx";
import { GITHUB } from "./config.js";
import "./styles.css";

function App() {
  const network = useNetwork();
  const { t, ru, switchLanguage } = useLocale();
  const [report,setReport] = useState(false);
  const [picker,setPicker] = useState(false);
  useEffect(() => {
    const keys = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!document.querySelector("dialog[open]")) setPicker(true);
      }
    };
    document.addEventListener("keydown",keys);
    return () => document.removeEventListener("keydown",keys);
  }, []);
  const theme = useTheme();
  const page = useRef(null);
  const [location, setLocation] = useState(() => ({ code:readSelection().code }));
  useEffect(() => {
    if (window.location.hash === "#network") document.getElementById("network").scrollIntoView({behavior:"instant"});
  },[]);
  const explore = code => {
    setLocation({ code, explore:true });
    document.getElementById("network").scrollIntoView();
  };
  useReveal(page);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((list) => list.filter((r) => r.scope === new URL("./", window.location.href).href).forEach((r) => r.update().catch(() => {}))).catch(() => {});
  }, []);

  return <div ref={page} className="page-shell">
    <a className="skip-link" href="#main-content">{t("Skip to content","К содержимому")}</a>
    <header><div className="bar width">
      <Brand />
      <nav aria-label={t("Main navigation","Навигация")}>
        <a href="#connect">{t("Subscription","Подписка")}</a>
        <a href="#network">{t("Servers","Серверы")}</a>
        <button onClick={() => setReport(true)}>{t("Network report","Отчёт")}</button>
        <a href="#how-it-works">{t("Setup guide","Настройка")}</a>
      </nav>
      <div className="header-actions">
        <button className="command" aria-label={t("Find country","Найти страну")} title="Ctrl / ⌘ K" onClick={() => setPicker(true)}><Icon name="search" size={18}/></button>
        <button className="language" title={ru ? "English" : "Русский"} onClick={switchLanguage}>{ru ? "EN" : "RU"}</button>
        <ThemeControl theme={theme} />
        <a className="github-link" href={GITHUB} aria-label="GitHub repository" title="GitHub"><Icon name="github" size={21}/></a>
      </div>
    </div></header>
    <main id="main-content">
      <Hero picker={picker} setPicker={setPicker} network={network} onExplore={explore} country={location.code}/>
      <Network showReport={() => setReport(true)} network={network} location={location} onCountry={code => setLocation({ code })} />
      <Guide />
      <div className="width"><Principles /><Support /></div>
    </main>
    <Footer />
    {report && <Report network={network} dismiss={() => setReport(false)}/>}
  </div>;
}

createRoot(document.getElementById("root")).render(<LocaleProvider><App /></LocaleProvider>);
