const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const api = (p) => fetch("/api" + p).then((r) => r.json());
const num = (n) => (n ?? 0).toLocaleString();
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- tabs ----------
const loaded = {};
$$(".tab").forEach((t) =>
  t.addEventListener("click", () => {
    $$(".tab").forEach((x) => x.classList.remove("active"));
    $$(".panel").forEach((x) => x.classList.remove("active"));
    t.classList.add("active");
    const tab = t.dataset.tab;
    $("#panel-" + tab).classList.add("active");
    if (!loaded[tab]) { loaded[tab] = true; loaders[tab](); }
  })
);

// ---------- stats ----------
api("/stats").then((s) => {
  $("#stats").innerHTML = [
    ["Countries", s.countries], ["States", s.states], ["Cities", s.cities],
    ["Metros", s.metros], ["CSAs", s.csas], ["Timezones", s.timezones],
  ].map(([k, v]) => `<div class="stat"><b>${num(v)}</b><span>${k}</span></div>`).join("");
});

function filterList(items, q, getText, render) {
  q = q.trim().toLowerCase();
  const hits = q ? items.filter((i) => getText(i).toLowerCase().includes(q)) : items;
  return hits.map(render).join("") || `<p class="spin">No matches.</p>`;
}
function cell(k, v, mono) {
  if (v === null || v === undefined || v === "") return "";
  return `<div class="cell"><div class="k">${k}</div><div class="v${mono ? " mono" : ""}">${esc(v)}</div></div>`;
}

const loaders = {
  countries() {
    api("/countries").then((data) => { countries = data; renderCountries(""); });
    $("#country-search").addEventListener("input", (e) => renderCountries(e.target.value));
  },
  metros() {
    api("/metros").then((data) => { metros = data; renderMetros(""); });
    $("#metro-search").addEventListener("input", (e) => renderMetros(e.target.value));
  },
  csas() {
    api("/csas").then((data) => { csas = data; renderCsas(""); });
    $("#csa-search").addEventListener("input", (e) => renderCsas(e.target.value));
  },
  timezones() {
    api("/timezones").then((data) => { tzs = data; renderTzs(""); });
    $("#tz-search").addEventListener("input", (e) => renderTzs(e.target.value));
  },
};

// ---------- countries ----------
let countries = [];
function renderCountries(q) {
  $("#country-list").innerHTML = filterList(
    countries, q,
    (c) => c.name + " " + c.iso2 + " " + (c.region || ""),
    (c) => `<div class="row" data-iso="${c.iso2}">
      <span class="flag">${c.emoji || "🏳️"}</span>
      <div class="main"><div class="name">${esc(c.name)}</div>
        <div class="meta">${esc(c.region || "—")} · ${num(c.cityCount)} cities</div></div>
      <span class="badge">${c.iso2}</span></div>`
  );
  $$("#country-list .row").forEach((r) =>
    r.addEventListener("click", () => {
      $$("#country-list .row").forEach((x) => x.classList.remove("selected"));
      r.classList.add("selected");
      showCountry(r.dataset.iso);
    })
  );
}

function showCountry(iso) {
  const d = $("#country-detail");
  d.innerHTML = `<p class="spin">Loading ${iso}…</p>`;
  api("/countries/" + iso).then((c) => {
    const tz = (c.timezones || []).map((t) => `<span class="chip" title="${esc(t.tzName)}">${esc(t.zoneName)} (${esc(t.gmtOffsetName)})</span>`).join("");
    const tr = Object.entries(c.translations || {}).map(([k, v]) => `<span class="chip"><b>${k}</b> ${esc(v)}</span>`).join("");
    d.innerHTML = `
      <h2>${c.emoji || ""} ${esc(c.name)}</h2>
      <p class="country-native">${esc(c.native || "")}${c.nationality ? " · " + esc(c.nationality) : ""}</p>
      <div class="kv">
        ${cell("ISO2", c.iso2, true)} ${cell("ISO3", c.iso3, true)} ${cell("Numeric", c.numericCode, true)}
        ${cell("Capital", c.capital)} ${cell("Phone", "+" + c.phoneCode, true)} ${cell("TLD", c.tld, true)}
        ${cell("Currency", `${c.currencySymbol || ""} ${c.currency || ""} — ${c.currencyName || ""}`)}
        ${cell("Region", `${c.region}${c.subregion ? " / " + c.subregion : ""}`)}
        ${cell("Coordinates", `${c.latitude}, ${c.longitude}`, true)}
        ${cell("Emoji unicode", c.emojiU, true)}
      </div>
      ${tz ? `<div class="section-title">Timezones (${c.timezones.length})</div><div class="chips">${tz}</div>` : ""}
      ${tr ? `<div class="section-title">Translations (${Object.keys(c.translations).length})</div><div class="chips">${tr}</div>` : ""}
      <div class="section-title">States / Regions (${(c.states || []).length})</div>
      <div id="states"></div>`;
    const host = $("#states");
    host.innerHTML = (c.states || []).map((s) => `
      <div class="state-item" data-sid="${s.id}">
        <div class="state-head">
          <span class="name">${esc(s.name)}</span>
          ${s.type ? `<span class="muted">${esc(s.type)}</span>` : ""}
          ${s.stateCode ? `<span class="badge">${esc(s.stateCode)}</span>` : ""}
          <span class="badge">${num(s.cityCount)} cities</span>
        </div>
        <div class="state-cities"><p class="spin">…</p></div>
      </div>`).join("") || `<p class="muted">No state-level data.</p>`;
    $$("#states .state-item").forEach((item) =>
      item.querySelector(".state-head").addEventListener("click", () => {
        const open = item.classList.toggle("open");
        if (open && !item.dataset.cl) {
          item.dataset.cl = "1";
          api(`/countries/${iso}/states/${item.dataset.sid}/cities`).then((cities) => {
            item.querySelector(".state-cities").innerHTML = cities && cities.length
              ? `<div class="city-grid">${cities.map((ci) => `<div class="city">${esc(ci.name)}<span class="coord">${ci.lat != null ? ci.lat.toFixed(2) : "?"},${ci.lon != null ? ci.lon.toFixed(2) : "?"}</span></div>`).join("")}</div>`
              : `<p class="muted">No cities.</p>`;
          });
        }
      })
    );
  });
}

