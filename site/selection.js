export const defaults = { code:"", protocol:"", max:0, speed:false, unique:false, sort:"ms" };

export function readSelection(input = window.location.search) {
  const params = new URLSearchParams(input);
  const code = params.get("country");
  const proto = params.get("protocol");
  const max = Number(params.get("max"));
  return {
    code:/^[A-Z]{2}$/.test(code) ? code : "",
    protocol:["vmess","vless","ss","hysteria2","tuic","trojan"].includes(proto) ? proto : "",
    max:Number.isInteger(max) && max > 0 && max <= 3000 ? max : 0,
    speed:params.get("measured") === "1",
    unique:params.get("unique") === "1",
    sort:params.get("sort") === "speed" ? "mbps" : "ms",
  };
}

// A shared view contains public filter settings only, never typed addresses or favorites.
export function viewLink({ code, protocol, max, speed, unique, sort }) {
  const url = new URL(window.location.pathname,window.location.origin);
  if (code) url.searchParams.set("country",code);
  if (protocol) url.searchParams.set("protocol",protocol);
  if (max) url.searchParams.set("max",max);
  if (speed) url.searchParams.set("measured","1");
  if (unique) url.searchParams.set("unique","1");
  if (sort === "mbps") url.searchParams.set("sort","speed");
  url.hash = "network";
  return url.href;
}

export const endpoint = node => [node.proto,node.addr].join("|");

export function selectNodes(nodes, rules, favorites, name) {
  const {code,protocol,max,speed,unique,sort,onlySaved,search} = rules;
  const query = search.trim().toLowerCase();
  const result = nodes.filter(n =>
    (!code || n.cc === code) && (!protocol || n.proto === protocol)
    && (!onlySaved || favorites.has(endpoint(n)))
    && (!max || (n.ms != null && n.ms <= max)) && (!speed || n.mbps != null)
    && (!query || [n.cc,name(n.cc),n.proto,n.addr].join(" ").toLowerCase().includes(query)))
    .sort((a,b) => sort === "mbps" ? (b.mbps ?? -1) - (a.mbps ?? -1) : (a.ms ?? Infinity) - (b.ms ?? Infinity));
  if (!unique) return result;
  const seen = new Set();
  return result.filter(node => {
    const key = endpoint(node);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function asText(nodes, base64) {
  const text = nodes.map(node => node.url).join("\n");
  if (!base64) return text;
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i=0; i<bytes.length; i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}

export function downloadList(nodes, base64) {
  const file = new Blob([asText(nodes,base64)],{type:"text/plain;charset=utf-8"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "FreeVPN-" + (base64 ? "Base64" : "links") + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),5000);
}
