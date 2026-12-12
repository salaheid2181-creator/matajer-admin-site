// بوابة المحلات: صاحب المحل بيزيد ويعدّل ويخبّي منتجاتو.
// كل شي بيمرق من Cloud Function «merchantPortal» (السيرفر بيتحقق من المحل والحد).
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const state = { me: null, filter: "all", photos: [], editing: null, busy: false };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function msg(id, text, kind) {
    const el = $(id);
    el.textContent = text || "";
    el.className = "m-msg" + (kind ? " " + kind : "");
  }
  function show(id) {
    ["mLogin", "mHome", "mForm", "mLoading"].forEach((x) => { $(x).hidden = x !== id; });
    window.scrollTo({ top: 0 });
  }
  function errText(e) {
    if (!e) return "صار خطأ.";
    if (e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" || e.code === "auth/user-not-found") return "الإيميل أو كلمة السر غلط.";
    if (e.code === "auth/too-many-requests") return "محاولات كتير. استنّى شوي وجرّب.";
    if (e.code === "auth/user-disabled") return "حسابك موقوف. احكي مع متاجر غروب.";
    return e.message || "صار خطأ.";
  }
  async function call(payload) {
    await auth.currentUser.getIdToken();
    const fn = firebase.app().functions("us-central1").httpsCallable("merchantPortal", { timeout: 130000 });
    return (await fn(payload)).data;
  }
  function price(p, cur) {
    const n = Number(String(p || "").replace(/[^\d.]/g, ""));
    if (!n) return "";
    return cur === "USD" ? "$" + n.toLocaleString("en-US") : n.toLocaleString("en-US") + " ل.ل.";
  }

  // ---------------- الدخول ----------------
  $("mLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("mLoginBtn").disabled = true;
    msg("mLoginMsg", "عم يفوت…");
    try {
      await auth.signInWithEmailAndPassword($("mEmail").value.trim(), $("mPassword").value);
    } catch (error) {
      msg("mLoginMsg", errText(error), "err");
    } finally {
      $("mLoginBtn").disabled = false;
    }
  });
  $("mLogout").addEventListener("click", () => auth.signOut());

  auth.onAuthStateChanged(async (user) => {
    $("mLogout").hidden = !user;
    if (!user) { $("mStoreName").textContent = "متاجر غروب"; show("mLogin"); return; }
    show("mLoading");
    try {
      await loadMe();
      show("mHome");
    } catch (error) {
      await auth.signOut();
      show("mLogin");
      msg("mLoginMsg", errText(error), "err");
    }
  });

  // ---------------- الرئيسية ----------------
  async function loadMe() {
    state.me = await call({ action: "me" });
    const me = state.me;
    $("mStoreName").textContent = me.store.title;
    const unlimited = !me.plan.limit;
    $("mUsed").textContent = unlimited ? `${me.used} منتج` : `${me.used} من ${me.plan.limit}`;
    const pct = unlimited ? 100 : Math.min(100, Math.round((me.used / me.plan.limit) * 100));
    $("mBarFill").style.width = pct + "%";
    $("mBarFill").parentElement.classList.toggle("full", !unlimited && me.used >= me.plan.limit);
    $("mLimitText").textContent = unlimited
      ? (me.plan.founder ? "محل مؤسّس: بلا حد للمنتجات ⭐" : "بلا حد للمنتجات")
      : me.used >= me.plan.limit
        ? "وصلت للحد المجاني. خبّي منتج قديم لتزيد جديد، أو احكي مع متاجر غروب لمساحة أكبر."
        : `باقي إلك ${me.plan.limit - me.used} منتج ببلاش. (المنتجات المخبّاية ما بتنحسب)`;
    $("mOrdersMonth").textContent = me.orders.month;
    $("mOrdersTotal").textContent = me.orders.total;
    renderLink();
    renderList();
    fillSections();
  }

  // ---------------- رابط المحل ----------------
  const linkUrl = () => "https://matajer-group.web.app/" + encodeURIComponent(state.me.store.id);
  function renderLink() {
    const l = state.me.link || { month: {}, total: {} };
    $("mLVisit").textContent = l.month.visit || 0;
    $("mLWa").textContent = l.month.whatsapp || 0;
    $("mLDl").textContent = l.month.download || 0;
    $("mLProd").textContent = l.month.product || 0;
    $("mLTotal").textContent = `من الأول: ${l.total.visit || 0} فتحوا الرابط، ${l.total.whatsapp || 0} كبسوا واتساب.`;
    $("mLinkUrl").value = linkUrl();
    $("mLinkMine").href = linkUrl() + "?me=1";
  }
  $("mLinkCopy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(linkUrl()); $("mLinkCopy").textContent = "انسخ ✓"; } catch (_) { $("mLinkUrl").select(); }
    setTimeout(() => { $("mLinkCopy").textContent = "انسخ"; }, 1500);
  });
  $("mLinkShare").addEventListener("click", async () => {
    const text = `محلّنا ${state.me.store.title} صار على تطبيق متاجر غروب 👇`;
    if (navigator.share) { try { await navigator.share({ title: state.me.store.title, text, url: linkUrl() }); } catch (_) { /* انلغى */ } }
    else window.open("https://wa.me/?text=" + encodeURIComponent(text + "\n" + linkUrl()), "_blank");
  });
  $("mLinkQr").addEventListener("click", () => {
    const box = $("mQrBox");
    box.hidden = !box.hidden;
    if (box.hidden || !window.QRCode) return;
    $("mQr").innerHTML = "";
    new QRCode($("mQr"), { text: linkUrl(), width: 220, height: 220, colorDark: "#0E3B3A", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
    setTimeout(() => {
      const c = $("mQr").querySelector("canvas");
      if (c) $("mQrDl").href = c.toDataURL("image/png");
    }, 200);
  });

  document.querySelector(".m-filter").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (!b) return;
    state.filter = b.dataset.filter;
    document.querySelectorAll(".m-filter button").forEach((x) => x.classList.toggle("on", x === b));
    renderList();
  });

  function statusOf(p) {
    if (p.reviewStatus === "pending") return ["pending", "بانتظار الموافقة"];
    if (p.reviewStatus === "rejected") return ["rejected", "انرفض"];
    return p.active ? ["live", "ظاهر"] : ["hidden", "مخبّى"];
  }

  function renderList() {
    const list = $("mList");
    let items = state.me.products;
    if (state.filter === "pending") items = items.filter((p) => p.reviewStatus === "pending");
    if (state.filter === "hidden") items = items.filter((p) => !p.active && p.reviewStatus !== "pending");
    if (!items.length) { list.innerHTML = '<p class="m-empty">ما في منتجات هون.</p>'; return; }
    list.innerHTML = items.map((p, i) => {
      const [cls, label] = statusOf(p);
      const canToggle = p.reviewStatus !== "pending" && p.reviewStatus !== "rejected";
      return `<div class="m-item" data-i="${state.me.products.indexOf(p)}">
        ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" />` : '<div class="m-noimg"></div>'}
        <div class="m-info">
          <div class="m-name">${esc(p.title)}</div>
          <div class="m-sub">${esc(price(p.price, p.currency))}${p.section ? " · " + esc(p.section) : ""}<span class="m-chip ${cls}">${label}</span></div>
          ${p.reviewStatus === "rejected" && p.reviewNote ? `<div class="m-note">السبب: ${esc(p.reviewNote)}</div>` : ""}
          <div class="m-actions">
            <button type="button" data-act="edit">تعديل</button>
            ${canToggle ? `<button type="button" data-act="toggle">${p.active ? "خبّي" : "رجّعو يبيّن"}</button>` : ""}
            ${p.active ? `<button type="button" data-act="star" class="${p.featured ? "m-star on" : "m-star"}">${p.featured ? "⭐ مميّز" : "☆ ميّزو"}</button>` : ""}
          </div>
        </div>
      </div>`;
    }).join("");
  }

  $("mList").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || state.busy) return;
    const p = state.me.products[Number(b.closest(".m-item").dataset.i)];
    if (b.dataset.act === "edit") return openForm(p);
    if (b.dataset.act === "star") {
      state.busy = true;
      b.disabled = true;
      try {
        const r = await call({ action: "setFeatured", path: p.path, featured: !p.featured });
        msg("mHomeMsg", r.message, "ok");
        await loadMe();
      } catch (error) {
        msg("mHomeMsg", errText(error), "err");
        b.disabled = false;
      } finally {
        state.busy = false;
      }
      return;
    }
    if (b.dataset.act === "toggle") {
      state.busy = true;
      b.disabled = true;
      try {
        const r = await call({ action: "setVisible", path: p.path, visible: !p.active });
        msg("mHomeMsg", r.message, "ok");
        await loadMe();
      } catch (error) {
        msg("mHomeMsg", errText(error), "err");
        b.disabled = false;
      } finally {
        state.busy = false;
      }
    }
  });

  // ---------------- الفورم ----------------
  $("mAddBtn").addEventListener("click", () => {
    const me = state.me;
    if (me.plan.limit && me.used >= me.plan.limit) {
      msg("mHomeMsg", "وصلت للحد. خبّي منتج قديم أول، أو احكي مع متاجر غروب لمساحة أكبر.", "err");
      return;
    }
    openForm(null);
  });
  $("mFormClose").addEventListener("click", () => { show("mHome"); });

  function fillSections() {
    const sel = $("fSection");
    const secs = state.me.sections;
    sel.innerHTML = '<option value="">بدون قسم</option>' + secs.map((s) => `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join("");
    if (secs.length === 1) sel.value = secs[0].id;
    fillGroups();
  }
  function fillGroups() {
    const sec = state.me.sections.find((s) => s.id === $("fSection").value);
    const groups = sec ? sec.groups : [];
    $("fGroupLabel").hidden = !groups.length;
    $("fGroup").innerHTML = '<option value="">بدون مجموعة</option>' + groups.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join("");
  }
  $("fSection").addEventListener("change", fillGroups);
  $("fOffer").addEventListener("change", () => {
    $("fSectionLabel").hidden = $("fOffer").checked;
    if ($("fOffer").checked) $("fGroupLabel").hidden = true; else fillGroups();
  });

  function openForm(p) {
    state.editing = p;
    state.photos = [];
    renderThumbs();
    msg("fMsg", "");
    $("mFormTitle").textContent = p ? "تعديل المنتج" : "زيد منتج";
    $("mPhotosBox").hidden = !!p; // التعديل: الاسم والسعر والوصف (الصور من متاجر غروب)
    $("fWhereBox").hidden = !!p;
    $("fAi").hidden = !!p;
    $("fSubmit").textContent = p ? "احفظ التعديل" : (state.me.plan.autoPublish ? "نزّل المنتج" : "ابعت للمراجعة");
    $("fTitle").value = p ? p.title : "";
    $("fPrice").value = p ? p.price : "";
    $("fCurrency").value = p && p.currency === "LBP" ? "LBP" : "USD";
    $("fDesc").value = p ? p.description : "";
    $("fTitleEn").value = p ? p.titleEn : "";
    $("fDescEn").value = p ? p.descriptionEn : "";
    $("fOffer").checked = false;
    $("fSectionLabel").hidden = false;
    show("mForm");
  }

  // الصور: نفس ضغط الأدمن (1400px، webp، ~300KB)
  async function compress(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("ما قدرت إقرا الصورة")); i.src = url; });
      const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d", { alpha: false });
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const type = c.toDataURL("image/webp").startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
      let best = null;
      for (let q = 0.9; q >= 0.4; q -= 0.1) {
        const b = await new Promise((r) => c.toBlob(r, type, q));
        if (b && (!best || b.size < best.size)) best = b;
        if (b && b.size <= 300 * 1024) break;
      }
      return best;
    } finally { URL.revokeObjectURL(url); }
  }
  const toDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

  $("mPhotos").addEventListener("change", async () => {
    const files = Array.from($("mPhotos").files || []).filter((f) => /^image\//.test(f.type));
    $("mPhotos").value = "";
    for (const f of files) {
      if (state.photos.length >= 6) { msg("fMsg", "حد أقصى 6 صور.", "err"); break; }
      try {
        const blob = await compress(f);
        state.photos.push({ blob, url: URL.createObjectURL(blob), imageId: null });
      } catch (error) { msg("fMsg", error.message, "err"); }
    }
    renderThumbs();
  });
  function renderThumbs() {
    $("mThumbs").innerHTML = state.photos.map((p, i) => `<div class="m-thumb${i === 0 ? " main" : ""}"><img src="${p.url}" alt="" /><button type="button" data-rm="${i}" aria-label="شيل">×</button></div>`).join("");
  }
  $("mThumbs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (!b) return;
    state.photos.splice(Number(b.dataset.rm), 1);
    renderThumbs();
  });

  async function uploadPhotos() {
    const ids = [];
    for (let i = 0; i < state.photos.length; i++) {
      const p = state.photos[i];
      if (!p.imageId) {
        msg("fMsg", `عم ارفع الصور… (${i + 1}/${state.photos.length})`);
        p.imageId = (await call({ action: "stageImage", dataUrl: await toDataUrl(p.blob) })).imageId;
      }
      ids.push(p.imageId);
    }
    return ids;
  }

  $("fAi").addEventListener("click", async () => {
    if (!state.photos.length && !$("fTitle").value.trim()) { msg("fMsg", "حطّ صورة أو اسم أول.", "err"); return; }
    $("fAi").disabled = true;
    try {
      const imageIds = (await uploadPhotos()).slice(0, 2);
      msg("fMsg", "المكتب الذكي عم يكتب…");
      const sec = state.me.sections.find((s) => s.id === $("fSection").value);
      const r = await call({ action: "describe", imageIds, title: $("fTitle").value.trim(), section: sec ? sec.title : "" });
      if (!$("fTitle").value.trim() && r.title) $("fTitle").value = r.title;
      if (r.description) $("fDesc").value = r.description;
      if (r.titleEn) $("fTitleEn").value = r.titleEn;
      if (r.descriptionEn) $("fDescEn").value = r.descriptionEn;
      msg("fMsg", "جاهز ✅ راجعو وعدّل إذا بدك.", "ok");
    } catch (error) {
      msg("fMsg", errText(error), "err");
    } finally {
      $("fAi").disabled = false;
    }
  });

  $("fSubmit").addEventListener("click", async () => {
    if (state.busy) return;
    const title = $("fTitle").value.trim();
    const priceVal = $("fPrice").value.trim();
    const desc = $("fDesc").value.trim();
    if (!title || !priceVal || !desc) { msg("fMsg", "لازم الاسم والسعر والوصف.", "err"); return; }
    if (!state.editing && !state.photos.length) { msg("fMsg", "لازم صورة وحدة عالأقل.", "err"); return; }

    state.busy = true;
    $("fSubmit").disabled = true;
    try {
      let r;
      if (state.editing) {
        r = await call({ action: "update", path: state.editing.path, changes: {
          title, price: priceVal, currency: $("fCurrency").value, description: desc,
          titleEn: $("fTitleEn").value.trim(), descriptionEn: $("fDescEn").value.trim(),
        } });
      } else {
        const imageIds = await uploadPhotos();
        msg("fMsg", "عم يحفظ…");
        r = await call({
          action: "submit", title, price: priceVal, currency: $("fCurrency").value, description: desc,
          titleEn: $("fTitleEn").value.trim(), descriptionEn: $("fDescEn").value.trim(),
          isOffer: $("fOffer").checked, sectionId: $("fOffer").checked ? "" : $("fSection").value,
          groupId: $("fOffer").checked ? "" : $("fGroup").value, imageIds,
        });
      }
      await loadMe();
      show("mHome");
      msg("mHomeMsg", r.message, "ok");
    } catch (error) {
      msg("fMsg", errText(error), "err");
    } finally {
      state.busy = false;
      $("fSubmit").disabled = false;
    }
  });
})();
