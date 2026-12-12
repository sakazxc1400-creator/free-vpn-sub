import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const Locale = createContext();
export const useLocale = () => useContext(Locale);

export function LocaleProvider({ children }) {
  const [language,setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem("fvps-language");
      if (["en","ru"].includes(saved)) return saved;
    } catch { /* Continue without storage. */ }
    return navigator.language.startsWith("ru") ? "ru" : "en";
  });
  const locale = useMemo(() => {
    const ru = language === "ru";
    const t = (en, russian) => ru ? russian : en;
    const names = new Intl.DisplayNames([language], {type:"region"});
    const country = code => /^[A-Z]{2}$/.test(code || "") && code !== "XX"
      ? names.of(code) : t("Unknown location","Без страны");
    return { t, ru, country, language, switchLanguage: () => setLanguage(ru ? "en" : "ru") };
  },[language]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = locale.t("FreeVPN Sub · Subscriptions and servers","FreeVPN Sub · Подписки и серверы");
    try { localStorage.setItem("fvps-language",language); } catch { /* Optional. */ }
  },[language,locale]);
  return <Locale.Provider value={locale}>{children}</Locale.Provider>;
}
