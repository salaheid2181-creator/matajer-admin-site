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

  function render() {
    const root = $("merchantPortalRoot");
    const pending = data.pending;
    root.innerHTML = `
      <div class="mp-link">
        <span>رابط البوابة لأصحاب المحلات:</span>
        <a href="${esc(PORTAL_URL)}" target="_blank" rel="noopener">${esc(PORTAL_URL)}</a>
        <button type="button" class="ai-small-btn" id="mpCopy">انسخ</button>
      </div>

      <h3 class="mp-h">بانتظار الموافقة <span class="mp-count">${pending.length}</span></h3>
      <div class="mp-pending">
        ${pending.length ? pending.map((p) => `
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
          </div>`).join("") : '<p class="hint">ما في منتجات بانتظار الموافقة.</p>'}
      </div>

      <h3 class="mp-h">المتاجر والحسابات</h3>
      <div class="mp-stores">
        ${data.stores.map((s) => `
          <div class="mp-store" data-store="${esc(s.id)}">
            <div class="mp-store-head">
              <strong>${esc(s.title)}</strong>
              <span class="mp-used">${s.plan.founder || !s.plan.limit ? `${s.used} منتج · بلا حد` : `${s.used} من ${s.plan.limit}`}</span>
            </div>
            <div class="mp-lstats">
              <span title="فتحوا رابط المحل">👁 ${s.link ? s.link.month.visit : 0}</span>
              <span title="كبسوا واتساب">💬 ${s.link ? s.link.month.whatsapp : 0}</span>
              <span title="كبسوا تنزيل التطبيق">⬇ ${s.link ? s.link.month.download : 0}</span>
              <span title="فتحوا منتج">🛍 ${s.link ? s.link.month.product : 0}</span>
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
          </div>`).join("")}
      </div>`;
  }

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
