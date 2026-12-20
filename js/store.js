// Stockage : Firebase Realtime Database (REST) ou mode démo local.
// Les données d'une délégation vivent sous /d/<code>/ : le code agit comme secret.
(function () {
  const slug = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  const Firebase = {
    base: "",
    init(code) { this.base = window.APP_CONFIG.FIREBASE_URL.replace(/\/+$/, "") + "/d/" + slug(code); },
    async req(path, method = "GET", body, qs = "") {
      const r = await fetch(`${this.base}/${path}.json${qs}`, {
        method, headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      if (!r.ok) throw new Error("Réseau " + r.status);
      return r.json();
    },
    get(p) { return this.req(p); },
    set(p, v) { return this.req(p, "PUT", v); },
    patch(p, v) { return this.req(p, "PATCH", v); },
    del(p) { return this.req(p, "DELETE"); },
    async push(p, v) { const r = await this.req(p, "POST", v); return r.name; },
    async recent(p, n) {
      const d = await this.req(p, "GET", undefined, `?orderBy=%22%24key%22&limitToLast=${n}`);
      return d ? Object.entries(d).sort((a, b) => (a[0] < b[0] ? -1 : 1)) : [];
    }
  };

  const Demo = {
    key: "", tree: {},
    init(code) { this.key = "iise.demo." + slug(code); },
    load() { try { return JSON.parse(localStorage.getItem(this.key)) || {}; } catch { return {}; } },
    save(t) { try { localStorage.setItem(this.key, JSON.stringify(t)); } catch {} },
    node(t, p, create) {
      let n = t; for (const s of p.split("/").filter(Boolean)) { if (n[s] == null || typeof n[s] !== "object") { if (!create) return undefined; n[s] = {}; } n = n[s]; } return n;
    },
    async get(p) { const t = this.load(); const parts = p.split("/").filter(Boolean); let n = t; for (const s of parts) { if (n == null) return null; n = n[s]; } return n ?? null; },
    async set(p, v) { const t = this.load(); const parts = p.split("/").filter(Boolean); const last = parts.pop(); const par = this.node(t, parts.join("/"), true); par[last] = v; this.save(t); },
    async patch(p, v) { const t = this.load(); const n = this.node(t, p, true); Object.assign(n, v); this.save(t); },
    async del(p) { const t = this.load(); const parts = p.split("/").filter(Boolean); const last = parts.pop(); const par = this.node(t, parts.join("/"), false); if (par) delete par[last]; this.save(t); },
    async push(p, v) { const k = Date.now().toString(36).padStart(9, "0") + Math.random().toString(36).slice(2, 6); await this.set(p + "/" + k, v); return k; },
    async recent(p, n) { const d = await this.get(p); return d ? Object.entries(d).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-n) : []; }
  };

  window.Store = {
    slug,
    demo: !window.APP_CONFIG.FIREBASE_URL,
    init(code) { const b = this.demo ? Demo : Firebase; b.init(code); Object.assign(this, { get: b.get.bind(b), set: b.set.bind(b), patch: b.patch.bind(b), del: b.del.bind(b), push: b.push.bind(b), recent: b.recent.bind(b) }); }
  };
})();
