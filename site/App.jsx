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
  const theme = useTheme();
  const page = useRef(null);
  const [location, setLocation] = useState({ code: "" });
  const explore = code => {
    setLocation({ code, explore:true });
    document.getElementById("network").scrollIntoView();
  };
  useReveal(page);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((list) => list.filter((r) => r.scope === new URL("./", window.location.href).href).forEach((r) => r.update().catch(() => {}))).catch(() => {});
  }, []);

  return <div ref={page} className="page-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header><div className="bar width">
      <Brand />
      <nav aria-label="Main navigation">
        <a href="#connect">Subscription</a>
        <a href="#network">Servers</a>
        <a href="#how-it-works">Setup guide</a>
      </nav>
      <div className="header-actions">
        <ThemeControl theme={theme} />
        <a className="github-link" href={GITHUB} aria-label="GitHub repository" title="GitHub"><Icon name="github" size={21}/></a>
      </div>
    </div></header>
    <main id="main-content">
      <Hero network={network} onExplore={explore} country={location.code}/>
      <Network network={network} location={location} onCountry={code => setLocation({ code })} />
      <Guide />
      <div className="width"><Principles /><Support /></div>
    </main>
    <Footer />
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);
