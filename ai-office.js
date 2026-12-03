// =====================================================================
// المكتب الذكي — فريق ذكاء اصطناعي جوّا لوحة التحكم
// كل الشغل بيمرق من Cloud Function "aiOffice" (للأدمن بس، Gemini المجاني).
// المكتب بيجهّز بس: النشر وإرسال الإشعارات بيضلّوا بإيد الأدمن.
// =====================================================================

(function () {
  "use strict";

  const AGENTS = [
    {
      key: "marketing_manager",
      icon: "◆",
      name: "مدير التسويق",
      desc: "بيطلّع خطة الأسبوع حسب الجدول والموسم",
      placeholder: "مثلاً: خطة هالأسبوع، وركّز على عروض الميلاد",
      quick: [
        "خطة الأسبوع الجاي",
        "خطة أسبوع فيها محل جديد بالواجهة",
        "خطة لموسم الأعياد",
      ],
    },
    {
      key: "content_writer",
      icon: "✎",
      name: "كاتب المحتوى",
      desc: "بوستات وريلز بالعربي والإنكليزي",
      placeholder: "مثلاً: بوست إنستغرام عن عطورات Ammouri Store",
      quick: [
        "بوست «عرض اليوم» لأحلى عرض موجود",
        "بوست «محل الأسبوع»",
        "نص ريل تيك توك عن سوق طرابلس والتطبيق",
        "بوست لمجموعات فيسبوك بيدعو المحلات تنضم",
      ],
    },
    {
      key: "designer",
      icon: "▣",
      name: "المصمم",
      desc: "بوست صورة بألوان البوّابة وصورة المنتج",
      placeholder: "مثلاً: بوست مربّع لعرض العطور",
      quick: [
        "بوست مربّع لأحلى عرض",
        "ستوري واتساب لمنتج جديد",
        "بوست «حمّل التطبيق» بلا منتج",
      ],
    },
    {
      key: "analyst",
      icon: "≋",
      name: "محلل البيانات",
      desc: "شو عم يمشي وشو لأ، بالأرقام",
      placeholder: "مثلاً: شو وضعنا هالشهر؟",
      quick: [
        "تقرير آخر 30 يوم",
        "أي محل لازم نركّز عليه؟",
        "من وين جايين الزوار؟",
      ],
    },
    {
      key: "notifications",
      icon: "◉",
      name: "كاتب الإشعارات",
      desc: "إشعار قصير جاهز لفورم الإشعارات",
      placeholder: "مثلاً: إشعار عن عروض الويكند",
      quick: [
        "إشعار عروض الويكند",
        "إشعار محل جديد على التطبيق",
        "إشعار تذكير لطيف لمين ما فات من زمان",
      ],
    },
  ];

  const state = {
    agent: AGENTS[0].key,
    busy: false,
    loadedOnce: false,
    lastDesign: null,
  };

  // -------------------------------------------------------------------
  // أدوات صغيرة
  // -------------------------------------------------------------------
  function $(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function agentByKey(key) {
    return AGENTS.find(function (a) { return a.key === key; }) || AGENTS[0];
  }

  function setMsg(id, text, kind) {
    const el = $(id);
    if (!el) return;
    el.textContent = text || "";
    el.className = "ai-msg" + (kind ? " " + kind : "");
  }

  async function callOffice(payload) {
    if (typeof auth === "undefined" || !auth || !auth.currentUser) {
      throw new Error("جلسة الأدمن مش جاهزة. سجّل دخول من جديد.");
    }
    await auth.currentUser.getIdToken();
    const fn = firebase.app().functions("us-central1").httpsCallable("aiOffice", { timeout: 130000 });
    const response = await fn(payload);
    return response.data;
  }

  function errorText(error) {
    if (!error) return "صار خطأ.";
    if (error.code === "functions/internal" && (!error.message || error.message === "internal")) {
      return "المكتب مش جاهز (الـ function aiOffice مش منشورة أو وقعت).";
    }
    return error.message || "صار خطأ.";
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    if (btn) {
      const old = btn.textContent;
      btn.textContent = "تم النسخ ✓";
      setTimeout(function () { btn.textContent = old; }, 1400);
    }
  }

  function formatPrice(price, currency) {
    const n = Number(String(price || "").replace(/[^\d.]/g, ""));
    if (!n) return "";
    const cur = String(currency || "").toUpperCase();
    if (cur === "USD") return "$" + n.toLocaleString("en-US");
    if (cur === "LBP") return n.toLocaleString("en-US") + " ل.ل.";
    return n.toLocaleString("en-US") + (cur ? " " + cur : "");
  }

  // -------------------------------------------------------------------
  // الواجهة
  // -------------------------------------------------------------------
  function renderShell() {
    const root = $("aiOfficeRoot");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";

    root.innerHTML =
      '<div class="ai-status-row" id="aiStatusRow"><span class="ai-chip">جاري التحميل...</span></div>' +

      '<details class="ai-settings" id="aiSettings">' +
        '<summary>الإعدادات: مفتاح Gemini المجاني</summary>' +
        '<ol>' +
          '<li>افتح <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> بحساب غوغل تبعك.</li>' +
          '<li>كبوس <b>Create API key</b>، وخلّيه يعمل مشروع جديد. <b>ما تحطّ بطاقة دفع ولا تفعّل Billing</b> عهالمشروع، هيك بيضلّ ببلاش 100%.</li>' +
          '<li>انسخ المفتاح وحطّو هون وكبوس حفظ. المفتاح بيتخزّن عالسيرفر وما بيطلع بالمتصفح ولا بالتطبيق.</li>' +
        '</ol>' +
        '<div class="ai-key-row">' +
          '<input id="aiKeyInput" type="password" autocomplete="off" placeholder="الصق مفتاح Gemini هون (AQ.… أو AIza…)" />' +
          '<button class="ai-primary-btn" type="button" id="aiKeySave">حفظ المفتاح</button>' +
        '</div>' +
        '<p class="ai-msg" id="aiKeyMsg"></p>' +
      '</details>' +

      '<div id="aiOfficeScene"></div>' +
      '<div class="ai-team" id="aiTeam"></div>' +

      '<div class="ai-voice-card" id="aiVoiceCard">' +
        '<div class="ai-voice-head">' +
          '<h3>🎙️ احكي مع المدير</h3>' +
          '<button type="button" class="ai-small-btn" id="aiVoiceSpeaker" aria-pressed="true">🔊 الصوت شغّال</button>' +
        '</div>' +
        '<div class="ai-voice-log" id="aiVoiceLog"><p class="ai-voice-empty">كبوس عالمايك واحكي، أو اكتب تحت. مثلاً: «شو منعمل هالأسبوع؟»، «خبّي متجر علي»، «غيّر سعر كشخة كريستال لـ 18$»، أو ارفع صور بـ 📎 وقلّو «زيد هالمنتج على Ammouri Store بقسم العطورات بـ 25$». ما بيتغيّر شي بالتطبيق إلا لما تكبس «تأكيد».</p></div>' +
        '<div class="ai-attach-row" id="aiAttachRow" hidden></div>' +
        '<div class="ai-voice-row">' +
          '<button type="button" class="ai-mic" id="aiVoiceMic" aria-label="احكي">🎤</button>' +
          '<button type="button" class="ai-attach-btn" id="aiAttachBtn" aria-label="ارفع صور" title="ارفع صور للمدير">📎</button>' +
          '<input type="file" id="aiAttachInput" accept="image/*" multiple hidden />' +
          '<input type="text" id="aiVoiceInput" maxlength="1000" placeholder="احكي أو اكتب للمدير…" />' +
          '<button type="button" class="ai-primary-btn" id="aiVoiceSend">إرسال</button>' +
        '</div>' +
        '<p class="ai-msg" id="aiVoiceMsg"></p>' +
      '</div>' +

      '<div class="ai-task-card">' +
        '<h3 id="aiTaskTitle"></h3>' +
        '<textarea id="aiTaskInput" maxlength="1500"></textarea>' +
        '<div class="ai-quick" id="aiQuick"></div>' +
        '<div class="ai-run-row">' +
          '<button class="ai-primary-btn" type="button" id="aiRunBtn">شغّل</button>' +
          '<label class="ai-check"><input type="checkbox" id="aiRefreshCtx" /> جدّد معلومات المحلات</label>' +
          '<span class="ai-msg" id="aiRunMsg"></span>' +
        '</div>' +
      '</div>' +

      '<div class="ai-output" id="aiOutput"></div>' +

      '<div class="ai-history">' +
        '<div class="ai-post-head"><h4 style="margin:0">آخر الشغل</h4>' +
        '<button class="ai-small-btn" type="button" id="aiHistoryRefresh">تحديث</button></div>' +
        '<div id="aiHistoryList" class="ai-msg">—</div>' +
      '</div>';

    const team = $("aiTeam");
    team.innerHTML = AGENTS.map(function (a) {
      return '<button type="button" class="ai-agent" data-agent="' + a.key + '">' +
        '<div class="ai-agent-icon">' + esc(a.icon) + '</div>' +
        '<strong>' + esc(a.name) + '</strong><span>' + esc(a.desc) + '</span></button>';
    }).join("");

    team.addEventListener("click", function (event) {
      const btn = event.target.closest("[data-agent]");
      if (btn) selectAgent(btn.dataset.agent);
    });

    // المشهد المرسوم (المدير بالنص والطاولات عالجناب). إذا اشتغل، منخبّي الكروت.
    if (window.MatajerOfficeScene) {
      window.MatajerOfficeScene.mount($("aiOfficeScene"), function (key) {
        selectAgent(key);
        const card = document.querySelector(".ai-task-card");
        if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      team.style.display = "none";
    }

    $("aiQuick").addEventListener("click", function (event) {
      const btn = event.target.closest("button[data-quick]");
      if (!btn) return;
      $("aiTaskInput").value = btn.dataset.quick;
      $("aiTaskInput").focus();
    });

    $("aiRunBtn").addEventListener("click", runTask);
    $("aiKeySave").addEventListener("click", saveKey);
    setupVoice();
    $("aiHistoryRefresh").addEventListener("click", loadHistory);
    $("aiHistoryList").addEventListener("click", function (event) {
      const row = event.target.closest("[data-history]");
      if (!row) return;
      const item = (state.history || [])[Number(row.dataset.history)];
      if (item) renderResult(item.agent, item.result, item.request);
    });

    selectAgent(state.agent);
  }

  function selectAgent(key) {
    const agent = agentByKey(key);
    state.agent = agent.key;

    document.querySelectorAll("#aiTeam .ai-agent").forEach(function (el) {
      el.classList.toggle("active", el.dataset.agent === agent.key);
    });

    if (window.MatajerOfficeScene) window.MatajerOfficeScene.select(agent.key);

    $("aiTaskTitle").textContent = "مهمة لـ " + agent.name;
    $("aiTaskInput").placeholder = agent.placeholder;
    $("aiQuick").innerHTML = agent.quick.map(function (q) {
      return '<button type="button" data-quick="' + esc(q) + '">' + esc(q) + "</button>";
    }).join("");
  }

  function renderStatus(status) {
    const row = $("aiStatusRow");
    if (!row) return;
    const chips = [];
    if (status.hasKey) {
      chips.push('<span class="ai-chip ok">Gemini شغّال · ' + esc(status.model) + "</span>");
      chips.push('<span class="ai-chip">المفتاح ' + esc(status.keyHint) + "</span>");
    } else {
      chips.push('<span class="ai-chip warn">ما في مفتاح Gemini بعد — افتح الإعدادات تحت</span>');
      const settings = $("aiSettings");
      if (settings) settings.open = true;
    }
    chips.push('<span class="ai-chip" id="aiUsageChip">اليوم: ' + Number(status.usedToday || 0) + " / " + Number(status.dailyLimit || 0) + " طلب</span>");
    chips.push('<span class="ai-chip">ببلاش · Gemini المجاني</span>');
    row.innerHTML = chips.join("");
  }

  function updateUsage(used, limit) {
    const chip = $("aiUsageChip");
    if (chip && limit) chip.textContent = "اليوم: " + used + " / " + limit + " طلب";
  }

  async function loadStatus() {
    try {
      const status = await callOffice({ action: "status" });
      renderStatus(status);
    } catch (error) {
      const row = $("aiStatusRow");
      if (row) row.innerHTML = '<span class="ai-chip warn">' + esc(errorText(error)) + "</span>";
    }
  }

  async function saveKey() {
    const input = $("aiKeyInput");
    const apiKey = (input.value || "").trim();
    if (!apiKey) {
      setMsg("aiKeyMsg", "الصق المفتاح أول.", "error");
      return;
    }
    $("aiKeySave").disabled = true;
    setMsg("aiKeyMsg", "عم جرّب المفتاح...", "");
    try {
      const result = await callOffice({ action: "setKey", apiKey: apiKey });
      input.value = "";
      setMsg("aiKeyMsg", "تمام! المفتاح محفوظ، والموديل: " + result.model, "ok");
      await loadStatus();
    } catch (error) {
      setMsg("aiKeyMsg", errorText(error), "error");
    } finally {
      $("aiKeySave").disabled = false;
    }
  }

  async function runTask() {
    if (state.busy) return;
    state.busy = true;
    const btn = $("aiRunBtn");
    btn.disabled = true;
    const agent = agentByKey(state.agent);
    setMsg("aiRunMsg", agent.name + " عم يشتغل...", "");

    const request = $("aiTaskInput").value.trim();
    const scene = window.MatajerOfficeScene;
    if (scene) {
      scene.busy(agent.key);
      scene.say(
        agent.key === "marketing_manager"
          ? "خلّيني حضّر الخطة…"
          : "يلا يا " + agent.name + "، " + (request ? "«" + request.slice(0, 60) + (request.length > 60 ? "…" : "") + "»" : "شوف شو لازم لهالأسبوع"),
        0
      );
    }
    try {
      const data = await callOffice({
        action: "task",
        agent: agent.key,
        request: request,
        refreshContext: $("aiRefreshCtx").checked,
      });
      $("aiRefreshCtx").checked = false;
      setMsg("aiRunMsg", "خلص ✓", "ok");
      if (scene) {
        scene.done(agent.key);
        scene.say("عفاك! الشغل جاهز تحت 👇", 4000);
      }
      updateUsage(data.usedToday, data.dailyLimit);
      renderResult(agent.key, data.result, request);
      loadHistory();
    } catch (error) {
      setMsg("aiRunMsg", errorText(error), "error");
      if (scene) {
        scene.idle();
        scene.say("في مشكلة: " + errorText(error).slice(0, 80), 6000);
      }
    } finally {
      state.busy = false;
      btn.disabled = false;
    }
  }

  async function loadHistory() {
    const list = $("aiHistoryList");
    if (!list) return;
    try {
      const data = await callOffice({ action: "history" });
      state.history = data.tasks || [];
      if (!state.history.length) {
        list.textContent = "لسا ما في شغل. اختار موظف وكبوس «شغّل».";
        return;
      }
      list.innerHTML = state.history.map(function (t, i) {
        const when = t.createdAt ? new Date(t.createdAt).toLocaleString("ar-LB", { dateStyle: "short", timeStyle: "short" }) : "";
        return '<div class="ai-history-item" data-history="' + i + '"><span><b>' +
          esc(agentByKey(t.agent).name) + "</b> · " + esc((t.request || "مهمة تلقائية").slice(0, 70)) +
          "</span><small>" + esc(when) + "</small></div>";
      }).join("");
    } catch (error) {
      list.textContent = errorText(error);
    }
  }

  // -------------------------------------------------------------------
  // عرض النتائج حسب الموظف
  // -------------------------------------------------------------------
  function renderResult(agentKey, result, request) {
    const out = $("aiOutput");
    if (!out) return;
    result = result || {};

    if (result.raw) {
      out.innerHTML = "<h4>" + esc(agentByKey(agentKey).name) + "</h4><p style=\"white-space:pre-wrap\">" + esc(result.raw) + "</p>";
      return;
    }

    if (agentKey === "marketing_manager") return renderPlan(out, result);
    if (agentKey === "content_writer") return renderPosts(out, result);
    if (agentKey === "designer") return renderDesign(out, result);
    if (agentKey === "analyst") return renderAnalysis(out, result);
    if (agentKey === "notifications") return renderNotification(out, result);
    out.innerHTML = "<pre>" + esc(JSON.stringify(result, null, 2)) + "</pre>";
  }

  function renderPlan(out, r) {
    const days = Array.isArray(r.days) ? r.days : [];
    out.innerHTML =
      "<h4>خطة الأسبوع</h4>" +
      (r.focus ? '<div class="ai-focus">' + esc(r.focus) + "</div>" : "") +
      '<table class="ai-table"><thead><tr><th>اليوم</th><th>القناة</th><th>النوع</th><th>الفكرة</th><th></th></tr></thead><tbody>' +
      days.map(function (d, i) {
        const agent = AGENTS.find(function (a) { return a.key === d.agent; });
        return "<tr><td>" + esc(d.day) + "</td><td>" + esc(d.channel) + "</td><td>" + esc(d.type) + "</td><td>" +
          esc(d.idea) + (d.storeOrProduct ? "<br><small>" + esc(d.storeOrProduct) + "</small>" : "") + "</td><td>" +
          (agent ? '<button type="button" class="ai-small-btn" data-handoff="' + i + '">لـ ' + esc(agent.name) + "</button>" : "") +
          "</td></tr>";
      }).join("") +
      "</tbody></table>" +
      (Array.isArray(r.notes) && r.notes.length ? '<ul class="ai-list">' + r.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "");

    out.querySelectorAll("[data-handoff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const d = days[Number(btn.dataset.handoff)];
        selectAgent(d.agent);
        $("aiTaskInput").value = [d.day, d.channel, d.type, d.idea, d.storeOrProduct].filter(Boolean).join(" · ");
        $("aiTaskInput").scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }

  function renderPosts(out, r) {
    const posts = Array.isArray(r.posts) ? r.posts : [];
    out.innerHTML = "<h4>بوستات جاهزة</h4>" + posts.map(function (p, i) {
      const tags = Array.isArray(p.hashtags) ? p.hashtags.join(" ") : "";
      return '<div class="ai-post"><div class="ai-post-head"><b>' + esc(p.channel || "بوست") + "</b>" +
        '<span><button type="button" class="ai-small-btn" data-copy="ar-' + i + '">انسخ العربي</button> ' +
        '<button type="button" class="ai-small-btn" data-copy="en-' + i + '">انسخ الإنكليزي</button></span></div>' +
        "<p>" + esc(p.textAr) + "</p>" +
        (tags ? '<p class="ai-tags">' + esc(tags) + "</p>" : "") +
        '<p class="en">' + esc(p.textEn) + "</p>" +
        (p.visualIdea ? "<p><small>الصورة/الفيديو: " + esc(p.visualIdea) + "</small></p>" : "") +
        "</div>";
    }).join("");

    out.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const parts = btn.dataset.copy.split("-");
        const p = posts[Number(parts[1])];
        const tags = Array.isArray(p.hashtags) ? "\n\n" + p.hashtags.join(" ") : "";
        copyText(parts[0] === "ar" ? (p.textAr || "") + tags : (p.textEn || "") + tags, btn);
      });
    });
  }

  function renderAnalysis(out, r) {
    const numbers = Array.isArray(r.numbers) ? r.numbers : [];
    const list = function (items) {
      return Array.isArray(items) && items.length
        ? '<ul class="ai-list">' + items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"
        : "";
    };
    out.innerHTML =
      "<h4>تقرير محلل البيانات</h4>" +
      (r.summary ? '<div class="ai-focus">' + esc(r.summary) + "</div>" : "") +
      (numbers.length ? '<div class="ai-numbers">' + numbers.map(function (n) {
        return "<div><span>" + esc(n.label) + "</span><strong>" + esc(n.value) + "</strong></div>";
      }).join("") + "</div>" : "") +
      (r.findings && r.findings.length ? "<h4>شو لاحظ</h4>" + list(r.findings) : "") +
      (r.actions && r.actions.length ? "<h4>شو منعمل (ببلاش)</h4>" + list(r.actions) : "");
  }

  function renderNotification(out, r) {
    out.innerHTML =
      "<h4>إشعار جاهز</h4>" +
      '<div class="ai-post">' +
        "<p><b>" + esc(r.title) + "</b></p><p>" + esc(r.body) + "</p>" +
        '<p class="en"><b>' + esc(r.titleEn) + "</b><br>" + esc(r.bodyEn) + "</p>" +
        (r.why ? "<p><small>ليش هلّق: " + esc(r.why) + "</small></p>" : "") +
      "</div>" +
      '<button type="button" class="ai-primary-btn" id="aiUseNotification">حطّو بفورم الإشعارات</button>' +
      '<p class="ai-msg">ما رح ينبعت شي لحالو. بتراجعو بالفورم وبتبعتو إنت.</p>';

    $("aiUseNotification").addEventListener("click", function () {
      const set = function (id, value) {
        const el = $(id);
        if (el) {
          el.value = value || "";
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }
      };
      set("notificationTitle", r.title);
      set("notificationBody", r.body);
      set("notificationTitleEn", r.titleEn);
      set("notificationBodyEn", r.bodyEn);
      if (typeof showAdminTab === "function") showAdminTab("notificationTab", $("navNotifications"));
      if (typeof setNotificationMode === "function") setNotificationMode("add");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // -------------------------------------------------------------------
  // المصمم: رسم البوست على canvas بألوان البوّابة (ببلاش، بالمتصفح)
  // -------------------------------------------------------------------
  const THEMES = {
    petrol: { bg: "#0E3B3A", ink: "#F4F1EA", soft: "rgba(244,241,234,0.75)", accent: "#C39A57", ctaInk: "#0E3B3A", frame: "#F4F1EA" },
    cream: { bg: "#F4F1EA", ink: "#152221", soft: "rgba(21,34,33,0.7)", accent: "#0E3B3A", ctaInk: "#F4F1EA", frame: "#C39A57" },
    copper: { bg: "#C39A57", ink: "#152221", soft: "rgba(21,34,33,0.75)", accent: "#0E3B3A", ctaInk: "#F4F1EA", frame: "#F4F1EA" },
  };

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // قوس مملوكي مدبّب (نفس فكرة اللوغو)
  function archPath(ctx, cx, baseY, w, h) {
    const half = w / 2;
    const shoulder = baseY - h * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - half, baseY);
    ctx.lineTo(cx - half, shoulder);
    ctx.quadraticCurveTo(cx - half, baseY - h * 0.92, cx, baseY - h);
    ctx.quadraticCurveTo(cx + half, baseY - h * 0.92, cx + half, shoulder);
    ctx.lineTo(cx + half, baseY);
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width <= maxWidth || !line) {
        line = test;
      } else {
        lines.push(line);
        line = word;
      }
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…";
      return kept;
    }
    return lines;
  }

  function coverImage(ctx, img, x, y, w, h) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (img.width - sw) / 2;
    const sy = (img.height - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  async function drawDesign(canvas, spec, productImage, product) {
    const story = spec.format === "story";
    const W = 1080;
    const H = story ? 1920 : 1080;
    const theme = THEMES[spec.theme] || THEMES.petrol;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    try {
      await Promise.all([
        document.fonts.load('700 80px "El Messiri"'),
        document.fonts.load('500 40px "Readex Pro"'),
        document.fonts.load('600 40px "Readex Pro"'),
      ]);
    } catch (_) { /* بيكمّل بخط النظام */ }

    // الخلفية
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);

    // أقواس خفيفة بالخلفية
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 6;
    archPath(ctx, W - 150, H * 0.42, 220, 360); ctx.stroke();
    archPath(ctx, W - 150, H * 0.42, 150, 280); ctx.stroke();
    archPath(ctx, 130, H - 60, 180, 300); ctx.stroke();
    ctx.restore();

    // إطار نحاسي رفيع
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    roundRect(ctx, 36, 36, W - 72, H - 72, 28);
    ctx.stroke();
    ctx.restore();

    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    let y;
    if (productImage) {
      const iw = 820;
      const ih = story ? 900 : 500;
      const ix = (W - iw) / 2;
      const iy = story ? 190 : 100;
      ctx.save();
      roundRect(ctx, ix - 10, iy - 10, iw + 20, ih + 20, 34);
      ctx.fillStyle = theme.frame;
      ctx.fill();
      roundRect(ctx, ix, iy, iw, ih, 26);
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ix, iy, iw, ih);
      coverImage(ctx, productImage, ix, iy, iw, ih);
      ctx.restore();
      y = iy + ih + (story ? 130 : 100);
    } else {
      // بلا منتج: بوّابة كبيرة بالنص
      ctx.save();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 14;
      const gateBase = story ? 900 : 520;
      const gateH = story ? 560 : 380;
      archPath(ctx, W / 2 - 110, gateBase, 190, gateH); ctx.stroke();
      archPath(ctx, W / 2 + 110, gateBase, 190, gateH); ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.85;
      roundRect(ctx, W / 2 + 70, gateBase - gateH * 0.42, 80, gateH * 0.42, 10);
      ctx.fill();
      ctx.restore();
      y = gateBase + (story ? 170 : 120);
    }

    // العنوان
    ctx.fillStyle = theme.ink;
    ctx.font = '700 ' + (story ? 92 : 76) + 'px "El Messiri", "Readex Pro", sans-serif';
    const headLines = wrapLines(ctx, spec.headline, W - 200, 2);
    headLines.forEach(function (line) {
      ctx.fillText(line, W / 2, y);
      y += story ? 108 : 88;
    });

    // الجملة التانية
    ctx.fillStyle = theme.soft;
    ctx.font = '500 ' + (story ? 46 : 38) + 'px "Readex Pro", sans-serif';
    const subLines = wrapLines(ctx, spec.subline, W - 220, 2);
    y += 4;
    subLines.forEach(function (line) {
      ctx.fillText(line, W / 2, y);
      y += story ? 62 : 52;
    });

    // السعر + الزر
    const pills = [];
    const price = spec.showPrice && product ? formatPrice(product.price, product.currency) : "";
    if (price) pills.push({ text: price, fill: "transparent", stroke: theme.accent, ink: theme.ink });
    if (spec.cta) pills.push({ text: spec.cta, fill: theme.accent, stroke: theme.accent, ink: theme.ctaInk });

    if (pills.length) {
      ctx.font = '600 ' + (story ? 44 : 36) + 'px "Readex Pro", sans-serif';
      const padX = 40;
      const ph = story ? 92 : 76;
      const gap = 24;
      const widths = pills.map(function (p) { return ctx.measureText(p.text).width + padX * 2; });
      const total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (pills.length - 1);
      let x = (W + total) / 2; // RTL: من اليمين لليسار
      const py = Math.min(y + 18, H - (story ? 300 : 230));
      pills.forEach(function (p, i) {
        const w = widths[i];
        x -= w;
        roundRect(ctx, x, py, w, ph, ph / 2);
        if (p.fill !== "transparent") {
          ctx.fillStyle = p.fill;
          ctx.fill();
        }
        ctx.lineWidth = 4;
        ctx.strokeStyle = p.stroke;
        ctx.stroke();
        ctx.fillStyle = p.ink;
        ctx.fillText(p.text, x + w / 2, py + ph / 2 + (story ? 15 : 12));
        x -= gap;
      });
    }

    // الفوتر: اللوغو + الاسم
    // اللوغو عاليمين والكلام عشمالو، والاتنين بالنص سوا
    const footY = H - (story ? 120 : 90);
    const footText = "متاجر غروب · حمّل التطبيق";
    const ls = story ? 76 : 62;
    const logoGap = 18;
    ctx.font = '600 ' + (story ? 38 : 32) + 'px "Readex Pro", sans-serif';
    const textW = ctx.measureText(footText).width;
    const groupW = ls + logoGap + textW;
    const logoX = (W + groupW) / 2 - ls;
    try {
      const logo = await loadImage("favicon.png");
      ctx.save();
      roundRect(ctx, logoX, footY - ls * 0.78, ls, ls, 14);
      ctx.clip();
      ctx.drawImage(logo, logoX, footY - ls * 0.78, ls, ls);
      ctx.restore();
    } catch (_) { /* بلا لوغو */ }
    ctx.fillStyle = theme.ink;
    ctx.fillText(footText, logoX - logoGap - textW / 2, footY);
  }

  async function renderDesign(out, r) {
    const spec = {
      headline: r.headline || "",
      subline: r.subline || "",
      cta: r.cta || "حمّل التطبيق",
      productPath: r.productPath || "",
      showPrice: r.showPrice !== false,
      theme: THEMES[r.theme] ? r.theme : "petrol",
      format: r.format === "story" ? "story" : "square",
      caption: r.caption || "",
    };
    state.lastDesign = { spec: spec, image: null, product: null };

    out.innerHTML =
      "<h4>تصميم المصمم</h4>" +
      '<div class="ai-design-wrap">' +
        '<div><canvas id="aiDesignCanvas"></canvas></div>' +
        "<div>" +
          '<div class="ai-design-controls">' +
            '<label>العنوان<input id="aiDHeadline" maxlength="40" /></label>' +
            '<label>الجملة التانية<input id="aiDSubline" maxlength="80" /></label>' +
            '<label>الزر<input id="aiDCta" maxlength="24" /></label>' +
          "</div>" +
          '<div class="ai-design-controls">' +
            '<button type="button" class="ai-small-btn" data-theme="petrol">أخضر</button>' +
            '<button type="button" class="ai-small-btn" data-theme="cream">كريمي</button>' +
            '<button type="button" class="ai-small-btn" data-theme="copper">نحاسي</button>' +
            '<button type="button" class="ai-small-btn" data-format="square">مربّع</button>' +
            '<button type="button" class="ai-small-btn" data-format="story">ستوري</button>' +
          "</div>" +
          '<div class="ai-run-row">' +
            '<button type="button" class="ai-primary-btn" id="aiDDownload">نزّل الصورة PNG</button>' +
            '<span class="ai-msg" id="aiDMsg"></span>' +
          "</div>" +
          (spec.caption ? '<div class="ai-post" style="margin-top:12px"><div class="ai-post-head"><b>نص البوست</b>' +
            '<button type="button" class="ai-small-btn" id="aiDCopyCaption">انسخ</button></div><p>' + esc(spec.caption) + "</p></div>" : "") +
        "</div>" +
      "</div>";

    $("aiDHeadline").value = spec.headline;
    $("aiDSubline").value = spec.subline;
    $("aiDCta").value = spec.cta;

    const redraw = function () {
      const d = state.lastDesign;
      d.spec.headline = $("aiDHeadline").value;
      d.spec.subline = $("aiDSubline").value;
      d.spec.cta = $("aiDCta").value;
      return drawDesign($("aiDesignCanvas"), d.spec, d.image, d.product);
    };

    ["aiDHeadline", "aiDSubline", "aiDCta"].forEach(function (id) {
      $(id).addEventListener("input", redraw);
    });
    out.querySelectorAll("[data-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () { state.lastDesign.spec.theme = btn.dataset.theme; redraw(); });
    });
    out.querySelectorAll("[data-format]").forEach(function (btn) {
      btn.addEventListener("click", function () { state.lastDesign.spec.format = btn.dataset.format; redraw(); });
    });
    $("aiDDownload").addEventListener("click", function () {
      const canvas = $("aiDesignCanvas");
      const link = document.createElement("a");
      link.download = "matajer-" + state.lastDesign.spec.format + "-" + Date.now() + ".png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    });
    if ($("aiDCopyCaption")) {
      $("aiDCopyCaption").addEventListener("click", function () { copyText(spec.caption, $("aiDCopyCaption")); });
    }

    await redraw();

    if (spec.productPath) {
      setMsg("aiDMsg", "عم جيب صورة المنتج...", "");
      try {
        const img = await callOffice({ action: "image", productPath: spec.productPath });
        state.lastDesign.image = await loadImage(img.dataUrl);
        state.lastDesign.product = img.product;
        await redraw();
        setMsg("aiDMsg", "", "");
      } catch (error) {
        setMsg("aiDMsg", "ما قدرت جيب صورة المنتج: " + errorText(error), "error");
      }
    }
  }

  // -------------------------------------------------------------------
  // نقطة الدخول (من زر القائمة)
  // -------------------------------------------------------------------
  // -------------------------------------------------------------------
  // المحادثة الصوتية مع المدير (ببلاش: التعرّف عالحكي والقراية من المتصفح نفسو)
  // -------------------------------------------------------------------
  const voice = {
    messages: [],
    recognizer: null,
    listening: false,
    speakerOn: true,
    busy: false,
    arabicVoice: null,
  };

  function pickArabicVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const byLang = function (prefix) {
      return voices.filter(function (v) { return String(v.lang || "").toLowerCase().indexOf(prefix) === 0; });
    };
    const ar = byLang("ar-lb").concat(byLang("ar-sy"), byLang("ar-jo"), byLang("ar-eg"), byLang("ar-sa"), byLang("ar"));
    // الأصوات "Natural/Online/Google" أحلى من العادية
    const nice = ar.find(function (v) { return /natural|online|google|neural/i.test(v.name); });
    return nice || ar[0] || null;
  }

  function addBubble(role, text) {
    const log = $("aiVoiceLog");
    if (!log) return null;
    const empty = log.querySelector(".ai-voice-empty");
    if (empty) empty.remove();
    const div = document.createElement("div");
    div.className = "ai-bubble " + (role === "user" ? "me" : "boss");
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function speak(text) {
    const scene = window.MatajerOfficeScene;
    if (scene) scene.say(text, 0);
    const done = function () {
      if (scene) setTimeout(function () { scene.say("", 0); }, 1500);
    };
    if (!voice.speakerOn || !("speechSynthesis" in window)) {
      setTimeout(done, Math.min(9000, 1500 + text.length * 55));
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    voice.arabicVoice = voice.arabicVoice || pickArabicVoice();
    if (voice.arabicVoice) u.voice = voice.arabicVoice;
    u.lang = voice.arabicVoice ? voice.arabicVoice.lang : "ar";
    u.rate = 1;
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
    if (!voice.arabicVoice) {
      setMsg("aiVoiceMsg", "ما في صوت عربي على هالجهاز، فالمدير عم يرد بالكتابة. (عالكمبيوتر: Windows Settings ← Time & Language ← Speech ← زيد العربي)", "");
    }
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  // ---------- الصور عالمحادثة ----------
  voice.attachments = []; // {id (محلي), blob, previewUrl, imageId (بعد الرفع)}
  voice.previews = {};    // imageId → previewUrl (لكروت التأكيد)

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  // نفس ضغط الأدمن تقريباً: 1400px، webp، ~300KB
  async function compressForUpload(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise(function (resolve, reject) {
        const i = new Image();
        i.onload = function () { resolve(i); };
        i.onerror = function () { reject(new Error("ما قدرت إقرا الصورة")); };
        i.src = url;
      });
      const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const webp = canvas.toDataURL("image/webp").indexOf("data:image/webp") === 0;
      const type = webp ? "image/webp" : "image/jpeg";
      let best = null;
      for (let q = 0.9; q >= 0.4; q -= 0.1) {
        const blob = await new Promise(function (res) { canvas.toBlob(res, type, q); });
        if (blob && (!best || blob.size < best.size)) best = blob;
        if (blob && blob.size <= 300 * 1024) break;
      }
      return best;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function renderAttachments() {
    const row = $("aiAttachRow");
    if (!row) return;
    row.hidden = !voice.attachments.length;
    row.innerHTML = voice.attachments.map(function (a) {
      return '<div class="ai-attach"><img src="' + a.previewUrl + '" alt="" /><button type="button" data-remove="' + a.id + '" aria-label="شيل">×</button></div>';
    }).join("");
  }

  async function addAttachments(files) {
    const list = Array.from(files || []).filter(function (f) { return /^image\//.test(f.type); });
    for (const file of list) {
      if (voice.attachments.length >= 6) { setMsg("aiVoiceMsg", "حد أقصى 6 صور بالرسالة.", "error"); break; }
      try {
        const blob = await compressForUpload(file);
        voice.attachments.push({ id: "a" + Date.now() + Math.random().toString(36).slice(2, 6), blob: blob, previewUrl: URL.createObjectURL(blob) });
      } catch (error) {
        setMsg("aiVoiceMsg", error.message, "error");
      }
    }
    renderAttachments();
  }

  async function uploadAttachments() {
    const ids = [];
    for (let i = 0; i < voice.attachments.length; i++) {
      const a = voice.attachments[i];
      if (!a.imageId) {
        setMsg("aiVoiceMsg", "عم ارفع الصور… (" + (i + 1) + "/" + voice.attachments.length + ")", "");
        const res = await callOffice({ action: "stageImage", dataUrl: await blobToDataUrl(a.blob) });
        a.imageId = res.imageId;
        voice.previews[a.imageId] = a.previewUrl;
      }
      ids.push(a.imageId);
    }
    return ids;
  }

  // ---------- كرت التأكيد ----------
  function renderActionCard(bubble, action) {
    const card = document.createElement("div");
    card.className = "ai-action-card" + (action.danger ? " danger" : "");
    const imgs = (action.imageIds || []).map(function (id) {
      return voice.previews[id] ? '<img src="' + voice.previews[id] + '" alt="" />' : "";
    }).join("");
    card.innerHTML =
      '<div class="ai-action-title">' + (action.danger ? "⚠️ " : "📝 ") + esc(action.title) + "</div>" +
      '<ul class="ai-action-details">' + (action.details || []).map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ul>" +
      (imgs ? '<div class="ai-action-imgs">' + imgs + "</div>" : "") +
      '<div class="ai-action-note">ما رح يتغيّر شي إلا إذا كبست «تأكيد».</div>' +
      '<div class="ai-action-btns">' +
        '<button type="button" class="ai-confirm">✅ تأكيد</button>' +
        '<button type="button" class="ai-cancel">✖ إلغاء</button>' +
      "</div>" +
      '<div class="ai-action-status"></div>';
    bubble.appendChild(card);

    const status = card.querySelector(".ai-action-status");
    const btns = card.querySelector(".ai-action-btns");
    const setStatus = function (text, kind) { status.textContent = text; status.className = "ai-action-status " + (kind || ""); };

    card.querySelector(".ai-confirm").addEventListener("click", async function () {
      btns.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
      setStatus("عم نفّذ…", "");
      try {
        const res = await callOffice({ action: "confirmAction", id: action.id });
        btns.remove();
        card.classList.add("done");
        setStatus(res.message || "تمّت ✅", "ok");
        if (window.MatajerOfficeScene) window.MatajerOfficeScene.say(res.message || "تمّت", 3500);
        if (res.undoable) {
          const undo = document.createElement("button");
          undo.type = "button";
          undo.className = "ai-small-btn ai-undo";
          undo.textContent = "↩️ تراجع";
          undo.addEventListener("click", async function () {
            undo.disabled = true;
            try {
              const u = await callOffice({ action: "undoAction", id: action.id });
              setStatus(u.message || "رجعت متل ما كانت ✅", "ok");
              undo.remove();
            } catch (error) {
              undo.disabled = false;
              setStatus(errorText(error), "error");
            }
          });
          card.appendChild(undo);
        }
      } catch (error) {
        btns.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
        setStatus(errorText(error), "error");
      }
    });

    card.querySelector(".ai-cancel").addEventListener("click", async function () {
      btns.remove();
      setStatus("انلغت. ما تغيّر شي.", "");
      try { await callOffice({ action: "cancelAction", id: action.id }); } catch (_) { /* مش مهم */ }
    });
  }

  async function sendToManager(text) {
    text = String(text || "").trim();
    if ((!text && !voice.attachments.length) || voice.busy) return;
    if (!text) text = "شوف هالصور";
    if (voice.listening && voice.recognizer) {
      try { voice.recognizer.abort(); } catch (_) { /* مش مهم */ }
    }
    voice.busy = true;
    stopSpeaking();
    $("aiVoiceSend").disabled = true;
    const scene = window.MatajerOfficeScene;

    let imageIds = [];
    try {
      imageIds = await uploadAttachments();
    } catch (error) {
      setMsg("aiVoiceMsg", "ما زبط رفع الصور: " + errorText(error), "error");
      voice.busy = false;
      $("aiVoiceSend").disabled = false;
      return;
    }

    $("aiVoiceInput").value = "";
    const userBubble = addBubble("user", text);
    if (imageIds.length && userBubble) {
      const strip = document.createElement("div");
      strip.className = "ai-bubble-imgs";
      strip.innerHTML = imageIds.map(function (id) { return '<img src="' + voice.previews[id] + '" alt="" />'; }).join("");
      userBubble.appendChild(strip);
    }
    voice.attachments = [];
    renderAttachments();

    voice.messages.push({ role: "user", text: text + (imageIds.length ? " [رفعت " + imageIds.length + " صور]" : "") });
    if (scene) { scene.listen(false); scene.busy("marketing_manager"); }
    setMsg("aiVoiceMsg", "المدير عم يفكّر…", "");

    try {
      const known = (voice.sessionImages || []).filter(function (id) { return imageIds.indexOf(id) === -1; }).slice(-12);
      voice.sessionImages = known.concat(imageIds);
      const data = await callOffice({ action: "chat", messages: voice.messages.slice(-12), imageIds: imageIds, knownImageIds: known });
      voice.messages.push({ role: "model", text: data.reply });
      const bubble = addBubble("boss", data.reply);
      updateUsage(data.usedToday, data.dailyLimit);
      setMsg("aiVoiceMsg", "", "");
      if (scene) scene.idle();
      speak(data.reply);
      if (data.action && bubble) renderActionCard(bubble, data.action);

      if (data.delegate && bubble) {
        const agent = agentByKey(data.delegate.agent);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ai-small-btn ai-delegate";
        btn.textContent = "خلّي " + agent.name + " يشتغل عليها ▶";
        btn.addEventListener("click", function () {
          btn.disabled = true;
          selectAgent(agent.key);
          $("aiTaskInput").value = data.delegate.request || text;
          runTask();
          const card = document.querySelector(".ai-task-card");
          if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        bubble.appendChild(document.createElement("br"));
        bubble.appendChild(btn);
      }
    } catch (error) {
      voice.messages.pop();
      if (scene) scene.idle();
      setMsg("aiVoiceMsg", errorText(error), "error");
    } finally {
      voice.busy = false;
      $("aiVoiceSend").disabled = false;
    }
  }

  function setupVoice() {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const mic = $("aiVoiceMic");
    const input = $("aiVoiceInput");

    // 📎 الصور
    const attachInput = $("aiAttachInput");
    $("aiAttachBtn").addEventListener("click", function () { attachInput.click(); });
    attachInput.addEventListener("change", function () {
      addAttachments(attachInput.files);
      attachInput.value = "";
    });
    $("aiAttachRow").addEventListener("click", function (e) {
      const b = e.target.closest("[data-remove]");
      if (!b) return;
      voice.attachments = voice.attachments.filter(function (a) { return a.id !== b.dataset.remove; });
      renderAttachments();
    });
    // لصق صورة مباشرة بالخانة
    input.addEventListener("paste", function (e) {
      const files = Array.from((e.clipboardData && e.clipboardData.files) || []);
      if (files.length) { e.preventDefault(); addAttachments(files); }
    });

    $("aiVoiceSend").addEventListener("click", function () { sendToManager(input.value); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); sendToManager(input.value); }
    });

    const speakerBtn = $("aiVoiceSpeaker");
    speakerBtn.addEventListener("click", function () {
      voice.speakerOn = !voice.speakerOn;
      speakerBtn.textContent = voice.speakerOn ? "🔊 الصوت شغّال" : "🔇 الصوت مسكّر";
      speakerBtn.setAttribute("aria-pressed", String(voice.speakerOn));
      if (!voice.speakerOn) stopSpeaking();
    });

    if ("speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = function () { voice.arabicVoice = pickArabicVoice(); };
      voice.arabicVoice = pickArabicVoice();
    }

    if (!Rec) {
      mic.disabled = true;
      mic.title = "المتصفح ما بيدعم المايك. استعمل Chrome أو Edge، أو اكتب.";
      setMsg("aiVoiceMsg", "هالمتصفح ما بيدعم الحكي بالمايك. استعمل Chrome أو Edge، أو اكتب للمدير.", "");
      return;
    }

    const rec = new Rec();
    rec.lang = "ar-LB";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    voice.recognizer = rec;
    let finalText = "";
    let baseText = ""; // اللي كان مكتوب قبل ما تكبس المايك (منكمّل عليه)

    function setMicLook(on) {
      mic.classList.toggle("on", on);
      mic.textContent = on ? "⏹️" : "🎤";
      mic.setAttribute("aria-label", on ? "وقّف التسجيل" : "احكي");
    }

    rec.onstart = function () {
      voice.listening = true;
      finalText = "";
      baseText = input.value.trim();
      setMicLook(true);
      setMsg("aiVoiceMsg", "عم يسمعك… احكي، وكبوس ⏹️ لما تخلص.", "");
      if (window.MatajerOfficeScene) window.MatajerOfficeScene.listen(true);
    };
    rec.onresult = function (event) {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += t; else interim += t;
      }
      input.value = [baseText, finalText, interim].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
    };
    rec.onerror = function (event) {
      const why = {
        "not-allowed": "لازم تسمح للصفحة تستعمل المايك (من القفل جنب الرابط).",
        "service-not-allowed": "لازم تسمح للصفحة تستعمل المايك.",
        "no-speech": "ما سمعت شي. قرّب عالمايك وجرّب مرة تانية.",
        "network": "التعرّف عالحكي بدو إنترنت.",
        "audio-capture": "ما في مايك شغّال عالجهاز.",
      }[event.error] || "صار خطأ بالمايك (" + event.error + ").";
      setMsg("aiVoiceMsg", why, "error");
    };
    // ما منبعت لحالنا: الكلام بيضل بالخانة، بتراجعو وبتصلّحو، وبتكبس «إرسال»
    rec.onend = function () {
      voice.listening = false;
      setMicLook(false);
      if (window.MatajerOfficeScene) window.MatajerOfficeScene.listen(false);
      if (input.value.trim()) {
        setMsg("aiVoiceMsg", "راجع الكلام، صلّحو إذا بدك، وكبوس «إرسال». (أو 🎤 لتكمّل حكي)", "");
        input.focus();
        const end = input.value.length;
        try { input.setSelectionRange(end, end); } catch (_) { /* مش مهم */ }
      } else if (!$("aiVoiceMsg").classList.contains("error")) {
        setMsg("aiVoiceMsg", "", "");
      }
    };

    mic.addEventListener("click", function () {
      if (voice.listening) { rec.stop(); return; }
      if (voice.busy) return;
      stopSpeaking();
      setMsg("aiVoiceMsg", "", "");
      try { rec.start(); } catch (_) { /* كان شغّال */ }
    });
  }

  window.openAiOffice = function () {
    renderShell();
    loadStatus();
    loadHistory();
  };

  // المكتب صار بالواجهة الرئيسية: منفتحو لحالو أول ما يتأكد تسجيل دخول الأدمن.
  let opened = false;
  function openWhenReady(user) {
    if (opened || !user || !$("aiOfficeRoot")) return;
    opened = true;
    window.openAiOffice();
  }
  if (typeof auth !== "undefined" && auth && typeof auth.onAuthStateChanged === "function") {
    auth.onAuthStateChanged(openWhenReady);
  } else if (document.readyState !== "loading") {
    renderShell();
  } else {
    document.addEventListener("DOMContentLoaded", renderShell);
  }
})();
