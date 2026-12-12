export const REPO = "sakazxc1400-creator/free-vpn-sub";
export const GITHUB = `https://github.com/${REPO}`;
export const RAW = `https://raw.githubusercontent.com/${REPO}/data/output/`;

export const MIRRORS = [
  ["GitHub", RAW],
  ["jsDelivr", `https://cdn.jsdelivr.net/gh/${REPO}@data/output/`],
  ["gh-proxy", `https://gh-proxy.com/${RAW}`],
  ["ghproxy.net", `https://ghproxy.net/${RAW}`],
  ["githack", `https://raw.githack.com/${REPO}/data/output/`],
];

export const PLANS = [
  { name: "Everyday", file: "sub.txt", key: "published", description: "Up to 200 servers with verified HTTPS access." },
  { name: "Stable", file: "sub-stable.txt", key: "stable", description: "Servers that passed six consecutive HTTPS checks." },
  { name: "Full network", compact: "Full", file: "sub-full.txt", key: "published_full", description: "All traffic-tested servers. A warning marks failed HTTPS checks." },
  { name: "Clash / Mihomo", compact: "Clash", file: "clash.yaml", key: "published", description: "YAML with automatic selection and country groups for Mihomo." },
];

export const PROTOCOLS = ["VLESS", "VMess", "Trojan", "Shadowsocks", "Hysteria2", "TUIC"];
export const TON = "UQDj7y9AG8P_4oZ4KAnpRDfCulC-FsgnqSI_8xABobHvc1F3";
export const DONATION_URL = "https://www.donationalerts.com/r/saka12312312";

export function importUrl(plan, url) {
  return plan.file === "clash.yaml"
    ? `clash://install-config?url=${encodeURIComponent(url)}&name=FreeVPNSub`
    : `hiddify://import/${url}#FreeVPNSub`;
}
