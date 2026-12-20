(() => {
  const C = window.APP_CONFIG, SCH = window.SCHEDULE, Store = window.Store;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
  const pad = n => String(n).padStart(2, "0");
  const toMin = h => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const fmtH = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60; return h + " h" + (mi ? " " + pad(mi) : ""); };
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

  const START = 7 * 60, HOURS = 20, H = 56; // la grille va de 7 h à 3 h
  const evs = SCH.evenements.map((e, i) => { const d = toMin(e.debut); let f = toMin(e.fin); if (f <= d) f += 1440; return { ...e, i, d, f, ji: SCH.jours.findIndex(j => j.id === e.jour) }; });

  const S = { user: null, jour: "ven", vue: "accueil", canal: C.CANAUX[0].id, msgs: {}, seen: LS.get("iise.seen", {}), members: [], first: true, tick: 0, online: true };
  C.CANAUX.forEach(c => S.msgs[c.id] = new Map());

  // ---------- Dates ----------
  const base = (() => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(C.DATE_VENDREDI || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; })();
  const at = (ji, min) => base && new Date(base.getFullYear(), base.getMonth(), base.getDate() + ji, 0, min);
  const fmtJour = ji => base ? new Intl.DateTimeFormat("fr-CA", { weekday: "long", day: "numeric", month: "long" }).format(at(ji, 0)) : SCH.jours[ji].nom;
  const rel = ms => { const m = Math.max(1, Math.round(ms / 60000)); if (m < 60) return m + " min"; const h = Math.floor(m / 60); if (h < 24) return h + " h" + (m % 60 ? " " + pad(m % 60) : ""); const d = Math.floor(h / 24); return d + (d > 1 ? " jours" : " jour"); };

  // ---------- Connexion ----------
  function showLogin() { $("#login").hidden = false; $("#app").hidden = true; $("#demo-note").hidden = !Store.demo; }
  $("#f-admin").addEventListener("change", e => $("#f-pin-wrap").hidden = !e.target.checked);
  $("#login-form").addEventListener("submit", async e => {
    e.preventDefault(); const err = $("#f-err"); err.textContent = ""; const btn = $("#f-go"); btn.disabled = true;
    try {
      const nom = $("#f-nom").value.trim(), tel = $("#f-tel").value.trim(), code = $("#f-code").value.trim();
      if (Store.slug(code).length < 4) throw new Error("Le code de délégation doit contenir au moins 4 caractères.");
      Store.init(code); let admin = false;
      if (Store.demo === false) await Store.get("admin"); // vérifie la connexion
      if ($("#f-admin").checked) {
        const pin = $("#f-pin").value; if (pin.length < 4) throw new Error("Le code chef doit contenir au moins 4 caractères.");
        const h = await sha(pin + Store.slug(code)), remote = await Store.get("admin");
        if (!remote) await Store.set("admin", h); else if (remote !== h) throw new Error("Code chef incorrect.");
        admin = true;
      }
      const old = LS.get("iise.user");
      S.user = { id: old?.id || (crypto.randomUUID ? crypto.randomUUID().slice(0, 12) : Math.random().toString(36).slice(2, 14)), nom, tel, code, admin };
      LS.set("iise.user", S.user); await start();
    } catch (x) { err.textContent = x.message.startsWith("Réseau") || x.name === "TypeError" ? "Connexion impossible. Vérifiez votre réseau et la configuration Firebase." : x.message; }
    btn.disabled = false;
  });
  function logout() { LS.del("iise.user"); location.reload(); }

  // ---------- Démarrage ----------
  async function start() {
    Store.init(S.user.code);
    $("#login").hidden = true; $("#app").hidden = false;
    $("#bar-nom").textContent = C.NOM_EVENEMENT;
    renderCal(); renderChips(); renderAccueil(); go(location.hash.slice(1) || "accueil", true);
    heartbeat(true); setInterval(() => heartbeat(), 60000);
    await poll(); setInterval(poll, 4000); setInterval(() => { renderAccueil(); updateNow(); }, 30000);
    loadMembers(); setInterval(loadMembers, 20000);
  }
  async function heartbeat(full) {
    const m = { n: S.user.nom, tel: S.user.tel || "", a: !!S.user.admin, vu: Date.now() };
    try { full ? await Store.patch("members/" + S.user.id, m) : await Store.patch("members/" + S.user.id, { vu: Date.now() }); } catch {}
  }
  async function loadMembers() {
    try { const d = await Store.get("members"); S.members = d ? Object.entries(d).map(([id, v]) => ({ id, ...v })) : []; renderDeleg(); renderAccueil(); } catch {}
  }

  // ---------- Navigation ----------
  function go(v, silent) {
    if (!["accueil", "horaire", "canal", "delegation"].includes(v)) v = "accueil";
    S.vue = v; $$(".vue").forEach(s => s.hidden = s.id !== "v-" + v);
    $$("#nav button").forEach(b => b.setAttribute("aria-current", b.dataset.v === v ? "page" : "false"));
    document.body.dataset.vue = v;
    if (!silent) history.replaceState(null, "", "#" + v);
    window.scrollTo(0, 0);
    if (v === "canal") { markSeen(); renderMsgs(true); }
    if (v === "horaire") scrollCal();
  }
  $$("#nav button").forEach(b => b.addEventListener("click", () => go(b.dataset.v)));
  document.addEventListener("click", e => { const t = e.target.closest("[data-go]"); if (t) go(t.dataset.go); });

  // ---------- Calendrier ----------
  const dayOfEvent = e => SCH.jours[e.ji];
  function renderCal() {
    const cal = $("#cal"); cal.dataset.jour = S.jour;
    const hrs = Array.from({ length: HOURS + 1 }, (_, i) => `<span style="top:${i * H}px">${pad((7 + i) % 24)}:00</span>`).join("");
    const cols = SCH.jours.map((j, ji) => {
      const items = evs.filter(e => e.ji === ji).map(e => {
        const top = (e.d - START) / 60 * H + 2, h = (e.f - e.d) / 60 * H - 4;
        return `<button class="ev" data-i="${e.i}" style="top:${top}px;height:${h}px"><span class="t">${e.titre}</span>${h > 70 ? `<small>${fmtH(e.d)} – ${fmtH(e.f)}</small>` : ""}</button>`;
      }).join("");
      return `<div class="col ${j.id}" data-ji="${ji}"><div class="slots" style="height:${HOURS * H}px">${items}<i class="now" hidden></i></div></div>`;
    }).join("");
    const tabs = SCH.jours.map((j, ji) => `<button class="jour ${j.id}" data-j="${j.id}" aria-pressed="${j.id === S.jour}"><span class="n">${j.nom}</span>${base ? `<span class="dt">${new Intl.DateTimeFormat("fr-CA", { day: "numeric", month: "long" }).format(at(ji, 0))}</span>` : ""}</button>`).join("");
    cal.innerHTML = `<div class="blank"></div><div class="jours">${tabs}</div><div class="gutter" style="height:${HOURS * H}px">${hrs}</div><div class="cols">${cols}</div>`;
    $$(".jour", cal).forEach(b => b.addEventListener("click", () => { S.jour = b.dataset.j; renderCal(); updateNow(); scrollCal(); }));
    $$(".ev", cal).forEach(b => b.addEventListener("click", () => openEv(evs[+b.dataset.i])));
    $("#cal-hint").hidden = !!base; $("#btn-ics-all").disabled = !base;
    updateNow();
  }
  function scrollCal() {
    const cal = $("#cal"); if (!cal || S.vue !== "horaire" || innerWidth >= 900) return;
    const first = $(".col." + S.jour + " .ev", cal); if (!first) return;
    const stick = innerWidth < 900 ? $(".jours", cal).offsetHeight : 0;
    scrollTo({ top: Math.max(0, first.getBoundingClientRect().top + scrollY - (innerWidth < 900 ? 60 : 0) - stick - 30), behavior: "auto" });
  }
  function updateNow() {
    if (!base) return; const n = new Date();
    $$("#cal .col").forEach(c => {
      const ji = +c.dataset.ji, m = (n - at(ji, 0)) / 60000, line = $(".now", c);
      const vis = m >= START && m <= START + HOURS * 60; line.hidden = !vis; if (vis) line.style.top = (m - START) / 60 * H + "px";
    });
    $$("#cal .ev").forEach(b => { const e = evs[+b.dataset.i]; b.classList.toggle("live", n >= at(e.ji, e.d) && n < at(e.ji, e.f)); });
  }

  // ---------- Fiche d'un événement ----------
  const dlg = $("#detail");
  function openEv(e) {
    dlg.className = "feuille " + e.jour;
    const when = fmtJour(e.ji) + (base ? "" : "");
    $("#d-titre").textContent = e.titre;
    $("#d-heure").textContent = `${when}, de ${fmtH(e.d)} à ${fmtH(e.f)}` + (e.f > 1440 ? " (le lendemain)" : "");
    $("#d-lieu").textContent = e.lieu || "Lieu à confirmer"; $("#d-notes").textContent = e.notes || "";
    $("#d-notes").hidden = !e.notes; const b = $("#d-ics"); b.disabled = !base; b.onclick = () => dlIcs([e], e.titre);
    $("#d-ics-hint").hidden = !!base; dlg.showModal();
  }
  $("#d-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

  // ---------- Export agenda (.ics) ----------
  function dlIcs(list, nom) {
    const f = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const esc = s => String(s || "").replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
    const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IISE//Delegation//FR", "CALSCALE:GREGORIAN"];
    list.forEach(e => L.push("BEGIN:VEVENT", `UID:iise-${e.i}-${C.DATE_VENDREDI}@delegation`, `DTSTAMP:${now}`, `DTSTART:${f(at(e.ji, e.d))}`, `DTEND:${f(at(e.ji, e.f))}`, `SUMMARY:${esc(C.NOM_EVENEMENT + " – " + e.titre)}`, `LOCATION:${esc(e.lieu)}`, `DESCRIPTION:${esc(e.notes)}`, "END:VEVENT"));
    L.push("END:VCALENDAR");
    const a = el("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = (nom || "horaire").replace(/[^\w-]+/g, "_") + ".ics"; document.body.append(a); a.click(); a.remove();
  }
  $("#btn-ics-all").addEventListener("click", () => dlIcs(evs, "horaire-" + C.NOM_EVENEMENT));

  // ---------- Accueil ----------
  function renderAccueil() {
    if (!S.user) return; const box = $("#accueil"); box.textContent = "";
    box.append(el("h1", "salut", "Bonjour " + S.user.nom.split(" ")[0]));
    box.append(el("p", "sous", C.NOM_EVENEMENT + " · Délégation " + C.NOM_DELEGATION));
    const k = el("div", "carte maintenant");
    if (base) {
      const n = new Date(), cur = evs.filter(e => n >= at(e.ji, e.d) && n < at(e.ji, e.f)), nxt = evs.filter(e => at(e.ji, e.d) > n).sort((a, b) => at(a.ji, a.d) - at(b.ji, b.d))[0];
      if (cur.length) { k.append(el("div", "lbl", "En ce moment")); cur.forEach(e => k.append(el("div", "gros", e.titre), el("div", "pt", `Jusqu’à ${fmtH(e.f)}`))); }
      if (nxt) { k.append(el("div", "lbl" + (cur.length ? " sep" : ""), "À suivre")); k.append(el("div", cur.length ? "moyen" : "gros", nxt.titre), el("div", "pt", `Dans ${rel(at(nxt.ji, nxt.d) - n)} · ${fmtJour(nxt.ji)}, ${fmtH(nxt.d)}`)); }
      if (!cur.length && !nxt) { k.append(el("div", "gros", "Le congrès est terminé"), el("div", "pt", "Merci d’avoir été de la partie.")); }
    } else { k.append(el("div", "lbl", "Horaire"), el("div", "gros", "Vendredi au dimanche"), el("div", "pt", "Les dates seront affichées ici dès qu’elles sont confirmées.")); }
    const b = el("button", "lien", "Voir l’horaire complet"); b.dataset.go = "horaire"; k.append(b); box.append(k);

    const ann = [...S.msgs.annonces?.entries() || []].sort((a, b) => a[0] < b[0] ? -1 : 1).pop();
    const a = el("div", "carte annonce"); a.append(el("div", "lbl", "Dernière annonce"));
    if (ann) { a.append(el("div", "texte", ann[1].t), el("div", "pt", `${ann[1].n} · ${new Intl.DateTimeFormat("fr-CA", { weekday: "short", hour: "numeric", minute: "2-digit" }).format(ann[1].ts)}`)); }
    else a.append(el("div", "pt", "Aucune annonce pour le moment."));
    const b2 = el("button", "lien", "Ouvrir le canal"); b2.dataset.go = "canal"; a.append(b2); box.append(a);

    const n = S.members.length, p = el("div", "carte"); p.append(el("div", "lbl", "Délégation"), el("div", "gros", `${n} / ${C.TAILLE_DELEGATION} inscrits`));
    const bar = el("div", "barre"); const fill = el("i"); fill.style.width = Math.min(100, n / C.TAILLE_DELEGATION * 100) + "%"; bar.append(fill); p.append(bar);
    const b3 = el("button", "lien", "Voir les membres"); b3.dataset.go = "delegation"; p.append(b3); box.append(p);
  }

  // ---------- Canal ----------
  const canalDef = id => C.CANAUX.find(c => c.id === id);
  const canWrite = () => !canalDef(S.canal).annonces || S.user.admin;
  const unread = id => { const seen = S.seen[id] || ""; let n = 0; S.msgs[id].forEach((m, k) => { if (k > seen && m.id !== S.user.id) n++; }); return n; };
  function renderChips() {
    const box = $("#chips"); box.textContent = "";
    C.CANAUX.forEach(c => { const b = el("button", "chip"); b.setAttribute("aria-pressed", c.id === S.canal); b.append(el("span", null, c.nom)); const u = S.user ? unread(c.id) : 0; if (u && c.id !== S.canal) b.append(el("em", "pastille", u > 9 ? "9+" : u)); b.addEventListener("click", () => { S.canal = c.id; renderChips(); renderMsgs(true); markSeen(); }); box.append(b); });
    const tot = S.user ? C.CANAUX.reduce((a, c) => a + (c.id === S.canal && S.vue === "canal" ? 0 : unread(c.id)), 0) : 0;
    const nb = $("#badge"); nb.hidden = !tot; nb.textContent = tot > 9 ? "9+" : tot;
    const w = canWrite(); const ta = $("#msg-in"); ta.disabled = !w; ta.placeholder = w ? "Écrire un message" : "Seuls les chefs de délégation écrivent ici"; $("#msg-go").disabled = !w;
  }
  function markSeen() { if (S.vue !== "canal") return; const ks = [...S.msgs[S.canal].keys()].sort(); if (ks.length) { S.seen[S.canal] = ks[ks.length - 1]; LS.set("iise.seen", S.seen); } renderChips(); }
  const linkify = (p, t) => { t.split(/(https?:\/\/[^\s]+)/g).forEach((x, i) => { if (i % 2) { const a = el("a", null, x); a.href = x; a.target = "_blank"; a.rel = "noopener noreferrer"; p.append(a); } else p.append(document.createTextNode(x)); }); };
  function renderMsgs(force) {
    const box = $("#msgs"); const near = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
    const entries = [...S.msgs[S.canal].entries()].sort((a, b) => a[0] < b[0] ? -1 : 1); box.textContent = "";
    if (!entries.length) box.append(el("p", "vide", S.canal === "annonces" ? "Aucune annonce pour le moment." : "Aucun message. Lancez la discussion."));
    let last = ""; const fd = new Intl.DateTimeFormat("fr-CA", { weekday: "long", day: "numeric", month: "long" }), ft = new Intl.DateTimeFormat("fr-CA", { hour: "2-digit", minute: "2-digit" });
    entries.forEach(([k, m]) => {
      const d = fd.format(m.ts); if (d !== last) { last = d; box.append(el("div", "jour-sep", d === fd.format(Date.now()) ? "Aujourd’hui" : d)); }
      const mine = m.id === S.user.id, w = el("div", "msg " + (mine ? "moi" : "autre") + (m.a ? " chef" : ""));
      if (!mine) { const n = el("div", "nom", m.n); if (m.a) n.append(el("span", "badge-chef", "chef")); w.append(n); }
      const bu = el("div", "bulle"); linkify(bu, m.t); w.append(bu);
      const meta = el("div", "meta", ft.format(m.ts));
      if (mine || S.user.admin) { const x = el("button", "suppr", "Supprimer"); x.addEventListener("click", async () => { if (!confirm("Supprimer ce message ?")) return; try { await Store.del(`msgs/${S.canal}/${k}`); S.msgs[S.canal].delete(k); renderMsgs(); } catch {} }); meta.append(x); }
      w.append(meta); box.append(w);
    });
    if (force || near) box.scrollTop = box.scrollHeight;
  }
  $("#compose").addEventListener("submit", async e => {
    e.preventDefault(); const ta = $("#msg-in"), t = ta.value.trim(); if (!t || !canWrite()) return; ta.value = ""; ta.style.height = "";
    const m = { id: S.user.id, n: S.user.nom, t, ts: Date.now(), a: !!S.user.admin };
    try { const k = await Store.push("msgs/" + S.canal, m); S.msgs[S.canal].set(k, m); renderMsgs(true); markSeen(); setOnline(true); }
    catch { ta.value = t; setOnline(false); }
  });
  $("#msg-in").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && innerWidth >= 900) { e.preventDefault(); $("#compose").requestSubmit(); } });
  $("#msg-in").addEventListener("input", e => { e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; });

  function setOnline(v) { S.online = v; $("#hors-ligne").hidden = v; }
  function merge(id, entries) {
    const map = S.msgs[id]; const keys = new Set(entries.map(e => e[0])); const fresh = []; let ch = false;
    entries.forEach(([k, v]) => { if (!map.has(k)) { map.set(k, v); fresh.push([k, v]); ch = true; } });
    const min = entries.length ? entries[0][0] : "\uffff"; [...map.keys()].forEach(k => { if (k >= min && !keys.has(k)) { map.delete(k); ch = true; } });
    return { ch, fresh };
  }
  async function poll() {
    if (!S.user) return; S.tick++;
    try {
      for (const c of C.CANAUX) {
        if (!S.first && c.id !== S.canal && S.tick % 4) continue;
        const entries = await Store.recent("msgs/" + c.id, S.first ? 150 : 40); const { ch, fresh } = merge(c.id, entries);
        if (S.first && !(c.id in S.seen) && entries.length) S.seen[c.id] = entries[entries.length - 1][0];
        if (!S.first) fresh.filter(([, m]) => m.id !== S.user.id).forEach(([, m]) => notify(c, m));
        if (ch) { if (c.id === S.canal && S.vue === "canal") { renderMsgs(); markSeen(); } if (c.id === "annonces") renderAccueil(); }
      }
      LS.set("iise.seen", S.seen); S.first = false; renderChips(); setOnline(true);
    } catch { setOnline(false); }
  }
  function notify(c, m) {
    if (!document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
    const o = { body: m.t.slice(0, 140), icon: "icons/icon-192.png", tag: "iise-" + c.id };
    navigator.serviceWorker?.ready.then(r => r.showNotification(`${m.n} · ${c.nom}`, o)).catch(() => { try { new Notification(`${m.n} · ${c.nom}`, o); } catch {} });
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S.user) poll(); });

  // ---------- Délégation ----------
  function renderDeleg() {
    if (!S.user) return; const box = $("#deleg"); box.textContent = "";
    const n = S.members.length; const head = el("div", "carte"); head.append(el("div", "lbl", "Membres inscrits"), el("div", "gros", `${n} / ${C.TAILLE_DELEGATION}`));
    const bar = el("div", "barre"), f = el("i"); f.style.width = Math.min(100, n / C.TAILLE_DELEGATION * 100) + "%"; bar.append(f); head.append(bar);
    head.append(el("div", "pt", n < C.TAILLE_DELEGATION ? `Il en manque ${C.TAILLE_DELEGATION - n}. Partagez le code de délégation.` : "Toute la délégation est inscrite.")); box.append(head);
    const ul = el("ul", "membres"); const now = Date.now();
    [...S.members].sort((a, b) => (b.a - a.a) || a.n.localeCompare(b.n, "fr")).forEach(m => {
      const li = el("li"); const on = now - (m.vu || 0) < 180000; const dot = el("i", "pt-on" + (on ? " on" : "")); dot.title = on ? "En ligne" : "Hors ligne";
      const nm = el("div", "who"); nm.append(el("strong", null, m.n + (m.id === S.user.id ? " (vous)" : ""))); if (m.a) nm.append(el("span", "badge-chef", "chef"));
      li.append(dot, nm); if (m.tel) { const a = el("a", "tel", m.tel); a.href = "tel:" + m.tel.replace(/[^\d+]/g, ""); li.append(a); } ul.append(li);
    }); box.append(ul);
    const pf = el("div", "carte"); pf.append(el("div", "lbl", "Mon profil"), el("div", "moyen", S.user.nom + (S.user.admin ? " · chef de délégation" : "")));
    if ("Notification" in window && Notification.permission !== "granted") { const b = el("button", "btn sec", "Activer les notifications"); b.addEventListener("click", async () => { await Notification.requestPermission(); renderDeleg(); }); pf.append(b); }
    const a = el("a", "btn sec", "Installer l’application"); a.href = "install.html"; pf.append(a);
    const o = el("button", "btn sec", "Se déconnecter"); o.addEventListener("click", () => confirm("Se déconnecter de la délégation ?") && logout()); pf.append(o); box.append(pf);
  }

  // ---------- Init ----------
  if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
  const saved = LS.get("iise.user");
  if (saved && saved.code) { S.user = saved; Store.init(saved.code); start(); }
  else { $("#f-code").value = new URLSearchParams(location.search).get("code") || ""; showLogin(); }
})();
