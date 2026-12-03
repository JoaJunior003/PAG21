// PAG21 — loads problems.json, tracks solved problems in localStorage.
const STORAGE_KEY = "pag21-solved";
const $ = (sel) => document.querySelector(sel);

let problems = [];
let solved = new Set();
const filters = { q: "", topic: "all", status: "all" };

// ---------- storage ----------
function loadSolved() {
  try { solved = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")); }
  catch (e) { solved = new Set(); }
}
function saveSolved() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...solved])); } catch (e) {}
}

// ---------- helpers ----------
// "1744C" -> https://codeforces.com/problemset/problem/1744/C (or use an explicit "url" field)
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
const ratings = () => [...new Set(problems.map((p) => p.rating))].sort((a, b) => a - b);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// ---------- rendering ----------
function renderOverall() {
  const done = problems.filter((p) => solved.has(p.id)).length;
  $("#overallCount").textContent = `${done} / ${problems.length}`;
  $("#overallPct").textContent = `${pct(done, problems.length)}%`;
  $("#overallBar").style.width = `${pct(done, problems.length)}%`;
}

function renderNav() {
  const nav = $("#nav");
  nav.textContent = "";
  ratings().forEach((r) => {
    const a = el("a", "", String(r));
    a.href = `#level-${r}`;
    nav.appendChild(a);
  });
}

function renderTopics() {
  const sel = $("#topicSel");
  sel.textContent = "";
  sel.appendChild(new Option("All topics", "all"));
  [...new Set(problems.map((p) => p.topic))].sort().forEach((t) => sel.appendChild(new Option(t, t)));
}

function matches(p) {
  if (filters.topic !== "all" && p.topic !== filters.topic) return false;
  if (filters.status === "solved" && !solved.has(p.id)) return false;
  if (filters.status === "unsolved" && solved.has(p.id)) return false;
  const q = filters.q.trim().toLowerCase();
  return !q || p.title.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.topic.toLowerCase().includes(q);
}

function renderRow(p, index) {
  const done = solved.has(p.id);
  const tr = el("tr", done ? "done" : "");

  const tdCheck = el("td", "c-check");
  const box = el("input");
  box.type = "checkbox";
  box.checked = done;
  box.setAttribute("aria-label", `Mark ${p.title} as solved`);
  box.addEventListener("change", () => {
    box.checked ? solved.add(p.id) : solved.delete(p.id);
    saveSolved();
    render();
  });
  tdCheck.appendChild(box);

  const tdNum = el("td", "c-num", String(index));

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

  tr.append(tdCheck, tdNum, tdTitle, tdRating, tdTopic);
  return tr;
}

function renderSections() {
  const wrap = $("#sections");
  wrap.textContent = "";
  let shown = 0;

  ratings().forEach((r) => {
    const all = problems.filter((p) => p.rating === r);
    const visible = all.filter(matches);
    if (!visible.length) return;
    shown += visible.length;

    const done = all.filter((p) => solved.has(p.id)).length;
    const sec = el("section", "level");
    sec.id = `level-${r}`;

    const head = el("div", "level-head");
    head.appendChild(el("h2", "", `Level ${r}`));
    head.appendChild(el("span", "level-count", `${done} / ${all.length}`));
    const bar = el("div", "bar small");
    const fill = el("div", "fill");
    fill.style.width = `${pct(done, all.length)}%`;
    bar.appendChild(fill);
    head.appendChild(bar);
    sec.appendChild(head);

    const table = el("table");
    const thead = el("thead");
    const hr = el("tr");
    ["", "#", "Problem", "Rating", "Topic"].forEach((h) => hr.appendChild(el("th", "", h)));
    thead.appendChild(hr);
    const tbody = el("tbody");
    visible.forEach((p) => tbody.appendChild(renderRow(p, all.indexOf(p) + 1)));
    table.append(thead, tbody);
    sec.appendChild(table);
    wrap.appendChild(sec);
  });

  $("#empty").hidden = shown > 0;
}

function render() {
  renderOverall();
  renderSections();
}

// ---------- start ----------
async function init() {
  loadSolved();
  try {
    const res = await fetch("problems.json");
    if (!res.ok) throw new Error(res.status);
    problems = await res.json();
  } catch (e) {
    $("#sections").appendChild(el("p", "empty",
      "Could not load problems.json. If you opened index.html directly, run a local server instead (see README)."));
    return;
  }
  renderNav();
  renderTopics();
  render();

  $("#search").addEventListener("input", (e) => { filters.q = e.target.value; renderSections(); });
  $("#topicSel").addEventListener("change", (e) => { filters.topic = e.target.value; renderSections(); });
  $("#statusSel").addEventListener("change", (e) => { filters.status = e.target.value; renderSections(); });
}
init();