// ---------- metros ----------
let metros = [];
function renderMetros(q) {
  $("#metro-list").innerHTML = filterList(
    metros, q,
    (m) => m.name + " " + m.countryIso2 + " " + (m.code || ""),
    (m) => `<div class="row" data-id="${m.id}">
      <div class="main"><div class="name">${esc(m.shortName || m.name)}</div>
        <div class="meta">${esc(m.type)} · pop ${num(m.population)}</div></div>
      <span class="badge">${m.memberCount} mem</span></div>`
  );
  $$("#metro-list .row").forEach((r) =>
    r.addEventListener("click", () => {
      $$("#metro-list .row").forEach((x) => x.classList.remove("selected"));
      r.classList.add("selected");
      showMetro(r.dataset.id);
    })
  );
}
function showMetro(id) {
  const d = $("#metro-detail");
  d.innerHTML = `<p class="spin">Loading…</p>`;
  api("/metros/" + id).then((m) => {
    const members = (m.members || []).map((mm) => `
      <div class="row"><div class="main"><div class="name">${esc(mm.name)}</div>
        <div class="meta">${esc(mm.type)}${mm.stateName ? " · " + esc(mm.stateName) : ""} (${esc(mm.countryIso2)})</div></div></div>`).join("");
    const tz = (m.timezones || []).map((z) => `<span class="chip">${esc(z)}</span>`).join("");
    d.innerHTML = `
      <h2>${esc(m.name)}</h2>
      <p class="country-native">${esc(m.shortName || "")}</p>
      <div class="kv">
        ${cell("Id", m.id, true)} ${cell("CBSA Code", m.code, true)} ${cell("Type", m.type)}
        ${cell("Population", num(m.population))} ${cell("Country", (m.countries || []).join(", "), true)}
        ${cell("CSA", m.csaId, true)} ${cell("Coordinates", `${m.latitude}, ${m.longitude}`, true)}
        ${cell("Time zone", m.timeZoneId, true)}
      </div>
      ${m.timezone ? `<div class="section-title">Resolved zone (GetMetroTimezone)</div><div class="chips"><span class="chip" style="border-color:var(--accent)">${esc(m.timezone)}</span></div>` : ""}
      ${tz ? `<div class="section-title">Zones (GetMetroTimezones, ${m.timezones.length})</div><div class="chips">${tz}</div>` : ""}
      <div class="section-title">Members (${(m.members || []).length})</div>${members}`;
  });
}

// ---------- csas ----------
let csas = [];
function renderCsas(q) {
  $("#csa-list").innerHTML = filterList(
    csas, q,
    (c) => c.name,
    (c) => `<div class="state-item">
      <div class="state-head">
        <span class="name">${esc(c.name)}</span>
        <span class="badge">pop ${num(c.population)}</span>
        <span class="badge">${c.metroCount} metros</span>
      </div>
      <div class="state-cities" style="display:block">
        <div class="chips">${(c.metros || []).map((m) => `<span class="chip">${esc(m.name)} <span class="muted">${num(m.population)}</span></span>`).join("")}</div>
      </div></div>`
  );
}

// ---------- timezones ----------
let tzs = [];
function renderTzs(q) {
  q = q.trim().toLowerCase();
  const hits = q ? tzs.filter((t) => (t.zoneName + t.abbreviation + t.gmtOffsetName).toLowerCase().includes(q)) : tzs;
  $("#tz-list").innerHTML = `<table class="tz">
    <thead><tr><th>Zone</th><th>Abbr</th><th>GMT Offset</th><th>TZ Name</th></tr></thead>
    <tbody>${hits.map((t) => `<tr>
      <td class="mono">${esc(t.zoneName)}</td><td>${esc(t.abbreviation)}</td>
      <td class="mono">${esc(t.gmtOffsetName)}</td><td class="muted">${esc(t.tzName)}</td></tr>`).join("")}</tbody></table>`;
}

// boot first tab
loaders.countries();
loaded.countries = true;
