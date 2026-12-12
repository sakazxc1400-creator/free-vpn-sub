import React, { useEffect, useRef } from "react";
import { useLocale } from "../locale.jsx";
import { Icon } from "./Primitives.jsx";

export default function Modal({ title, children, dismiss, className = "" }) {
  const ref = useRef(null);
  const { t } = useLocale();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector("[data-autofocus]")?.focus();
    return () => el.close();
  }, []);
  return <dialog ref={ref} className={"sheet " + className} aria-label={title} onCancel={dismiss}
    onClick={e => { if (e.target === ref.current) dismiss(); }}>
    <div className="sheet-content">
      <div className="sheet-title"><h3>{title}</h3>
        <button className="icon-button" aria-label={t("Close","Закрыть")} onClick={dismiss}><Icon name="close"/></button>
      </div>
      {children}
    </div>
  </dialog>;
}
