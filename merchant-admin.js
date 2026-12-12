// إدارة بوابة المحلات من الأدمن: الموافقة عالمنتجات، الحدود، والحسابات.
// كل شي بيمرق من Cloud Function «merchantAdmin» (للأدمن بس).
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const PORTAL_URL = location.href.replace(/[^/]*$/, "") + "merchant.html";
  let data = null;

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const price = (p, cur) => {
    const n = Number(String(p || "").replace(/[^\d.]/g, ""));
    return !n ? "" : cur === "USD" ? "$" + n.toLocaleString("en-US") : n.toLocaleString("en-US") + " ل.ل.";
  };
  function note(text, kind) {
    const el = $("mpMsg");
    el.textContent = text || "";
    el.style.color = kind === "err" ? "var(--v2-danger-text)" : "var(--v2-success-text)";
  }
  // رسالة جنب الزر نفسو (الرسالة الفوق ما بتبيّن إذا كنت نازل بالصفحة)
  function inline(btn, text, kind) {
    let el = btn.parentElement.querySelector(".mp-inline-msg");
    if (!el) { el = document.createElement("p"); el.className = "mp-inline-msg"; el.style.cssText = "margin:8px 0 0;font-weight:700;font-size:14px"; btn.insertAdjacentElement("afterend", el); }
    el.textContent = text;
    el.style.color = kind === "err" ? "var(--v2-danger-text, #b42318)" : "var(--v2-success-text, #146c2e)";
  }
  async function call(payload) {
    await auth.currentUser.getIdToken();
    const fn = firebase.app().functions("us-central1").httpsCallable("merchantAdmin", { timeout: 130000 });
    return (await fn(payload)).data;
  }

  // حالة التنظيم (بتضل بين التحديثات)
  const ui = { q: "", filter: "all", sort: "visits", open: new Set() };
  const pendingOf = (id) => data.pending.filter((p) => p.storeId === id).length;
  const FILTERS = [
    ["all", "الكل", () => true],
    ["acc", "عندن حساب", (s) => s.accounts.length > 0],
    ["noacc", "بلا حساب", (s) => s.accounts.length === 0 && s.active],
    ["pending", "بانتظار الموافقة", (s) => pendingOf(s.id) > 0],
    ["hidden", "مخبّيين", (s) => !s.active],
  ];
  const SORTS = { visits: "الأكتر زيارات", name: "حسب الاسم", newest: "الأجدد" };
  const norm = (v) => String(v || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

  function render() {
    const root = $("merchantPortalRoot");
    const pending = data.pending;
    const st = data.stores, live = st.filter((s) => s.active);
    root.innerHTML = `
      <div class="mp-link">
        <span>رابط البوابة لأصحاب المحلات:</span>
        <a href="${esc(PORTAL_URL)}" target="_blank" rel="noopener">${esc(PORTAL_URL)}</a>
        <button type="button" class="ai-small-btn" id="mpCopy">انسخ</button>
      </div>

      <div class="mp-summary">
        <span><b>${live.length}</b> محل شغّال</span>
        <span><b>${live.filter((s) => s.accounts.length).length}</b> عندن حساب</span>
        <span class="${live.filter((s) => !s.accounts.length).length ? "warn" : ""}"><b>${live.filter((s) => !s.accounts.length).length}</b> بلا حساب</span>
        <span class="${pending.length ? "warn" : ""}"><b>${pending.length}</b> منتج بانتظار الموافقة</span>
        ${st.length - live.length ? `<span><b>${st.length - live.length}</b> مخبّى</span>` : ""}
      </div>

      ${pending.length ? `<h3 class="mp-h">بانتظار الموافقة <span class="mp-count">${pending.length}</span></h3>
      <div class="mp-pending">
        ${pending.map((p) => `
          <div class="mp-pitem" data-id="${esc(p.id)}">
            ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" />` : '<div class="mp-noimg"></div>'}
            <div class="mp-pinfo">
              <strong>${esc(p.title)}</strong>
              <span>${esc(price(p.price, p.currency))} · ${esc(p.storeName)}${p.section ? " · " + esc(p.section) : ""}</span>
              <small>${p.createdAt ? new Date(p.createdAt).toLocaleString("ar-LB", { dateStyle: "short", timeStyle: "short" }) : ""}</small>
            </div>
            <div class="mp-pbtns">
              <button type="button" class="mp-ok" data-review="1">✓ وافق</button>
              <button type="button" class="mp-no" data-review="0">✕ رفض</button>
            </div>
          </div>`).join("")}
      </div>` : ""}

      <h3 class="mp-h">المحلات والحسابات</h3>
      <div class="mp-tools">
        <input type="search" id="mpSearch" placeholder="🔍 دوّر على محل أو إيميل…" value="${esc(ui.q)}" />
        <select id="mpSort">${Object.entries(SORTS).map(([k, t]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>${t}</option>`).join("")}</select>
      </div>
      <div class="mp-filters">
        ${FILTERS.map(([k, t, fn]) => `<button type="button" class="mp-chip ${ui.filter === k ? "on" : ""}" data-filter="${k}">${t} <small>${st.filter(fn).length}</small></button>`).join("")}
      </div>
      <div class="mp-stores" id="mpList"></div>`;
    renderList();
  }

  function renderList() {
    const list = $("mpList");
    if (!list) return;
    const fn = (FILTERS.find((f) => f[0] === ui.filter) || FILTERS[0])[2];
    const q = norm(ui.q.trim());
    let rows = data.stores.filter(fn).filter((s) => !q || norm(s.title + " " + s.id + " " + s.accounts.map((a) => a.email + " " + a.name).join(" ")).includes(q));
    const visits = (s) => (s.link ? s.link.month.visit : 0);
    rows.sort((a, b) => (a.active === b.active ? 0 : a.active ? -1 : 1)
      || (ui.sort === "name" ? String(a.title).localeCompare(String(b.title), "ar")
        : ui.sort === "newest" ? (b.createdAt - a.createdAt) || (b.order - a.order)
        : visits(b) - visits(a) || String(a.title).localeCompare(String(b.title), "ar")));
    list.innerHTML = rows.length ? rows.map(storeRow).join("") : '<p class="hint">ما في محلات هيك.</p>';
  }

  function storeRow(s) {
    const lim = s.plan.founder || !s.plan.limit ? `${s.used} · بلا حد` : `${s.used} من ${s.plan.limit}`;
    const full = !s.plan.founder && s.plan.limit && s.used >= s.plan.limit;
    const pend = pendingOf(s.id);
    const L = s.link ? s.link.month : { visit: 0, whatsapp: 0, download: 0, product: 0 };
    return `
          <details class="mp-store ${s.active ? "" : "is-hidden"}" data-store="${esc(s.id)}" ${ui.open.has(s.id) ? "open" : ""}>
            <summary class="mp-row">
              ${s.logo ? `<img class="mp-logo" src="${esc(s.logo)}" alt="" loading="lazy" />` : '<span class="mp-logo"></span>'}
              <span class="mp-name"><strong>${esc(s.title)}</strong><small dir="ltr">${esc(s.id)}</small></span>
              <span class="mp-tags">
                ${!s.active ? '<span class="mp-tag off">مخبّى</span>' : ""}
                ${pend ? `<span class="mp-tag warn">⏳ ${pend}</span>` : ""}
                <span class="mp-tag ${full ? "warn" : ""}" title="المنتجات من الحد">📦 ${lim}</span>
                <span class="mp-tag" title="فتحوا الرابط هالشهر">👁 ${L.visit}</span>
                <span class="mp-dot ${s.accounts.length ? "on" : ""}" title="${s.accounts.length ? "عندو حساب تاجر" : "ما عندو حساب"}"></span>
              </span>
            </summary>
            <div class="mp-body">
            <div class="mp-lstats">
              <span title="فتحوا رابط المحل">👁 ${L.visit}</span>
              <span title="كبسوا واتساب">💬 ${L.whatsapp}</span>
              <span title="كبسوا تنزيل التطبيق">⬇ ${L.download}</span>
              <span title="فتحوا منتج">🛍 ${L.product}</span>
              <small>هالشهر من رابط المحل</small>
              <button type="button" class="ai-small-btn" data-copy-link="${esc(s.id)}">انسخ رابط المحل</button>
            </div>
            <div class="mp-plan">
              <label class="ai-check"><input type="checkbox" data-f="founder" ${s.plan.founder ? "checked" : ""}/> محل مؤسّس (بلا حد)</label>
              <label class="mp-limit">الحد <input type="number" min="0" max="10000" data-f="limit" value="${s.plan.founder ? 0 : s.plan.limit}" ${s.plan.founder ? "disabled" : ""}/> <small>(0 = بلا حد)</small></label>
              <label class="ai-check"><input type="checkbox" data-f="auto" ${s.plan.autoPublish ? "checked" : ""}/> نشر مباشر بلا مراجعة</label>
              <button type="button" class="ai-small-btn" data-save-plan>احفظ</button>
            </div>
            <div class="mp-accounts">
              ${s.accounts.length ? s.accounts.map((a) => `
                <div class="mp-acc" data-uid="${esc(a.uid)}">
                  <span>${esc(a.email)}${a.name ? " · " + esc(a.name) : ""}</span>
                  <span class="mp-state ${a.active ? "on" : "off"}">${a.active ? "شغّال" : "موقوف"}</span>
                  <button type="button" class="ai-small-btn" data-acc-toggle="${a.active ? "0" : "1"}">${a.active ? "وقّف" : "شغّل"}</button>
                  <button type="button" class="ai-small-btn" data-acc-pass>كلمة سر جديدة</button>
                </div>`).join("") : '<p class="hint">ما في حساب لهالمحل بعد.</p>'}
              <details class="mp-new">
                <summary>+ حساب جديد لهالمحل</summary>
                <div class="mp-new-form">
                  <input type="text" data-n="name" placeholder="اسم صاحب المحل" />
                  <input type="email" data-n="email" placeholder="الإيميل" dir="ltr" />
                  <input type="text" data-n="password" placeholder="كلمة سر (8 أحرف عالأقل)" dir="ltr" />
                  <button type="button" class="ai-primary-btn" data-create>افتح الحساب</button>
                </div>
              </details>
            </div>
            </div>
          </details>`;
  }

  // بحث وترتيب وفتح/سكّر
  document.addEventListener("input", (e) => { if (e.target.id === "mpSearch") { ui.q = e.target.value; renderList(); } });
  document.addEventListener("change", (e) => { if (e.target.id === "mpSort") { ui.sort = e.target.value; renderList(); } });
  document.addEventListener("toggle", (e) => {
    const d = e.target;
    if (d.classList && d.classList.contains("mp-store")) { if (d.open) ui.open.add(d.dataset.store); else ui.open.delete(d.dataset.store); }
  }, true);

  async function load() {
    note("عم يحمّل…");
    try {
      data = await call({ action: "overview" });
      render();
      note("");
    } catch (error) {
      note(error.message || "صار خطأ.", "err");
    }
  }

  document.addEventListener("click", async (e) => {
    const root = $("merchantPortalRoot");
    if (!root || !root.contains(e.target)) return;

    const copyLink = e.target.closest("[data-copy-link]");
    if (copyLink) {
      const url = "https://matajer-group.web.app/" + encodeURIComponent(copyLink.dataset.copyLink);
      try { await navigator.clipboard.writeText(url); note("انسخ رابط المحل ✅ " + url); } catch (_) { note(url); }
      return;
    }

    const chip = e.target.closest("[data-filter]");
    if (chip) {
      ui.filter = chip.dataset.filter;
      document.querySelectorAll("#merchantPortalRoot [data-filter]").forEach((b) => b.classList.toggle("on", b === chip));
      renderList();
      return;
    }

    if (e.target.id === "mpCopy") {
      try { await navigator.clipboard.writeText(PORTAL_URL); note("انسخ الرابط ✅"); } catch (_) { note(PORTAL_URL); }
      return;
    }

    const rev = e.target.closest("[data-review]");
    if (rev) {
      const item = rev.closest("[data-id]");
      const approve = rev.dataset.review === "1";
      let noteText = "";
      if (!approve) {
        noteText = prompt("ليش رفضتو؟ (صاحب المحل بيشوف السبب)", "الصورة مش واضحة") || "";
        if (!noteText) return;
      }
      item.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      try {
        const r = await call({ action: "review", id: item.dataset.id, approve, note: noteText });
        note(r.message);
        await load();
      } catch (error) {
        note(error.message, "err");
        item.querySelectorAll("button").forEach((b) => { b.disabled = false; });
      }
      return;
    }

    const store = e.target.closest("[data-store]");
    if (!store) return;
    const storeId = store.dataset.store;

    if (e.target.matches('[data-f="founder"]')) {
      store.querySelector('[data-f="limit"]').disabled = e.target.checked;
      return;
    }

    if (e.target.matches("[data-save-plan]")) {
      const founder = store.querySelector('[data-f="founder"]').checked;
      const limit = Number(store.querySelector('[data-f="limit"]').value || 0);
      const auto = store.querySelector('[data-f="auto"]').checked;
      e.target.disabled = true;
      try {
        await call({ action: "setPlan", storeId, founder, productLimit: founder ? 0 : limit, autoPublish: auto });
        note("انحفظ ✅");
        await load();
      } catch (error) { note(error.message, "err"); e.target.disabled = false; }
      return;
    }

    if (e.target.matches("[data-create]")) {
      const get = (n) => store.querySelector(`[data-n="${n}"]`).value.trim();
      e.target.disabled = true;
      try {
        const r = await call({ action: "createAccount", storeId, name: get("name"), email: get("email"), password: get("password") });
        const ok = r && r.linked
          ? "هالإيميل كان إلو حساب بالتطبيق، وصار حساب تاجر ✅ بيفوت بكلمة السر تبعو، أو اكبس «كلمة سر جديدة» واعطيه وحدة."
          : "انفتح الحساب ✅ ابعت لصاحب المحل الرابط والإيميل وكلمة السر.";
        inline(e.target, ok);
        note(ok);
        await load();
      } catch (error) { inline(e.target, error.message || "صار خطأ.", "err"); note(error.message, "err"); e.target.disabled = false; }
      return;
    }

    const acc = e.target.closest("[data-uid]");
    if (acc && e.target.matches("[data-acc-toggle]")) {
      e.target.disabled = true;
      try {
        await call({ action: "setAccountActive", uid: acc.dataset.uid, active: e.target.dataset.accToggle === "1" });
        note("تمّ ✅");
        await load();
      } catch (error) { note(error.message, "err"); e.target.disabled = false; }
      return;
    }
    if (acc && e.target.matches("[data-acc-pass]")) {
      const pass = prompt("كلمة السر الجديدة (8 أحرف عالأقل):");
      if (!pass) return;
      try {
        await call({ action: "resetPassword", uid: acc.dataset.uid, password: pass });
        note("تغيّرت كلمة السر ✅ ابعتها لصاحب المحل.");
      } catch (error) { note(error.message, "err"); }
    }
  });

  window.openMerchantPortalAdmin = load;
})();
