const REPO = "sakazxc1400-creator/free-vpn-sub";
const WORKFLOW = `https://api.github.com/repos/${REPO}/actions/workflows/update.yml`;
const RAW = `https://raw.githubusercontent.com/${REPO}/data/output/stats.json`;
const MINUTE = 60_000;

async function json(response, step) {
  if (!response.ok) throw new Error(`${step}: HTTP ${response.status}`);
  return response.json();
}

export async function check(env, now = Date.now(), request = fetch) {
  if (!env.GITHUB_TOKEN) throw new Error("Missing GITHUB_TOKEN");
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "free-vpn-sub-watchdog",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const stats = await json(await request(`${RAW}?t=${Math.floor(now / MINUTE)}`, {
    cache: "no-store",
  }), "stats");
  const updated = typeof stats.updated === "string" &&
    /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) UTC$/.exec(stats.updated);
  const ts = updated ? Date.parse(`${updated[1]}T${updated[2]}Z`) : NaN;
  if (!Number.isFinite(ts) || ts > now + 5 * MINUTE) throw new Error("Invalid snapshot timestamp");
  if (now - ts < 70 * MINUTE) return "fresh";

  const list = await json(await request(`${WORKFLOW}/runs?branch=main&per_page=20`, {
    headers, cache: "no-store",
  }), "runs");
  if (!Array.isArray(list.workflow_runs) || list.workflow_runs.length === 0)
    throw new Error("Missing workflow run history");
  if (list.workflow_runs.some(run => run.status !== "completed")) return "active";

  // A re-run reuses the original created_at; updated_at captures its latest attempt.
  const times = list.workflow_runs.map(run => Date.parse(run.updated_at));
  if (times.some(time => !Number.isFinite(time))) throw new Error("Invalid run timestamp");
  if (now - Math.max(...times) < 30 * MINUTE) return "cooldown";

  const response = await request(`${WORKFLOW}/dispatches`, {
    method: "POST",
    headers: {...headers, "Content-Type": "application/json"},
    body: JSON.stringify({ref: "main", inputs: {allow_shrink: false}}),
  });
  // GitHub versions may return either 204 or a 200 response with the run ID.
  if (!response.ok) throw new Error(`dispatch: HTTP ${response.status}`);
  return "dispatched";
}

export default {
  async scheduled(_controller, env) {
    console.log("free-vpn-sub watchdog:", await check(env));
  },
};
