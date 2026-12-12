import React, { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Icon } from "./Primitives.jsx";

export default function QR({ url, name }) {
  const modal = useRef(null);
  const [open, setOpen] = useState(false);
  const download = () => {
    const svg = modal.current.querySelector(".qr-image svg");
    const xml = new XMLSerializer().serializeToString(svg);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    link.download = "FreeVPN-" + name.split(" ")[0] + ".svg";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  };
  return <>
    <button className="qr-open" title="Show QR code" aria-label="Show subscription QR code" aria-haspopup="dialog"
      onClick={() => { setOpen(true); modal.current.showModal(); }}><Icon name="qr" size={21}/></button>
    <dialog ref={modal} aria-labelledby="qr-title" onClose={() => setOpen(false)}
      onClick={event => { if (event.target === modal.current) modal.current.close(); }}>
      <div className="qr-body">
        <button aria-label="Close QR code" className="close" onClick={() => modal.current.close()}><Icon name="close"/></button>
        <h3 id="qr-title">{name}</h3>
        <p>Scan with your VPN app to import this subscription.</p>
        <div className="qr-image">{open && <QRCodeSVG value={url} size={256} level="M" marginSize={4} title={name + " subscription"} />}</div>
        <button className="button primary" onClick={download}><Icon name="download" size={17}/>Save QR code</button>
      </div>
    </dialog>
  </>;
}
