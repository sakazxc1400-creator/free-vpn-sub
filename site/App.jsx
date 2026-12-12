import React, { useEffect, useRef } from "react";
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
  useReveal(page);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((list) => list.filter((r) => r.scope === new URL("./", location.href).href).forEach((r) => r.update().catch(() => {}))).catch(() => {});
  }, []);

  return <div ref={page} className="page-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header>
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
    </header>
    <main id="main-content">
      <Hero network={network} />
      <Network network={network} />
      <Guide />
      <Principles />
      <Support />
    </main>
    <Footer />
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);
