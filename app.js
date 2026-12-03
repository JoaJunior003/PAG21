// PAG21 — loads problems.json, shows one difficulty level at a time,
// and (optionally) auto-ticks problems using the public Codeforces API.
const KEYS = {
  manual: "pag21-solved",
  handle: "pag21-cf-handle",
  cf: "pag21-cf-solved",
  sync: "pag21-cf-synced",
  level: "pag21-level",
  theme: "pag21-theme",
};
const $ = (sel) => document.querySelector(sel);

let problems = [];
let manual = new Set();
let cfSolved = new Set();
let handle = "";
let level = null;
let lastSync = 0;
let syncInProgress = false;
const filters = { q: "", topic: "all", status: "all" };

// ---------- storage ----------
function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
  catch (e) { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

// ---------- theme ----------
function applyTheme(theme) {
  const selected = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = selected;
  const button = $("#themeToggle");
  if (button) {
    const lightIsActive = selected === "light";
    button.textContent = lightIsActive ? "☾ Dark mode" : "☀ Light mode";
    button.setAttribute("aria-label", `Switch to ${lightIsActive ? "dark" : "light"} mode`);
    button.setAttribute("aria-pressed", String(lightIsActive));
  }
}
function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  write(KEYS.theme, next);
}

// ---------- helpers ----------
const isSolved = (id) => manual.has(id) || cfSolved.has(id);
const ratings = () => [...new Set(problems.map((p) => p.rating))].sort((a, b) => a - b);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function problemUrl(p) {
  if (p.url) return p.url;
  const m = p.id.match(/^(\d+)([A-Za-z]\d?)$/);
  return m ? `https://codeforces.com/problemset/problem/${m[1]}/${m[2]}` : "#";
}
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Codeforces sync ----------
async function fetchSolved(h) {
  const ours = new Set(problems.map((p) => p.id));
  let data;
  try {
    const res = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(h)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (e) {
    throw new Error("Could not reach Codeforces. Check your connection and try again.");
  }
  if (data.status !== "OK") throw new Error(data.comment || "Codeforces returned an error.");

  const solved = new Set();
  data.result.forEach((s) => {
    if (s.verdict !== "OK" || !s.problem.contestId || !s.problem.index) return;
    const id = `${s.problem.contestId}${s.problem.index}`;
    if (ours.has(id)) solved.add(id);
  });
  return solved;
}

function setMsg(text, isError) {
  const m = $("#cfMsg");
  m.textContent = text;
  m.classList.toggle("error", !!isError);
}

async function syncNow() {
  if (!handle || syncInProgress) return;
  syncInProgress = true;
  const btn = $("#cfSync");
  if (btn) btn.disabled = true;
  setMsg("Syncing with Codeforces…");
  try {
    cfSolved = await fetchSolved(handle);
    lastSync = Date.now();
    write(KEYS.cf, [...cfSolved]);
    write(KEYS.sync, lastSync);
    setMsg("Synced just now. Accepted solutions are marked automatically.");
    render();
  } catch (e) {
    setMsg(e.message, true);
  } finally {
    syncInProgress = false;
    if (btn) btn.disabled = false;
  }
}

async function connect() {
  const h = $("#cfHandle").value.trim();
  if (!h) return setMsg("Enter your Codeforces handle first.", true);
  const btn = $("#cfConnect");
  btn.disabled = true;
  setMsg("Checking handle…");
  try {
    cfSolved = await fetchSolved(h);
    handle = h;
    lastSync = Date.now();
    write(KEYS.handle, handle);
    write(KEYS.cf, [...cfSolved]);
    write(KEYS.sync, lastSync);
    setMsg("Connected. Accepted solutions are marked automatically.");
    render();
  } catch (e) {
    setMsg(e.message, true);
  } finally {
    btn.disabled = false;
  }
}

function disconnect() {
  handle = "";
  cfSolved = new Set();
  lastSync = 0;
  try { [KEYS.handle, KEYS.cf, KEYS.sync].forEach((k) => localStorage.removeItem(k)); } catch (e) {}
  $("#cfHandle").value = "";
  setMsg("Disconnected. You can tick problems manually again.");
  render();
}

// ---------- rendering ----------
function renderCf() {
  const on = !!handle;
  $("#cfForm").hidden = on;
  $("#cfConnected").hidden = !on;
  if (on) $("#cfInfo").textContent = `Connected as ${handle}`;
}

function renderOverall() {
  const done = problems.filter((p) => isSolved(p.id)).length;
  $("#overallCount").textContent = `${done} / ${problems.length}`;
  $("#overallPct").textContent = `${pct(done, problems.length)}%`;
  $("#overallBar").style.width = `${pct(done, problems.length)}%`;
}

function renderTabs() {
  const tabs = $("#tabs");
  tabs.textContent = "";
  ratings().forEach((r) => {
    const all = problems.filter((p) => p.rating === r);
    const done = all.filter((p) => isSolved(p.id)).length;
    const b = el("button", "tab" + (r === level ? " active" : ""));
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", r === level);
    b.append(el("span", "tab-r", String(r)), el("span", "tab-c", `${done}/${all.length}`));
    b.addEventListener("click", () => {
      level = r;
      write(KEYS.level, r);
      render();
    });
    tabs.appendChild(b);
  });
}

function renderTopics() {
  const sel = $("#topicSel");
  const current = filters.topic;
  sel.textContent = "";
  sel.appendChild(new Option("All topics", "all"));
  const inLevel = problems.filter((p) => p.rating === level);
  [...new Set(inLevel.map((p) => p.topic))].sort().forEach((t) => sel.appendChild(new Option(t, t)));
  sel.value = [...sel.options].some((o) => o.value === current) ? current : "all";
  filters.topic = sel.value;
}

function matches(p) {
  if (filters.topic !== "all" && p.topic !== filters.topic) return false;
  if (filters.status === "solved" && !isSolved(p.id)) return false;
  if (filters.status === "unsolved" && isSolved(p.id)) return false;
  const q = filters.q.trim().toLowerCase();
  return !q || p.title.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.topic.toLowerCase().includes(q);
}

function renderRow(p, index) {
  const done = isSolved(p.id);
  const tr = el("tr", done ? "done" : "");
  const tdCheck = el("td", "c-check");
  const box = el("input");
  box.type = "checkbox";
  box.checked = done;
  if (handle) {
    box.disabled = true;
    box.title = done ? "Solved on Codeforces" : "Will tick automatically when you solve it on Codeforces";
  } else {
    box.setAttribute("aria-label", `Mark ${p.title} as solved`);
    box.addEventListener("change", () => {
      box.checked ? manual.add(p.id) : manual.delete(p.id);
      write(KEYS.manual, [...manual]);
      render();
    });
  }
  tdCheck.appendChild(box);

  const tdTitle = el("td", "c-title");
  const a = el("a", "", p.title);
  a.href = problemUrl(p);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  tdTitle.appendChild(a);

  const tdRating = el("td", "c-rating");
  tdRating.appendChild(el("span", "badge", String(p.rating)));
  const tdTopic = el("td", "c-topic");
  tdTopic.appendChild(el("span", "tag", p.topic));

  tr.append(tdCheck, el("td", "c-num", String(index)), tdTitle, tdRating, tdTopic);
  return tr;
}

function renderLevel() {
  const wrap = $("#sections");
  wrap.textContent = "";
  const all = problems.filter((p) => p.rating === level);
  const visible = all.filter(matches);
  $("#empty").hidden = visible.length > 0;
  if (!visible.length) return;

  const done = all.filter((p) => isSolved(p.id)).length;
  const head = el("div", "level-head");
  head.appendChild(el("h2", "", `Level ${level}`));
  head.appendChild(el("span", "level-count", `${done} / ${all.length} solved`));
  const bar = el("div", "bar small");
  const fill = el("div", "fill");
  fill.style.width = `${pct(done, all.length)}%`;
  bar.appendChild(fill);
  head.appendChild(bar);

  const table = el("table");
  const thead = el("thead");
  const hr = el("tr");
  ["", "#", "Problem", "Rating", "Topic"].forEach((h) => hr.appendChild(el("th", "", h)));
  thead.appendChild(hr);
  const tbody = el("tbody");
  visible.forEach((p) => tbody.appendChild(renderRow(p, all.indexOf(p) + 1)));
  table.append(thead, tbody);
  wrap.append(head, table);
}

function render() {
  renderCf();
  renderOverall();
  renderTabs();
  renderTopics();
  renderLevel();
}

// ---------- start ----------
async function init() {
  applyTheme(read(KEYS.theme, "dark"));
  $("#themeToggle").addEventListener("click", toggleTheme);

  manual = new Set(read(KEYS.manual, []));
  cfSolved = new Set(read(KEYS.cf, []));
  handle = read(KEYS.handle, "");
  lastSync = read(KEYS.sync, 0);

  try {
    const res = await fetch("problems.json");
    if (!res.ok) throw new Error(res.status);
    problems = await res.json();
  } catch (e) {
    $("#sections").appendChild(el("p", "empty",
      "Could not load problems.json. If you opened index.html directly, run a local server instead (see README)."));
    return;
  }

  const saved = read(KEYS.level, null);
  level = ratings().includes(saved) ? saved : ratings()[0];
  render();

  $("#search").addEventListener("input", (e) => { filters.q = e.target.value; renderLevel(); });
  $("#topicSel").addEventListener("change", (e) => { filters.topic = e.target.value; renderLevel(); });
  $("#statusSel").addEventListener("change", (e) => { filters.status = e.target.value; renderLevel(); });
  $("#cfConnect").addEventListener("click", connect);
  $("#cfHandle").addEventListener("keydown", (e) => { if (e.key === "Enter") connect(); });
  $("#cfSync").addEventListener("click", syncNow);
  $("#cfDisconnect").addEventListener("click", disconnect);

  if (handle) {
    setMsg(lastSync ? `Last synced ${new Date(lastSync).toLocaleTimeString()}.` : "");
    syncNow();
    // Refresh while the page remains open; avoid overlapping requests.
    window.setInterval(() => {
      if (!document.hidden && handle && Date.now() - lastSync >= 60000) syncNow();
    }, 15000);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && handle && Date.now() - lastSync > 30000) syncNow();
  });
}
init();
