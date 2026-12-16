let adminStores = [];
let adminAllStores = [];
let currentStoreMode = "add";
let currentSectionMode = "add";
let currentGroupMode = "add";
let adminSections = [];
let adminGroups = [];

// قوائم خاصة بتبويب العروض حتى لا تتداخل مع تبويب المنتجات
let adminOfferSections = [];
let adminOfferGroups = [];
let adminOffersCache = [];
let adminOffersFiltered = [];
let currentOfferMode = "add";
let currentEditingOfferPath = "";
let currentEditingOfferImageUrl = "";
let compressedOfferImageBlob = null;
let compressedOfferImageExtension = "webp";
let offersCurrentPage = 1;
const offersPageSize = 20;

// السلايدر / البانرات
let adminBannersCache = [];
let adminBannersFiltered = [];
let currentBannerMode = "add";
let currentEditingBannerId = "";
let currentEditingBannerImageUrl = "";
let currentEditingBannerStoragePath = "";
let compressedBannerImageBlob = null;
let compressedBannerImageExtension = "webp";
let bannersCurrentPage = 1;
const bannersPageSize = 20;

// إدارة الإشعارات / الطلبات / المشتركين — V33
let currentNotificationMode = "add";
let adminNotificationsCache = [];
let adminOrdersCache = [];
let adminUsersCache = [];

// صورة المنتج الرئيسية: تُضغط محليًا ثم تُرفع تلقائيًا إلى Firebase Storage
let selectedProductImageFile = null;
let compressedProductImageBlob = null;
let compressedProductImageExtension = "webp";

// صورة المتجر: ضغط محلي ثم رفع إلى Firebase Storage عند الحفظ
let compressedStoreImageBlob = null;
let compressedStoreImageExtension = "webp";

// صور المنتج الإضافية (معرض التفاصيل، اختياري ومتعدد): قائمة تتراكم مع كل اختيار جديد
let productDetailImages = [];
let productDetailImageIdCounter = 0;

/* =========================
   INIT
========================= */

// تشخيص مؤقت: بيلف كل خطوة تحميل أساسية بـtry/catch حتى لو وحدة فشلت
// ما توقف اللي بعدها بصمت — وبتطبع بالضبط أي خطوة فشلت وليش بالـConsole.
async function runInitStep(label, fn) {
  try {
    await fn();
  } catch (error) {
    console.error("[INIT] فشلت خطوة التحميل: " + label, error);
  }
}

document.addEventListener("DOMContentLoaded", async function () {
  await runInitStep("loadStoresForAdmin", loadStoresForAdmin);

  setupAdminTranslationButtons();
  setupProductForm();
  setupProductImageUpload();
  setupProductDetailImagesUpload();
  setupAllProductEditImageUpload();
  setupOfferForm();
  setupOfferImageUpload();
  setupStoreForm();
  setupStoreImageUpload();
  setupSectionForm();
  setupGroupForm();
  setupBannerForm();
  setupBannerImageUpload();
  setupNotificationForm();
  setTimeout(async function () { await loadNotificationSectionsForSelectedStore(); await loadNotificationOffersForSelectedStore(); }, 600);

  const productStoreSelect = document.getElementById("productStoreId");
  if (productStoreSelect) {
    productStoreSelect.addEventListener("change", async function () {
      const buttonSelect = document.getElementById("productButtonType");
      const areaInput = document.getElementById("productArea");
      if (buttonSelect) buttonSelect.value = "store_default";
      if (areaInput) areaInput.value = "";
      updateProductStoreDefaultsUI();
      await loadSectionsForSelectedStore();
      await loadGroupsForSelectedSection();
      await refreshProductOrderAfterSelection();
    });
  }

  const productSectionSelect = document.getElementById("productSectionId");
  if (productSectionSelect) {
    productSectionSelect.addEventListener("change", async function () {
      await loadGroupsForSelectedSection();
      await refreshProductOrderAfterSelection();
    });
  }

  const productGroupSelect = document.getElementById("productGroupId");
  if (productGroupSelect) {
    productGroupSelect.addEventListener("change", refreshProductOrderAfterSelection);
  }

  const offerStoreSelect = document.getElementById("offerStoreId");
  if (offerStoreSelect) {
    offerStoreSelect.addEventListener("change", async function () {
      updateOfferStoreDefaultsUI();
      await loadOfferSectionsForSelectedStore();
      await loadOfferGroupsForSelectedSection();
      if (!currentEditingOfferPath) await refreshOfferOrderAfterSelection();
    });
  }

  const offerSectionSelect = document.getElementById("offerSectionId");
  if (offerSectionSelect) {
    offerSectionSelect.addEventListener("change", loadOfferGroupsForSelectedSection);
  }

  const notificationStoreSelect = document.getElementById("notificationStoreId");
  if (notificationStoreSelect) {
    notificationStoreSelect.addEventListener("change", async function () {
      await loadNotificationSectionsForSelectedStore();
      await loadNotificationOffersForSelectedStore();
    });
  }

  const notificationSectionSelect = document.getElementById("notificationSectionId");
  if (notificationSectionSelect) {
    notificationSectionSelect.addEventListener("change", loadNotificationOffersForSelectedStore);
  }

  const notificationOfferSelect = document.getElementById("notificationOfferPath");
  if (notificationOfferSelect) {
    notificationOfferSelect.addEventListener("change", fillNotificationFromSelectedOffer);
  }

  const groupStoreSelect = document.getElementById("groupStoreId");
  if (groupStoreSelect) {
    groupStoreSelect.addEventListener("change", async function () {
      await loadSectionsForGroupStore();
      await loadGroupsManagerForSection();
    });
  }

  const groupSectionSelect = document.getElementById("groupSectionId");
  if (groupSectionSelect) {
    groupSectionSelect.addEventListener("change", loadGroupsManagerForSection);
  }

  const sectionStoreSelect = document.getElementById("sectionStoreId");
  if (sectionStoreSelect) {
    sectionStoreSelect.addEventListener("change", loadSectionsManagerForStore);
  }

  const storeEditSelect = document.getElementById("storeEditSelect");
  if (storeEditSelect) {
    storeEditSelect.addEventListener("change", loadSelectedStoreForEdit);
  }

  const sectionEditStoreId = document.getElementById("sectionEditStoreId");
  if (sectionEditStoreId) sectionEditStoreId.addEventListener("change", loadSectionsForSectionEditStore);
  const sectionEditSelect = document.getElementById("sectionEditSelect");
  if (sectionEditSelect) sectionEditSelect.addEventListener("change", loadSelectedSectionForEdit);

  const groupEditStoreId = document.getElementById("groupEditStoreId");
  if (groupEditStoreId) groupEditStoreId.addEventListener("change", loadSectionsForGroupEditStore);
  const groupEditSectionId = document.getElementById("groupEditSectionId");
  if (groupEditSectionId) groupEditSectionId.addEventListener("change", loadGroupsForGroupEditSection);
  const groupEditSelect = document.getElementById("groupEditSelect");
  if (groupEditSelect) groupEditSelect.addEventListener("change", loadSelectedGroupForEdit);

  updateProductStoreDefaultsUI();
  await runInitStep("loadSectionsForSelectedStore", loadSectionsForSelectedStore);
  await runInitStep("refreshProductOrderAfterSelection", refreshProductOrderAfterSelection);
  await runInitStep("loadOfferSectionsForSelectedStore", loadOfferSectionsForSelectedStore);
  await runInitStep("loadSectionsManagerForStore", loadSectionsManagerForStore);

  if (document.getElementById("usersTab")) {
    await runInitStep("loadUsersForAdmin", loadUsersForAdmin);
  }

  if (document.getElementById("dashboardTab")) {
    await runInitStep("loadAdminStats", loadAdminStats);
  }
});


/* =========================
   SAFE AUTO TRANSLATION
   Requires callable Firebase Function:
   translateAdminText
========================= */

function setupAdminTranslationButtons() {
  document.querySelectorAll("[data-translate-pairs]").forEach(function (button) {
    if (button.dataset.translationReady === "1") return;
    button.dataset.translationReady = "1";

    button.addEventListener("click", async function () {
      await translateFieldsFromButton(button);
    });
  });
}

function setTranslationStatus(messageId, text, type) {
  const element = document.getElementById(messageId);
  if (!element) return;

  element.textContent = text || "";
  element.classList.remove("success", "error");

  if (type === "success") element.classList.add("success");
  if (type === "error") element.classList.add("error");
}

function parseTranslationPairs(rawPairs) {
  return String(rawPairs || "")
    .split(",")
    .map(function (pair) {
      const parts = pair.split(":").map(function (part) {
        return part.trim();
      });

      return {
        sourceId: parts[0] || "",
        targetId: parts[1] || ""
      };
    })
    .filter(function (pair) {
      return pair.sourceId && pair.targetId;
    });
}

async function translateFieldsFromButton(button) {
  const pairs = parseTranslationPairs(button.dataset.translatePairs);
  const messageId = button.dataset.translateMessage || "";

  if (!pairs.length) return;

  const items = pairs.map(function (pair) {
    const source = document.getElementById(pair.sourceId);
    return {
      sourceId: pair.sourceId,
      targetId: pair.targetId,
      text: source ? source.value.trim() : ""
    };
  });

  const nonEmptyItems = items.filter(function (item) {
    return item.text.length > 0;
  });

  if (!nonEmptyItems.length) {
    setTranslationStatus(
      messageId,
      "اكتب النص العربي أولاً.",
      "error"
    );
    return;
  }

  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "جاري الترجمة...";
  setTranslationStatus(messageId, "يتم الآن ترجمة النص إلى الإنجليزية...", "");

  try {
    if (
      typeof firebase === "undefined" ||
      !firebase.functions ||
      typeof firebase.functions !== "function"
    ) {
      throw new Error("Firebase Functions SDK غير محمّل");
    }

    // الترجمة محمية على السيرفر: لازم تكون جلسة الأدمن جاهزة
    // ونطلب Token جديد قبل استدعاء الـCallable حتى يصل request.auth للـFunction.
    if (typeof auth === "undefined" || !auth || !auth.currentUser) {
      throw new Error("جلسة الأدمن غير جاهزة. سجّل الدخول من جديد ثم جرّب الترجمة.");
    }

    await auth.currentUser.getIdToken(true);

    const functions = firebase.app().functions("us-central1");
    const translateAdminText = functions.httpsCallable("translateAdminText");

    const response = await translateAdminText({
      texts: nonEmptyItems.map(function (item) {
        return item.text;
      }),
      sourceLanguage: "ar",
      targetLanguage: "en"
    });

    const result = response && response.data ? response.data : {};
    const translations = Array.isArray(result.translations)
      ? result.translations
      : [];

    if (translations.length !== nonEmptyItems.length) {
      throw new Error("عدد الترجمات المستلمة غير صحيح");
    }

    nonEmptyItems.forEach(function (item, index) {
      const target = document.getElementById(item.targetId);
      if (target) {
        target.value = String(translations[index] || "").trim();
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    setTranslationStatus(
      messageId,
      "تمت الترجمة ✅ راجع النص الإنجليزي قبل الحفظ.",
      "success"
    );
  } catch (error) {
    console.error("Admin translation error:", error);

    const code = String(error && error.code ? error.code : "").toLowerCase();
    let message = "تعذر إجراء الترجمة.";

    if (code.includes("unauthenticated")) {
      message = "جلسة الدخول غير معتمدة لدى خدمة الترجمة. سجّل الخروج والدخول ثم جرّب مجددًا.";
    } else if (code.includes("permission-denied")) {
      message = "خدمة الترجمة رفضت مصدر صفحة الأدمن. يجب استخدام نسخة الـFunction المعتمدة على تسجيل دخول Admin.";
    } else if (code.includes("not-found")) {
      message = "Firebase Function باسم translateAdminText غير منشورة في us-central1.";
    } else if (code.includes("unavailable")) {
      message = "خدمة الترجمة غير متاحة مؤقتًا. جرّب مرة ثانية.";
    } else if (error && error.message) {
      const cleanMessage = String(error.message).trim();
      if (cleanMessage) message += ` (${cleanMessage})`;
    }

    setTranslationStatus(messageId, message, "error");
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}



function setBulkTranslationMessage(text, type) {
  const box = document.getElementById("bulkTranslationMessage");
  if (!box) return;

  box.textContent = text || "";
  box.classList.add("show");
  box.classList.remove("success", "error");

  if (type === "success") box.classList.add("success");
  if (type === "error") box.classList.add("error");
}

async function translateAllMissingContent() {
  const ok = confirm(
    "سيتم ترجمة كل الحقول الإنجليزية الناقصة في المنتجات والعروض والمتاجر والأقسام والمجموعات والسلايدر والإشعارات. متابعة؟"
  );

  if (!ok) return;

  setBulkTranslationMessage(
    "جاري فحص Firebase وترجمة البيانات الناقصة... قد تستغرق العملية عدة دقائق.",
    ""
  );

  try {
    if (
      typeof firebase === "undefined" ||
      !firebase.functions ||
      typeof firebase.functions !== "function"
    ) {
      throw new Error("Firebase Functions SDK غير محمّل");
    }

    const callable = firebase
      .functions()
      .httpsCallable("translateMissingAdminContent");

    const response = await callable({});
    const data = response && response.data ? response.data : {};
    const summary = data.summary || {};

    setBulkTranslationMessage(
      `اكتملت الترجمة ✅ تم تحديث ${summary.updatedDocuments || 0} مستند، وترجمة ${summary.translatedFields || 0} حقل.`,
      "success"
    );
  } catch (error) {
    console.error("Bulk translation error:", error);
    setBulkTranslationMessage(
      `تعذر إكمال الترجمة الجماعية: ${error && error.message ? error.message : "خطأ غير معروف"}`,
      "error"
    );
  }
}


/* =========================
   TABS
========================= */

function showAdminTab(tabId, btn) {
  document.querySelectorAll(".admin-card").forEach(function (card) {
    card.classList.add("hidden");
  });

  const tab = document.getElementById(tabId);
  if (tab) {
    tab.classList.remove("hidden");
  }

  document.querySelectorAll(".tab-btn").forEach(function (button) {
    button.classList.remove("active");
  });

  if (btn) {
    btn.classList.add("active");
  }

  if (tabId === "usersTab") {
    loadUsersForAdmin();
  }

  if (tabId === "statsTab") {
    loadAdminStats();
  }

  if (tabId === "sectionsTab") {
    loadSectionsManagerForStore();
  }

  if (tabId === "offersTab") {
    loadOffersForAdmin();
  }

  if (tabId === "bannerTab") {
    loadBannersForAdmin();
  }

  if (tabId === "notificationTab" && currentNotificationMode === "manage") {
    loadNotificationsForAdmin();
  }

  if (tabId === "ordersTab") {
    loadOrdersForAdmin();
  }
}

/* =========================
   LOAD STORES
========================= */

async function loadStoresForAdmin() {
  const productStoreSelect = document.getElementById("productStoreId");
  const offerStoreSelect = document.getElementById("offerStoreId");
  const bannerStoreSelect = document.getElementById("bannerStoreId");
  const notificationStoreSelect = document.getElementById("notificationStoreId");
  const sectionStoreSelect = document.getElementById("sectionStoreId");
  const groupStoreSelect = document.getElementById("groupStoreId");
  const storeEditSelect = document.getElementById("storeEditSelect");
  const sectionEditStoreSelect = document.getElementById("sectionEditStoreId");
  const groupEditStoreSelect = document.getElementById("groupEditStoreId");

  if (productStoreSelect) productStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;
  if (offerStoreSelect) offerStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;
  if (bannerStoreSelect) bannerStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;
  if (notificationStoreSelect) notificationStoreSelect.innerHTML = `<option value="">إشعار عام - بدون متجر محدد</option>`;
  if (sectionStoreSelect) sectionStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;
  if (groupStoreSelect) groupStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;
  if (storeEditSelect) storeEditSelect.innerHTML = `<option value="">اختر متجر للتعديل</option>`;
  if (sectionEditStoreSelect) sectionEditStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;
  if (groupEditStoreSelect) groupEditStoreSelect.innerHTML = `<option value="">اختر المتجر</option>`;

  try {
    const snapshot = await db.collection("categories")
      .orderBy("order", "asc")
      .get();

    adminStores = [];
    adminAllStores = [];

    snapshot.forEach(function (doc) {
      const data = doc.data() || {};
      const isActive = data.active !== false;

      const store = {
        id: doc.id,
        title: data.title || data.name || doc.id,
        name: data.name || data.title || doc.id,
        subtitle: data.subtitle || "",
        area: data.area || "",
        whatsapp: data.whatsapp || data.whatsappNumber || data.phone || "",
        customOrderMessage: data.whatsappMessage || data.customOrderMessage || data.messageWhatsapp || "",
        defaultButtonType: ["cart", "buy", "order"].includes(String(data.defaultButtonType || ""))
          ? String(data.defaultButtonType)
          : "cart",
        useProductArea: data.useProductArea !== false,
        active: isActive
      };

      adminAllStores.push(store);

      // قائمة تعديل المتاجر تعرض المفعّل والموقوف حتى ما يختفي متجر من الإدارة.
      if (storeEditSelect) {
        const editOption = document.createElement("option");
        editOption.value = store.id;
        editOption.textContent = `${store.title} - ${store.id}${isActive ? "" : " — موقوف"}`;
        storeEditSelect.appendChild(editOption);
      }

      [sectionEditStoreSelect, groupEditStoreSelect].forEach(function (select) {
        if (!select) return;
        const option = document.createElement("option");
        option.value = store.id;
        option.textContent = `${store.title} - ${store.id}${isActive ? "" : " — موقوف"}`;
        select.appendChild(option);
      });

      // باقي القوائم التشغيلية تعرض المتاجر المفعّلة فقط.
      if (!isActive) return;

      adminStores.push(store);

      const targets = [
        productStoreSelect,
        offerStoreSelect,
        bannerStoreSelect,
        notificationStoreSelect,
        sectionStoreSelect,
        groupStoreSelect
      ];

      targets.forEach(function (select) {
        if (!select) return;
        const option = document.createElement("option");
        option.value = store.id;
        option.textContent = `${store.title} - ${store.id}`;
        select.appendChild(option);
      });
    });

  } catch (error) {
    console.error("Error loading stores:", error);

    if (productStoreSelect) productStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (offerStoreSelect) offerStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (bannerStoreSelect) bannerStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (notificationStoreSelect) notificationStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (sectionStoreSelect) sectionStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (groupStoreSelect) groupStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (storeEditSelect) storeEditSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (sectionEditStoreSelect) sectionEditStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
    if (groupEditStoreSelect) groupEditStoreSelect.innerHTML = `<option value="">خطأ بتحميل المتاجر</option>`;
  }
}

function getStoreById(storeId) {
  return adminStores.find(function (store) {
    return store.id === storeId;
  });
}

function getButtonTypeLabel(buttonType) {
  if (buttonType === "buy") return "شراء الآن";
  if (buttonType === "order") return "اطلب الآن";
  return "إضافة للسلة";
}

function getButtonTypeLabelEn(buttonType) {
  if (buttonType === "buy") return "Buy Now";
  if (buttonType === "order") return "Order Now";
  return "Add to Cart";
}

function updateProductStoreDefaultsUI() {
  const storeSelect = document.getElementById("productStoreId");
  const buttonSelect = document.getElementById("productButtonType");
  const buttonHint = document.getElementById("productButtonTypeHint");
  const areaField = document.getElementById("productAreaField");
  const areaInput = document.getElementById("productArea");
  const areaHint = document.getElementById("productAreaHint");

  const storeId = storeSelect ? storeSelect.value.trim() : "";
  const store = storeId ? getStoreById(storeId) : null;

  if (!store) {
    if (buttonHint) buttonHint.textContent = "اختر المتجر أولاً ليظهر نوع الزر الافتراضي.";
    if (areaField) areaField.classList.remove("hidden");
    if (areaInput) {
      areaInput.value = "";
      areaInput.disabled = false;
      areaInput.placeholder = "اتركها فارغة لاستخدام منطقة المتجر";
    }
    if (areaHint) areaHint.textContent = "اختر المتجر أولاً.";
    return;
  }

  if (buttonSelect && !buttonSelect.value) buttonSelect.value = "store_default";
  if (buttonHint) {
    buttonHint.textContent = `إعداد المتجر الحالي: ${getButtonTypeLabel(store.defaultButtonType)}. اترك الخيار على "استخدام إعداد المتجر" إلا إذا بدك استثناء لهذا المنتج.`;
  }

  if (store.useProductArea === false) {
    if (areaField) areaField.classList.add("hidden");
    if (areaInput) {
      areaInput.value = "";
      areaInput.disabled = true;
    }
  } else {
    if (areaField) areaField.classList.remove("hidden");
    if (areaInput) {
      areaInput.disabled = false;
      areaInput.placeholder = store.area
        ? `اختياري — الافتراضي: ${store.area}`
        : "اختياري — اكتب منطقة هذا المنتج عند الحاجة";
    }
    if (areaHint) {
      areaHint.textContent = store.area
        ? `إذا تركتها فارغة سيستخدم المنتج منطقة المتجر: ${store.area}`
        : "المنطقة مفعلة لهذا المتجر، لكن ما في منطقة افتراضية محفوظة.";
    }
  }
}

function updateStoreAreaSettingsUI() {
  const useArea = document.getElementById("storeUseProductArea");
  const areaField = document.getElementById("storeAreaField");
  const areaInput = document.getElementById("storeArea");
  const enabled = useArea ? useArea.checked : true;

  if (areaField) areaField.classList.toggle("disabled-field", !enabled);
  if (areaInput) areaInput.disabled = !enabled;
}

/* =========================
   LOAD SECTIONS FOR PRODUCT
========================= */

async function loadSectionsForSelectedStore() {
  const storeSelect = document.getElementById("productStoreId");
  const sectionSelect = document.getElementById("productSectionId");

  if (!storeSelect || !sectionSelect) return;

  const storeId = storeSelect.value.trim();

  adminSections = [];

  if (!storeId) {
    sectionSelect.innerHTML = `<option value="">اختر متجر أولاً</option>`;
    return;
  }

  sectionSelect.innerHTML = `<option value="">جاري تحميل الأقسام...</option>`;

  try {
    const snapshot = await db
      .collection("stores")
      .doc(storeId)
      .collection("sections")
      .get();

    snapshot.forEach(function (doc) {
      const data = doc.data();

      if (data.active === false) return;

      adminSections.push({
        id: doc.id,
        title: data.title || data.name || doc.id,
        order: typeof data.order === "number" ? data.order : 999999
      });
    });

    adminSections.sort(function (a, b) {
      return a.order - b.order;
    });

    if (adminSections.length === 0) {
      sectionSelect.innerHTML = `<option value="">بدون قسم - الحفظ داخل المتجر مباشرة</option>`;
      return;
    }

    sectionSelect.innerHTML = `
      <option value="">بدون قسم - الحفظ داخل المتجر مباشرة</option>
      ${adminSections.map(function (section) {
        return `<option value="${section.id}">${section.title}</option>`;
      }).join("")}
    `;

  } catch (error) {
    console.error("Error loading sections:", error);
    sectionSelect.innerHTML = `<option value="">تعذر تحميل الأقسام</option>`;
  }
}

function getSectionById(sectionId) {
  return adminSections.find(function (section) {
    return section.id === sectionId;
  });
}

function getGroupById(groupId) {
  return adminGroups.find(function (group) {
    return group.id === groupId;
  });
}

async function loadGroupsForSelectedSection() {
  const storeSelect = document.getElementById("productStoreId");
  const sectionSelect = document.getElementById("productSectionId");
  const groupSelect = document.getElementById("productGroupId");

  if (!storeSelect || !sectionSelect || !groupSelect) return;

  const storeId = storeSelect.value.trim();
  const sectionId = sectionSelect.value.trim();

  adminGroups = [];

  if (!storeId || !sectionId) {
    groupSelect.innerHTML = `<option value="">بدون مجموعة / اختر قسم أولاً</option>`;
    return;
  }

  groupSelect.innerHTML = `<option value="">جاري تحميل المجموعات...</option>`;

  try {
    const snapshot = await db
      .collection("stores")
      .doc(storeId)
      .collection("sections")
      .doc(sectionId)
      .collection("groups")
      .get();

    snapshot.forEach(function (doc) {
      const data = doc.data() || {};
      if (data.active === false) return;
      adminGroups.push({
        id: doc.id,
        title: data.title || data.name || doc.id,
        order: typeof data.order === "number" ? data.order : 999999
      });
    });

    adminGroups.sort(function (a, b) {
      return a.order - b.order;
    });

    if (adminGroups.length === 0) {
      groupSelect.innerHTML = `<option value="">بدون مجموعة - الحفظ داخل القسم مباشرة</option>`;
      return;
    }

    groupSelect.innerHTML = `
      <option value="">بدون مجموعة - الحفظ داخل القسم مباشرة</option>
      ${adminGroups.map(function (group) {
        return `<option value="${group.id}">${escapeHtml(group.title)}</option>`;
      }).join("")}
    `;

  } catch (error) {
    console.error("Error loading groups:", error);
    groupSelect.innerHTML = `<option value="">تعذر تحميل المجموعات</option>`;
  }
}



/* =========================
   LOAD SECTIONS FOR OFFERS
========================= */

async function loadOfferSectionsForSelectedStore() {
  const storeSelect = document.getElementById("offerStoreId");
  const sectionSelect = document.getElementById("offerSectionId");

  if (!storeSelect || !sectionSelect) return;

  const storeId = storeSelect.value.trim();

  adminOfferSections = [];

  if (!storeId) {
    sectionSelect.innerHTML = `<option value="">اختر متجر أولاً</option>`;
    return;
  }

  sectionSelect.innerHTML = `<option value="">جاري تحميل الأقسام...</option>`;

  try {
    const snapshot = await db
      .collection("stores")
      .doc(storeId)
      .collection("sections")
      .get();

    snapshot.forEach(function (doc) {
      const data = doc.data() || {};

      if (data.active === false) return;

      adminOfferSections.push({
        id: doc.id,
        title: data.title || data.name || doc.id,
        order: typeof data.order === "number" ? data.order : 999999
      });
    });

    adminOfferSections.sort(function (a, b) {
      return a.order - b.order;
    });

    if (adminOfferSections.length === 0) {
      sectionSelect.innerHTML = `<option value="">بدون قسم - الحفظ داخل المتجر مباشرة</option>`;
      return;
    }

    sectionSelect.innerHTML = `
      <option value="">بدون قسم - الحفظ داخل المتجر مباشرة</option>
      ${adminOfferSections.map(function (section) {
        return `<option value="${escapeHtml(section.id)}">${escapeHtml(section.title)}</option>`;
      }).join("")}
    `;

  } catch (error) {
    console.error("Error loading offer sections:", error);
    sectionSelect.innerHTML = `<option value="">تعذر تحميل الأقسام</option>`;
  }
}

function getOfferSectionById(sectionId) {
  return adminOfferSections.find(function (section) {
    return section.id === sectionId;
  });
}

function getOfferGroupById(groupId) {
  return adminOfferGroups.find(function (group) {
    return group.id === groupId;
  });
}

async function loadOfferGroupsForSelectedSection() {
  const storeSelect = document.getElementById("offerStoreId");
  const sectionSelect = document.getElementById("offerSectionId");
  const groupSelect = document.getElementById("offerGroupId");

  if (!storeSelect || !sectionSelect || !groupSelect) return;

  const storeId = storeSelect.value.trim();
  const sectionId = sectionSelect.value.trim();

  adminOfferGroups = [];

  if (!storeId || !sectionId) {
    groupSelect.innerHTML = `<option value="">بدون مجموعة / اختر قسم أولاً</option>`;
    return;
  }

  groupSelect.innerHTML = `<option value="">جاري تحميل المجموعات...</option>`;

  try {
    const snapshot = await db
      .collection("stores")
      .doc(storeId)
      .collection("sections")
      .doc(sectionId)
      .collection("groups")
      .get();

    snapshot.forEach(function (doc) {
      const data = doc.data() || {};
      if (data.active === false) return;

      adminOfferGroups.push({
        id: doc.id,
        title: data.title || data.name || doc.id,
        order: typeof data.order === "number" ? data.order : 999999
      });
    });

    adminOfferGroups.sort(function (a, b) {
      return a.order - b.order;
    });

    if (adminOfferGroups.length === 0) {
      groupSelect.innerHTML = `<option value="">بدون مجموعة - الحفظ داخل القسم مباشرة</option>`;
      return;
    }

    groupSelect.innerHTML = `
      <option value="">بدون مجموعة - الحفظ داخل القسم مباشرة</option>
      ${adminOfferGroups.map(function (group) {
        return `<option value="${escapeHtml(group.id)}">${escapeHtml(group.title)}</option>`;
      }).join("")}
    `;

  } catch (error) {
    console.error("Error loading offer groups:", error);
    groupSelect.innerHTML = `<option value="">تعذر تحميل المجموعات</option>`;
  }
}

/* =========================
   OFFERS — ADD / MANAGE
========================= */

function setOfferMode(mode) {
  currentOfferMode = mode === "manage" ? "manage" : "add";
  const addPanel = document.getElementById("offerAddPanel");
  const managePanel = document.getElementById("offerManagePanel");
  const addBtn = document.getElementById("offerAddModeBtn");
  const manageBtn = document.getElementById("offerManageModeBtn");

  if (addPanel) addPanel.classList.toggle("hidden", currentOfferMode !== "add");
  if (managePanel) managePanel.classList.toggle("hidden", currentOfferMode !== "manage");
  if (addBtn) addBtn.classList.toggle("active", currentOfferMode === "add");
  if (manageBtn) manageBtn.classList.toggle("active", currentOfferMode === "manage");

  if (currentOfferMode === "manage") {
    cancelOfferEdit(false);
    loadOffersForAdmin();
  }
}

function setupOfferForm() {
  const form = document.getElementById("offerForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    await saveOfferFromForm();
  });
}

function updateOfferStoreDefaultsUI() {
  const storeId = document.getElementById("offerStoreId")?.value.trim() || "";
  const store = getStoreById(storeId);
  const areaRow = document.getElementById("offerAreaRow");
  const areaInput = document.getElementById("offerArea");
  const hint = document.getElementById("offerAreaHint");

  if (!store) {
    if (areaRow) areaRow.classList.remove("hidden");
    if (hint) hint.textContent = "إذا تركتها فارغة، يستخدم النظام منطقة المتجر تلقائيًا.";
    return;
  }

  if (store.useProductArea === false) {
    if (areaRow) areaRow.classList.add("hidden");
    if (areaInput) areaInput.value = "";
  } else {
    if (areaRow) areaRow.classList.remove("hidden");
    if (hint) hint.textContent = store.area
      ? `منطقة المتجر الحالية: ${store.area}. اترك الحقل فارغًا لاستخدامها.`
      : "هذا المتجر لا يملك منطقة افتراضية. اكتب منطقة العرض إذا لزم.";
  }
}

function setupOfferImageUpload() {
  const input = document.getElementById("offerImageFile");
  if (!input || input.dataset.ready === "1") return;
  input.dataset.ready = "1";

  input.addEventListener("change", async function () {
    const file = input.files && input.files[0] ? input.files[0] : null;
    if (!file) return;
    if (!String(file.type || "").startsWith("image/")) {
      showMessage("offerMessage", "الملف المختار ليس صورة", "red");
      input.value = "";
      return;
    }

    const box = document.getElementById("offerImagePreviewBox");
    const preview = document.getElementById("offerImagePreview");
    const original = document.getElementById("offerImageOriginalSize");
    const compressed = document.getElementById("offerImageCompressedSize");
    if (box) box.classList.remove("hidden");
    if (original) original.textContent = formatFileSize(file.size);
    setOfferImageStatus("جاري ضغط الصورة...", "#555");

    try {
      const result = await compressImageToTarget(file, 80 * 1024);
      compressedOfferImageBlob = result.blob;
      compressedOfferImageExtension = result.extension;
      if (preview) preview.src = URL.createObjectURL(result.blob);
      if (compressed) compressed.textContent = formatFileSize(result.blob.size);
      setOfferImageStatus("الصورة جاهزة للرفع ✅", "green");
    } catch (error) {
      console.error("Error compressing offer image:", error);
      compressedOfferImageBlob = file;
      compressedOfferImageExtension = getImageExtension(file.type);
      if (preview) preview.src = URL.createObjectURL(file);
      if (compressed) compressed.textContent = "—";
      setOfferImageStatus("تعذر الضغط، سيتم رفع الصورة الأصلية", "orange");
    }
  });
}

function setOfferImageStatus(text, color) {
  const el = document.getElementById("offerImageUploadStatus");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#333";
}

function resetOfferImageState(clearInput, keepExistingPreview) {
  compressedOfferImageBlob = null;
  compressedOfferImageExtension = "webp";
  const input = document.getElementById("offerImageFile");
  const box = document.getElementById("offerImagePreviewBox");
  const preview = document.getElementById("offerImagePreview");
  const original = document.getElementById("offerImageOriginalSize");
  const compressed = document.getElementById("offerImageCompressedSize");
  if (clearInput && input) input.value = "";
  if (!keepExistingPreview) {
    if (box) box.classList.add("hidden");
    if (preview) preview.removeAttribute("src");
  }
  if (original) original.textContent = "—";
  if (compressed) compressed.textContent = "—";
  setOfferImageStatus("", "");
}

async function uploadOfferImageToFirebase(storeId, offerDocId) {
  if (!compressedOfferImageBlob) return "";
  if (!firebase.storage) throw new Error("Firebase Storage SDK غير محمّل");

  const path = `stores/${cleanId(storeId)}/offers/${cleanId(offerDocId)}/main.${compressedOfferImageExtension}`;
  const ref = firebase.storage().ref().child(path);
  await ref.put(compressedOfferImageBlob, {
    contentType: compressedOfferImageBlob.type || "image/webp",
    customMetadata: { storeId: storeId || "", offerId: offerDocId || "" }
  });
  return await ref.getDownloadURL();
}

function setOfferOrderStatus(text, color) {
  const el = document.getElementById("offerOrderStatus");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#666";
}

async function getNextOfferOrder(storeId) {
  const orderInput = document.getElementById("offerOrder");
  if (!storeId) {
    if (orderInput) orderInput.value = "1";
    setOfferOrderStatus("اختر المتجر ليحسب النظام ترتيب العرض التالي تلقائيًا.", "#666");
    return 1;
  }

  setOfferOrderStatus("جاري حساب ترتيب العرض التالي...", "#555");
  try {
    const snapshot = await db.collection("stores").doc(storeId).collection("products").get();
    let maxOrder = 0;
    let count = 0;
    snapshot.forEach(function (doc) {
      const data = doc.data() || {};
      if (!isOfferData(data)) return;
      count += 1;
      const n = Number(data.order);
      if (Number.isFinite(n) && n > maxOrder) maxOrder = n;
    });
    const next = Math.max(1, maxOrder + 1);
    if (orderInput) orderInput.value = String(next);
    setOfferOrderStatus(`يوجد ${count} عرض مباشر بهذا المتجر — الترتيب التالي: ${next}`, "green");
    return next;
  } catch (error) {
    console.error("Error calculating offer order:", error);
    if (orderInput) orderInput.value = "1";
    setOfferOrderStatus("تعذر حساب الترتيب تلقائيًا.", "red");
    return 1;
  }
}

async function refreshOfferOrderAfterSelection() {
  const storeId = document.getElementById("offerStoreId")?.value.trim() || "";
  return await getNextOfferOrder(storeId);
}

async function saveOfferFromForm() {
  const storeId = document.getElementById("offerStoreId")?.value.trim() || "";
  const store = getStoreById(storeId) || adminAllStores.find(function (s) { return s.id === storeId; });
  const sectionId = document.getElementById("offerSectionId")?.value.trim() || "";
  const selectedSection = sectionId ? getOfferSectionById(sectionId) : null;
  const groupId = document.getElementById("offerGroupId")?.value.trim() || "";
  const selectedGroup = groupId ? getOfferGroupById(groupId) : null;
  const title = document.getElementById("offerTitle")?.value.trim() || "";
  const titleEn = document.getElementById("offerTitleEn")?.value.trim() || "";
  const description = document.getElementById("offerDescription")?.value.trim() || "";
  const descriptionEn = document.getElementById("offerDescriptionEn")?.value.trim() || "";
  const price = document.getElementById("offerPrice")?.value.trim() || "";
  const currency = document.getElementById("offerCurrency")?.value.trim() || "LBP";
  const buttonText = document.getElementById("offerButtonText")?.value.trim() || "طلب العرض";
  const rawArea = document.getElementById("offerArea")?.value.trim() || "";
  const active = !!document.getElementById("offerActive")?.checked;

  if (!storeId || !store || !title || !description || !price) {
    showMessage("offerMessage", "عبّي الحقول المطلوبة", "red");
    return;
  }
  if (!currentEditingOfferPath && !compressedOfferImageBlob) {
    showMessage("offerMessage", "اختر صورة العرض من الجهاز", "red");
    return;
  }

  const isEditing = !!currentEditingOfferPath;
  let order = Number(document.getElementById("offerOrder")?.value || 1);
  if (!isEditing) order = await getNextOfferOrder(storeId);

  const offerDocId = isEditing
    ? String(currentEditingOfferPath.split("/").pop() || "offer")
    : createProductDocId(storeId, title, order);

  const area = store.useProductArea === false ? "" : (rawArea || store.area || "");
  let imageUrl = currentEditingOfferImageUrl || "";

  try {
    if (compressedOfferImageBlob) {
      setOfferImageStatus("جاري رفع الصورة إلى Firebase...", "#555");
      imageUrl = await uploadOfferImageToFirebase(storeId, offerDocId);
    }

    const data = {
      active,
      title,
      titleEn,
      name: title,
      description,
      descriptionEn,
      price,
      currency,
      type: "offer",
      category: "offers",
      isOffer: true,
      showInOffers: true,
      buttonText,
      buttonTextEn: "Order Offer",
      buttonType: "order",
      section: "offers",
      sectionId: "offers",
      sectionTitle: "العروض",
      area,
      image: imageUrl,
      imageUrl,
      images: imageUrl ? [imageUrl] : [],
      order,
      mainCategory: storeId,
      storeId,
      store: store.title,
      storeName: store.title,
      whatsapp: store.whatsapp || "",
      whatsappNumber: store.whatsapp || "",
      phone: store.whatsapp || "",
      whatsappMessage: store.customOrderMessage || "",
      customOrderMessage: store.customOrderMessage || "",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (sectionId) {
      data.originalSectionId = sectionId;
      data.originalSectionTitle = selectedSection ? selectedSection.title : sectionId;
    } else {
      data.originalSectionId = "";
      data.originalSectionTitle = "";
    }
    if (groupId) {
      data.originalGroupId = groupId;
      data.originalGroupTitle = selectedGroup ? selectedGroup.title : groupId;
      data.originalModelId = groupId;
      data.originalModelLabel = selectedGroup ? selectedGroup.title : groupId;
    } else {
      data.originalGroupId = "";
      data.originalGroupTitle = "";
      data.originalModelId = "";
      data.originalModelLabel = "";
    }

    if (isEditing) {
      // لا ننقل المسار أثناء التعديل؛ نحافظ على مرجع العرض القديم كما هو.
      await db.doc(currentEditingOfferPath).set(data, { merge: true });
      showMessage("offerMessage", "تم تعديل العرض بنجاح ✅", "green");
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("stores").doc(storeId).collection("products").doc(offerDocId).set(data, { merge: true });
      showMessage("offerMessage", "تم حفظ العرض بنجاح ✅", "green");
    }

    resetOfferForm();
    await loadOffersForAdmin(true);
    if (isEditing) setOfferMode("manage");
  } catch (error) {
    console.error("Error saving offer:", error);
    showMessage("offerMessage", "صار خطأ أثناء حفظ العرض", "red");
  }
}

function resetOfferForm() {
  const form = document.getElementById("offerForm");
  if (form) form.reset();
  currentEditingOfferPath = "";
  currentEditingOfferImageUrl = "";
  resetOfferImageState(true, false);
  const heading = document.getElementById("offerFormHeading");
  const hint = document.getElementById("offerFormHint");
  const submit = document.getElementById("offerSubmitBtn");
  const cancel = document.getElementById("offerCancelEditBtn");
  const storeSelect = document.getElementById("offerStoreId");
  if (heading) heading.textContent = "إضافة عرض جديد";
  if (hint) hint.textContent = "العرض يُحفظ ضمن واجهة العروض التابعة للمتجر. القسم والموديل للمرجع فقط.";
  if (submit) submit.textContent = "حفظ العرض";
  if (cancel) cancel.classList.add("hidden");
  if (storeSelect) storeSelect.disabled = false;
  const sectionSelect = document.getElementById("offerSectionId");
  const groupSelect = document.getElementById("offerGroupId");
  if (sectionSelect) sectionSelect.disabled = false;
  if (groupSelect) groupSelect.disabled = false;
  const currency = document.getElementById("offerCurrency");
  if (currency) currency.value = "LBP";
  const buttonText = document.getElementById("offerButtonText");
  if (buttonText) buttonText.value = "طلب العرض";
  const active = document.getElementById("offerActive");
  if (active) active.checked = true;
  updateOfferStoreDefaultsUI();
  loadOfferSectionsForSelectedStore();
  loadOfferGroupsForSelectedSection();
  refreshOfferOrderAfterSelection();
}

function cancelOfferEdit(clearMessage) {
  if (!currentEditingOfferPath) return;
  resetOfferForm();
  if (clearMessage !== false) showMessage("offerMessage", "تم إلغاء التعديل", "#555");
}

function isOfferData(data) {
  const type = String(data.type || "").toLowerCase().trim();
  const category = String(data.category || "").toLowerCase().trim();
  const mainCategory = String(data.mainCategory || "").toLowerCase().trim();
  return data.isOffer === true || data.showInOffers === true || type === "offer" || type.includes("offer") || category === "offer" || category === "offers" || mainCategory === "offer" || mainCategory === "offers";
}

function offerTitle(data, fallback) {
  return String(data.title || data.name || data.titleEn || data.nameEn || fallback || "عرض بدون اسم").trim();
}

function offerPrice(data) {
  const price = String(data.price || "0").trim();
  const currency = String(data.currency || "LBP").trim().toUpperCase();
  if (currency === "USD") return price + "$";
  if (currency === "TEXT") return price;
  return price + " L.L.";
}

function populateOfferStoreFilter() {
  const select = document.getElementById("offerStoreFilter");
  if (!select) return;
  const current = select.value;
  const map = new Map();
  adminAllStores.forEach(function (store) { map.set(store.id, store.title); });
  adminOffersCache.forEach(function (item) {
    if (item.storeId && !map.has(item.storeId)) map.set(item.storeId, item.storeName || item.storeId);
  });
  select.innerHTML = '<option value="">كل المتاجر</option>' + Array.from(map.entries()).map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");
  if (Array.from(select.options).some(function (o) { return o.value === current; })) select.value = current;
}

async function loadOffersForAdmin(forceReload) {
  const list = document.getElementById("offersAdminList");
  if (!list) return;
  if (!forceReload && adminOffersCache.length) {
    populateOfferStoreFilter();
    applyOfferFilters();
    return;
  }

  list.innerHTML = `<div class="loading-line">جاري تحميل العروض...</div>`;
  try {
    const offers = [];
    const seen = new Set();
    function pushOffer(doc, meta) {
      const data = doc.data() || {};
      if (!isOfferData(data)) return;
      const path = doc.ref.path;
      if (seen.has(path)) return;
      seen.add(path);
      offers.push(Object.assign({ id: doc.id, path: path, data: data }, meta || {}));
    }

    const [legacySnapshot, storesSnapshot] = await Promise.all([
      db.collection("products").get().catch(function () { return { forEach: function () {} }; }),
      db.collection("stores").get()
    ]);
    legacySnapshot.forEach(function (doc) {
      const data = doc.data() || {};
      pushOffer(doc, { storeId: data.storeId || data.mainCategory || "", storeName: data.storeName || "", sourceLabel: "products قديم" });
    });

    for (const storeDoc of storesSnapshot.docs) {
      const storeId = storeDoc.id;
      const storeData = storeDoc.data() || {};
      const storeName = storeData.title || storeData.name || storeId;
      const storeProducts = await storeDoc.ref.collection("products").get();
      storeProducts.forEach(function (doc) { pushOffer(doc, { storeId, storeName, sourceLabel: "واجهة العروض" }); });

      const sections = await storeDoc.ref.collection("sections").get();
      for (const sectionDoc of sections.docs) {
        const sectionId = sectionDoc.id;
        const sectionData = sectionDoc.data() || {};
        const sectionName = sectionData.title || sectionData.name || sectionId;
        const sectionProducts = await sectionDoc.ref.collection("products").get();
        sectionProducts.forEach(function (doc) { pushOffer(doc, { storeId, storeName, sectionName, sourceLabel: "داخل قسم" }); });
        const groups = await sectionDoc.ref.collection("groups").get();
        for (const groupDoc of groups.docs) {
          const groupId = groupDoc.id;
          const groupData = groupDoc.data() || {};
          const groupName = groupData.title || groupData.name || groupId;
          const groupProducts = await groupDoc.ref.collection("products").get();
          groupProducts.forEach(function (doc) { pushOffer(doc, { storeId, storeName, sectionName, groupName, sourceLabel: "داخل موديل" }); });
        }
      }
    }

    adminOffersCache = offers;
    populateOfferStoreFilter();
    updateOfferSummary();
    offersCurrentPage = 1;
    applyOfferFilters();
  } catch (error) {
    console.error("Error loading offers for admin:", error);
    list.innerHTML = renderErrorState("تعذّر تحميل العروض", "جرّب تحديث الصفحة.");
  }
}

function updateOfferSummary(filteredCount) {
  const total = adminOffersCache.length;
  const active = adminOffersCache.filter(function (item) { return item.data.active !== false; }).length;
  const hidden = total - active;
  const values = {
    offersTotalCount: total,
    offersActiveCount: active,
    offersHiddenCount: hidden,
    offersFilteredCount: typeof filteredCount === "number" ? filteredCount : total
  };
  Object.keys(values).forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(values[id]);
  });
}

function applyOfferFilters(resetPage) {
  const q = String(document.getElementById("offerSearchInput")?.value || "").trim().toLowerCase();
  const storeId = document.getElementById("offerStoreFilter")?.value || "";
  const status = document.getElementById("offerStatusFilter")?.value || "";
  const sort = document.getElementById("offerSortFilter")?.value || "order";
  if (resetPage !== false) offersCurrentPage = 1;

  adminOffersFiltered = adminOffersCache.filter(function (item) {
    const data = item.data || {};
    const active = data.active !== false;
    if (storeId && item.storeId !== storeId) return false;
    if (status === "active" && !active) return false;
    if (status === "hidden" && active) return false;
    if (q) {
      const haystack = [offerTitle(data, item.id), data.description, data.price, item.storeName, item.storeId, item.id].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  adminOffersFiltered.sort(function (a, b) {
    if (sort === "newest") {
      const at = a.data.createdAt && a.data.createdAt.toMillis ? a.data.createdAt.toMillis() : 0;
      const bt = b.data.createdAt && b.data.createdAt.toMillis ? b.data.createdAt.toMillis() : 0;
      return bt - at;
    }
    if (sort === "title") return offerTitle(a.data, a.id).localeCompare(offerTitle(b.data, b.id), "ar");
    if (sort === "store") return String(a.storeName || a.storeId).localeCompare(String(b.storeName || b.storeId), "ar");
    const ao = Number(a.data.order || 999999);
    const bo = Number(b.data.order || 999999);
    return ao - bo;
  });

  updateOfferSummary(adminOffersFiltered.length);
  renderOffersForAdmin(adminOffersFiltered);
}

function renderOffersForAdmin(offers) {
  const list = document.getElementById("offersAdminList");
  if (!list) return;
  if (!offers.length) {
    list.innerHTML = renderEmptyState("🏷️", "لا توجد عروض مطابقة", "غيّر البحث أو الفلاتر، أو أضف عرضًا جديدًا.");
    renderOffersPagination(0);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(offers.length / offersPageSize));
  offersCurrentPage = Math.min(Math.max(1, offersCurrentPage), totalPages);
  const start = (offersCurrentPage - 1) * offersPageSize;
  const pageItems = offers.slice(start, start + offersPageSize);

  list.innerHTML = pageItems.map(function (item) {
    const data = item.data || {};
    const title = offerTitle(data, item.id);
    const active = data.active !== false;
    const image = String(data.image || data.imageUrl || (Array.isArray(data.images) ? data.images[0] : "") || "").trim();
    const path = escapeAttr(item.path);
    return `
      <div class="admin-offer-item ${active ? "" : "inactive"}">
        <div class="admin-offer-thumb">${image ? `<img src="${escapeHtml(image)}" alt="">` : `<span>🔥</span>`}</div>
        <div class="admin-offer-info">
          <h4>${escapeHtml(title)}</h4>
          <p>المتجر: ${escapeHtml(item.storeName || item.storeId || "بدون متجر")}</p>
          <p>السعر: ${escapeHtml(offerPrice(data))} · الترتيب: ${escapeHtml(String(data.order || 1))}</p>
          <p>المرجع: ${escapeHtml(data.originalSectionTitle || item.sectionName || "بدون قسم")}${data.originalGroupTitle || item.groupName ? " / " + escapeHtml(data.originalGroupTitle || item.groupName) : ""}</p>
          <small>${escapeHtml(item.path)}</small>
        </div>
        <div class="admin-offer-actions offer-actions-4">
          <span class="status-pill ${active ? "active" : "off"}">${active ? "مفعل" : "مخفي"}</span>
          <button type="button" class="soft-btn mini-btn" onclick="editOfferFromAdmin('${path}')">تعديل</button>
          <button type="button" class="soft-btn mini-btn" onclick="toggleOfferActive('${path}', ${active ? "false" : "true"})">${active ? "إخفاء" : "تفعيل"}</button>
          <button type="button" class="danger-btn mini-btn" onclick="deleteOfferFromAdmin('${path}')">حذف</button>
        </div>
      </div>`;
  }).join("");
  renderOffersPagination(offers.length);
}

function renderOffersPagination(totalItems) {
  const box = document.getElementById("offersPagination");
  if (!box) return;
  const pages = Math.ceil(totalItems / offersPageSize);
  if (pages <= 1) { box.innerHTML = ""; return; }
  box.innerHTML = `
    <button type="button" class="soft-btn" ${offersCurrentPage <= 1 ? "disabled" : ""} onclick="changeOffersPage(-1)">السابق</button>
    <span>صفحة ${offersCurrentPage} من ${pages}</span>
    <button type="button" class="soft-btn" ${offersCurrentPage >= pages ? "disabled" : ""} onclick="changeOffersPage(1)">التالي</button>`;
}

function changeOffersPage(delta) {
  const pages = Math.max(1, Math.ceil(adminOffersFiltered.length / offersPageSize));
  offersCurrentPage = Math.min(pages, Math.max(1, offersCurrentPage + delta));
  renderOffersForAdmin(adminOffersFiltered);
  document.getElementById("offersAdminList")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function editOfferFromAdmin(path) {
  if (!path) return;
  let item = adminOffersCache.find(function (x) { return x.path === path; });
  try {
    if (!item) {
      const doc = await db.doc(path).get();
      if (!doc.exists) throw new Error("العرض غير موجود");
      const data = doc.data() || {};
      item = { id: doc.id, path, storeId: data.storeId || data.mainCategory || "", storeName: data.storeName || "", data };
    }
    const data = item.data || {};
    currentEditingOfferPath = path;
    currentEditingOfferImageUrl = String(data.image || data.imageUrl || (Array.isArray(data.images) ? data.images[0] : "") || "").trim();
    setOfferMode("add");

    const storeSelect = document.getElementById("offerStoreId");
    if (storeSelect) {
      // إذا المتجر موقوف وغير موجود بالقائمة، نضيفه مؤقتًا للتعديل.
      if (item.storeId && !Array.from(storeSelect.options).some(function (o) { return o.value === item.storeId; })) {
        const option = document.createElement("option"); option.value = item.storeId; option.textContent = item.storeName || item.storeId; storeSelect.appendChild(option);
      }
      storeSelect.value = item.storeId || data.storeId || data.mainCategory || "";
    }
    updateOfferStoreDefaultsUI();
    await loadOfferSectionsForSelectedStore();
    const originalSection = String(data.originalSectionId || "");
    const sectionSelect = document.getElementById("offerSectionId");
    if (sectionSelect && originalSection) sectionSelect.value = originalSection;
    await loadOfferGroupsForSelectedSection();
    const groupSelect = document.getElementById("offerGroupId");
    if (groupSelect && data.originalGroupId) groupSelect.value = String(data.originalGroupId);

    document.getElementById("offerTitle").value = data.title || data.name || "";
    document.getElementById("offerTitleEn").value = data.titleEn || "";
    document.getElementById("offerDescription").value = data.description || "";
    document.getElementById("offerDescriptionEn").value = data.descriptionEn || "";
    document.getElementById("offerPrice").value = data.price || "";
    document.getElementById("offerCurrency").value = ["LBP","USD","TEXT"].includes(String(data.currency || "").toUpperCase()) ? String(data.currency).toUpperCase() : "LBP";
    document.getElementById("offerButtonText").value = data.buttonText || "طلب العرض";
    document.getElementById("offerArea").value = data.area || "";
    document.getElementById("offerOrder").value = typeof data.order === "number" ? data.order : 1;
    document.getElementById("offerActive").checked = data.active !== false;
    setOfferOrderStatus("أنت تعدّل عرضًا موجودًا — سيتم الحفاظ على ترتيبه الحالي.", "#555");

    const heading = document.getElementById("offerFormHeading");
    const hint = document.getElementById("offerFormHint");
    const submit = document.getElementById("offerSubmitBtn");
    const cancel = document.getElementById("offerCancelEditBtn");
    if (heading) heading.textContent = "تعديل العرض";
    if (hint) hint.textContent = "سيتم تعديل نفس مستند العرض بدون تغيير مساره داخل Firebase.";
    if (submit) submit.textContent = "حفظ التعديلات";
    if (cancel) cancel.classList.remove("hidden");
    if (storeSelect) storeSelect.disabled = true;
    if (sectionSelect) sectionSelect.disabled = true;
    if (groupSelect) groupSelect.disabled = true;

    resetOfferImageState(true, !!currentEditingOfferImageUrl);
    if (currentEditingOfferImageUrl) {
      const box = document.getElementById("offerImagePreviewBox");
      const preview = document.getElementById("offerImagePreview");
      if (box) box.classList.remove("hidden");
      if (preview) preview.src = currentEditingOfferImageUrl;
      setOfferImageStatus("الصورة الحالية — اختر صورة جديدة فقط إذا بدك تستبدلها.", "#555");
    }
    showMessage("offerMessage", "تم تحميل العرض للتعديل ✅", "green");
    document.getElementById("offersTab")?.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    console.error("Error loading offer for edit:", error);
    showMessage("offerManagerMessage", "تعذر تحميل العرض للتعديل", "red");
  }
}

async function toggleOfferActive(path, active) {
  if (!path) return;
  try {
    await db.doc(path).set({ active: active, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    const item = adminOffersCache.find(function (x) { return x.path === path; });
    if (item) item.data.active = active;
    applyOfferFilters(false);
    showMessage("offerManagerMessage", active ? "تم تفعيل العرض ✅" : "تم إخفاء العرض ✅", "green");
  } catch (error) {
    console.error("Error toggling offer:", error);
    showMessage("offerManagerMessage", "صار خطأ أثناء تعديل حالة العرض", "red");
  }
}

async function deleteOfferFromAdmin(path) {
  if (!path) return;
  if (!confirm("أكيد بدك تحذف هذا العرض نهائيًا؟")) return;
  try {
    await db.doc(path).delete();
    adminOffersCache = adminOffersCache.filter(function (x) { return x.path !== path; });
    applyOfferFilters(false);
    showMessage("offerManagerMessage", "تم حذف العرض نهائيًا ✅", "green");
  } catch (error) {
    console.error("Error deleting offer:", error);
    showMessage("offerManagerMessage", "صار خطأ أثناء حذف العرض", "red");
  }
}


/* =========================
   PRODUCT IMAGE UPLOAD
========================= */

function setupProductImageUpload() {
  const input = document.getElementById("productImageFile");
  if (!input) return;

  input.addEventListener("change", async function () {
    const file = input.files && input.files[0] ? input.files[0] : null;
    resetProductImageState(false);

    if (!file) return;

    if (!String(file.type || "").startsWith("image/")) {
      showMessage("productMessage", "الملف المختار ليس صورة", "red");
      input.value = "";
      return;
    }

    selectedProductImageFile = file;

    const preview = document.getElementById("productImagePreview");
    const box = document.getElementById("productImagePreviewBox");
    const originalSize = document.getElementById("productImageOriginalSize");
    const compressedSize = document.getElementById("productImageCompressedSize");

    // نظهر الصندوق فورًا (قبل ما يخلص الضغط)، عشان رسالة الحالة تبقى ظاهرة
    // بكل الحالات — جاري الضغط، نجاح، أو فشل — مش بس بعد نجاح الضغط.
    if (box) box.classList.remove("hidden");
    if (originalSize) originalSize.textContent = formatFileSize(file.size);
    setProductImageUploadStatus("جاري ضغط الصورة...", "#555");

    try {
      const result = await compressImageToTarget(file, 80 * 1024);
      compressedProductImageBlob = result.blob;
      compressedProductImageExtension = result.extension;

      const previewUrl = URL.createObjectURL(result.blob);
      if (preview) preview.src = previewUrl;
      if (compressedSize) compressedSize.textContent = formatFileSize(result.blob.size);

      setProductImageUploadStatus(
        result.blob.size <= 80 * 1024
          ? "الصورة جاهزة للرفع ✅"
          : "تم الوصول لأصغر حجم مناسب ممكن، والصورة جاهزة للرفع ✅",
        "green"
      );
    } catch (error) {
      console.error("Error compressing product image:", error);
      compressedProductImageBlob = file;
      compressedProductImageExtension = getImageExtension(file.type);

      if (preview) preview.src = URL.createObjectURL(file);
      if (compressedSize) compressedSize.textContent = "—";

      setProductImageUploadStatus("تعذر الضغط، سيتم رفع الصورة الأصلية", "orange");
    }
  });
}

async function compressImageToTarget(file, targetBytes) {
  const image = await loadImageFromFile(file);
  const maxDimension = 1400;
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const preferredType = canvasSupportsWebP() ? "image/webp" : "image/jpeg";
  const extension = preferredType === "image/webp" ? "webp" : "jpg";
  let bestBlob = null;

  for (let quality = 0.92; quality >= 0.34; quality -= 0.07) {
    const blob = await canvasToBlob(canvas, preferredType, quality);
    if (!bestBlob || blob.size < bestBlob.size) bestBlob = blob;
    if (blob.size <= targetBytes) {
      return { blob: blob, extension: extension };
    }
  }

  // إذا بقيت أكبر من الهدف، نقلل الأبعاد تدريجيًا مع الحفاظ على الجودة المقبولة.
  let currentCanvas = canvas;
  for (let step = 0; step < 4; step++) {
    const nextCanvas = document.createElement("canvas");
    nextCanvas.width = Math.max(420, Math.round(currentCanvas.width * 0.82));
    nextCanvas.height = Math.max(420, Math.round(currentCanvas.height * 0.82));

    const nextCtx = nextCanvas.getContext("2d", { alpha: false });
    nextCtx.fillStyle = "#ffffff";
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    nextCtx.drawImage(currentCanvas, 0, 0, nextCanvas.width, nextCanvas.height);

    const blob = await canvasToBlob(nextCanvas, preferredType, 0.58);
    if (!bestBlob || blob.size < bestBlob.size) bestBlob = blob;
    if (blob.size <= targetBytes) {
      return { blob: blob, extension: extension };
    }

    currentCanvas = nextCanvas;
  }

  return { blob: bestBlob, extension: extension };
}

function loadImageFromFile(file) {
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = function () {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error("تعذر قراءة الصورة"));
    };

    image.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      if (blob) resolve(blob);
      else reject(new Error("تعذر ضغط الصورة"));
    }, type, quality);
  });
}

function canvasSupportsWebP() {
  try {
    const canvas = document.createElement("canvas");
    return canvas.toDataURL("image/webp").startsWith("data:image/webp");
  } catch (error) {
    return false;
  }
}

function getImageExtension(mimeType) {
  const type = String(mimeType || "").toLowerCase();
  if (type.includes("png")) return "png";
  if (type.includes("webp")) return "webp";
  return "jpg";
}

function formatFileSize(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}

function setProductImageUploadStatus(text, color) {
  const el = document.getElementById("productImageUploadStatus");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#333";
}

function resetProductImageState(clearInput) {
  selectedProductImageFile = null;
  compressedProductImageBlob = null;
  compressedProductImageExtension = "webp";

  const input = document.getElementById("productImageFile");
  const preview = document.getElementById("productImagePreview");
  const box = document.getElementById("productImagePreviewBox");
  const originalSize = document.getElementById("productImageOriginalSize");
  const compressedSize = document.getElementById("productImageCompressedSize");
  const status = document.getElementById("productImageUploadStatus");

  if (clearInput && input) input.value = "";
  if (preview) preview.removeAttribute("src");
  if (box) box.classList.add("hidden");
  if (originalSize) originalSize.textContent = "—";
  if (compressedSize) compressedSize.textContent = "—";
  if (status) status.textContent = "";
}

async function uploadProductImageToFirebase(storeId, sectionId, groupId, productDocId) {
  if (!compressedProductImageBlob) {
    throw new Error("اختر صورة المنتج أولاً");
  }

  if (!firebase.storage) {
    throw new Error("Firebase Storage SDK غير محمّل");
  }

  const parts = ["stores", cleanId(storeId)];
  if (sectionId) parts.push("sections", cleanId(sectionId));
  if (groupId) parts.push("groups", cleanId(groupId));
  parts.push("products", cleanId(productDocId), `main.${compressedProductImageExtension}`);

  const storagePath = parts.join("/");
  const metadata = {
    contentType: compressedProductImageBlob.type || "image/webp",
    customMetadata: {
      storeId: storeId || "",
      sectionId: sectionId || "",
      groupId: groupId || "",
      productId: productDocId || ""
    }
  };

  const ref = firebase.storage().ref().child(storagePath);
  await ref.put(compressedProductImageBlob, metadata);
  return await ref.getDownloadURL();
}

function setupProductDetailImagesUpload() {
  const input = document.getElementById("productDetailImagesFile");
  if (!input) return;

  input.addEventListener("change", async function () {
    const files = input.files ? Array.from(input.files) : [];

    // نفرّغ الحقل فورًا حتى يقدر المستخدم يفتح نافذة الاختيار من جديد
    // ويضيف صور فوق يلي مختارها قبل، بدل ما تنستبدل.
    input.value = "";

    for (const file of files) {
      if (!String(file.type || "").startsWith("image/")) continue;

      const id = "detail_" + (++productDetailImageIdCounter);
      let blob = file;
      let extension = getImageExtension(file.type);

      try {
        const result = await compressImageToTarget(file, 80 * 1024);
        blob = result.blob;
        extension = result.extension;
      } catch (error) {
        console.error("Error compressing detail image:", error);
      }

      productDetailImages.push({
        id: id,
        blob: blob,
        extension: extension,
        previewUrl: URL.createObjectURL(blob)
      });
    }

    renderProductDetailImagesPreview();
  });
}

function renderProductDetailImagesPreview() {
  const row = document.getElementById("productDetailImagesRow");
  if (!row) return;

  row.innerHTML = productDetailImages.map(function (item) {
    return `
      <div class="product-detail-image-item">
        <img src="${item.previewUrl}" alt="" />
        <button type="button" class="product-detail-image-remove" onclick="removeProductDetailImage('${item.id}')">×</button>
      </div>
    `;
  }).join("");
}

function removeProductDetailImage(id) {
  const index = productDetailImages.findIndex(function (item) { return item.id === id; });
  if (index === -1) return;

  URL.revokeObjectURL(productDetailImages[index].previewUrl);
  productDetailImages.splice(index, 1);

  renderProductDetailImagesPreview();
}

function resetProductDetailImagesState() {
  productDetailImages.forEach(function (item) {
    URL.revokeObjectURL(item.previewUrl);
  });
  productDetailImages = [];

  const input = document.getElementById("productDetailImagesFile");
  if (input) input.value = "";

  renderProductDetailImagesPreview();
}

async function uploadProductDetailImagesToFirebase(storeId, sectionId, groupId, productDocId) {
  if (!productDetailImages.length) return [];

  if (!firebase.storage) {
    throw new Error("Firebase Storage SDK غير محمّل");
  }

  const urls = [];

  for (let i = 0; i < productDetailImages.length; i++) {
    const item = productDetailImages[i];

    const parts = ["stores", cleanId(storeId)];
    if (sectionId) parts.push("sections", cleanId(sectionId));
    if (groupId) parts.push("groups", cleanId(groupId));
    parts.push("products", cleanId(productDocId), `detail_${i + 1}.${item.extension}`);

    const storagePath = parts.join("/");
    const metadata = {
      contentType: item.blob.type || "image/webp",
      customMetadata: {
        storeId: storeId || "",
        sectionId: sectionId || "",
        groupId: groupId || "",
        productId: productDocId || ""
      }
    };

    const ref = firebase.storage().ref().child(storagePath);
    await ref.put(item.blob, metadata);
    urls.push(await ref.getDownloadURL());
  }

  return urls;
}


/* =========================
   AUTO PRODUCT ORDER
========================= */

function getSelectedProductCollectionRef() {
  const storeSelect = document.getElementById("productStoreId");
  const sectionSelect = document.getElementById("productSectionId");
  const groupSelect = document.getElementById("productGroupId");

  const storeId = storeSelect ? storeSelect.value.trim() : "";
  const sectionId = sectionSelect ? sectionSelect.value.trim() : "";
  const groupId = groupSelect ? groupSelect.value.trim() : "";

  if (!storeId) return null;

  let ref = db.collection("stores").doc(storeId);

  if (sectionId && groupId) {
    return ref
      .collection("sections")
      .doc(sectionId)
      .collection("groups")
      .doc(groupId)
      .collection("products");
  }

  if (sectionId) {
    return ref
      .collection("sections")
      .doc(sectionId)
      .collection("products");
  }

  return ref.collection("products");
}

function setProductOrderStatus(text, color) {
  const status = document.getElementById("productOrderStatus");
  if (!status) return;
  status.textContent = text || "";
  status.style.color = color || "#666";
}

async function getNextProductOrder() {
  const collectionRef = getSelectedProductCollectionRef();
  const orderInput = document.getElementById("productOrder");

  if (!orderInput) return 1;

  if (!collectionRef) {
    orderInput.value = "1";
    setProductOrderStatus(
      "اختر المتجر والقسم والمجموعة، وسيحسب النظام الرقم التالي تلقائيًا.",
      "#666"
    );
    return 1;
  }

  setProductOrderStatus("جاري حساب ترتيب المنتج التالي...", "#555");

  try {
    const snapshot = await collectionRef.get();

    let maxOrder = 0;
    let productsCount = 0;

    snapshot.forEach(function (doc) {
      productsCount += 1;

      const data = doc.data() || {};
      const rawOrder = Number(data.order);

      if (Number.isFinite(rawOrder) && rawOrder > maxOrder) {
        maxOrder = rawOrder;
      }
    });

    const nextOrder = Math.max(1, maxOrder + 1);
    orderInput.value = String(nextOrder);

    setProductOrderStatus(
      `يوجد ${productsCount} منتج هنا — الترتيب التالي تلقائيًا: ${nextOrder}`,
      "green"
    );

    return nextOrder;
  } catch (error) {
    console.error("Error calculating next product order:", error);

    orderInput.value = "1";
    setProductOrderStatus(
      "تعذر حساب الترتيب تلقائيًا. جرّب تغيير القسم أو تحديث الصفحة.",
      "red"
    );

    throw error;
  }
}

async function refreshProductOrderAfterSelection() {
  try {
    await getNextProductOrder();
  } catch (error) {
    // الرسالة تظهر داخل productOrderStatus
  }
}

/* =========================
   ADD PRODUCT
========================= */

function setupProductForm() {
  const form = document.getElementById("productForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const storeId = document.getElementById("productStoreId").value.trim();
    const store = getStoreById(storeId);

    const sectionIdElement = document.getElementById("productSectionId");
    const sectionId = sectionIdElement ? sectionIdElement.value.trim() : "";
    const selectedSection = sectionId ? getSectionById(sectionId) : null;

    const groupIdElement = document.getElementById("productGroupId");
    const groupId = groupIdElement ? groupIdElement.value.trim() : "";
    const selectedGroup = groupId ? getGroupById(groupId) : null;

    const title = document.getElementById("productTitle").value.trim();
    const titleEn = document.getElementById("productTitleEn").value.trim();
    const description = document.getElementById("productDescription").value.trim();
    const descriptionEn = document.getElementById("productDescriptionEn").value.trim();
    const price = document.getElementById("productPrice").value.trim();

    const currencyElement = document.getElementById("productCurrency");
    const currency = currencyElement ? currencyElement.value.trim() : "LBP";

    const buttonTypeElement = document.getElementById("productButtonType");
    const selectedButtonType = buttonTypeElement ? buttonTypeElement.value.trim() : "store_default";
    const buttonType = selectedButtonType === "store_default"
      ? ((store && store.defaultButtonType) || "cart")
      : selectedButtonType;

    let buttonText = "إضافة";
    if (buttonType === "buy") {
      buttonText = "شراء الآن";
    } else if (buttonType === "order") {
      buttonText = "اطلب الآن";
    } else {
      buttonText = "إضافة";
    }

    // النوع والقسم يتحددان تلقائيًا من اختيار القسم والمجموعة
    const type = sectionId || "product";
    const category = selectedSection ? selectedSection.title : (sectionId || "product");
    const section = selectedSection ? selectedSection.title : (sectionId || "");

    const productAreaElement = document.getElementById("productArea");
    const customArea = productAreaElement && !productAreaElement.disabled
      ? productAreaElement.value.trim()
      : "";
    const area = store && store.useProductArea === false
      ? ""
      : (customArea || (store ? store.area : "") || "");
    const active = document.getElementById("productActive").checked;

    if (!storeId || !store || !title || !description || !price || !compressedProductImageBlob) {
      showMessage("productMessage", "عبّي الحقول المطلوبة واختر صورة المنتج", "red");
      return;
    }

    let order = 1;

    try {
      // مهم: نعيد الفحص قبل الحفظ مباشرة حتى لا نستخدم رقم قديم.
      order = await getNextProductOrder();
    } catch (error) {
      showMessage(
        "productMessage",
        "تعذر حساب ترتيب المنتج تلقائيًا، لم يتم الحفظ",
        "red"
      );
      return;
    }

    const productData = {
      active: active,

      title: title,
      titleEn: titleEn,
      name: title,

      description: description,
      descriptionEn: descriptionEn,

      price: price,
      currency: currency,

      buttonText: buttonText,
      buttonType: buttonType,

      type: type,
      category: category,
      section: section,
      area: area,

      images: [],
      image: "",
      imageUrl: "",

      order: order,

      mainCategory: storeId,
      storeId: storeId,
      store: store.title,
      storeName: store.title,

      whatsapp: store.whatsapp || "",
      whatsappNumber: store.whatsapp || "",
      phone: store.whatsapp || "",
      whatsappMessage: store.customOrderMessage || "",
      customOrderMessage: store.customOrderMessage || "",

      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      const productDocId = createProductDocId(storeId, title, order);

      setProductImageUploadStatus("جاري رفع الصورة الرئيسية إلى Firebase...", "#555");
      const uploadedImageUrl = await uploadProductImageToFirebase(storeId, sectionId, groupId, productDocId);
      productData.image = uploadedImageUrl;
      productData.imageUrl = uploadedImageUrl;

      if (productDetailImages.length) {
        setProductImageUploadStatus("جاري رفع الصور الإضافية إلى Firebase...", "#555");
      }
      productData.images = await uploadProductDetailImagesToFirebase(storeId, sectionId, groupId, productDocId);
      productData.storageImagePath = [
        "stores",
        cleanId(storeId),
        sectionId ? "sections/" + cleanId(sectionId) : "",
        groupId ? "groups/" + cleanId(groupId) : "",
        "products/" + cleanId(productDocId),
        "main." + compressedProductImageExtension
      ].filter(Boolean).join("/");
      setProductImageUploadStatus("تم رفع الصورة ✅ جاري حفظ المنتج...", "green");

      // حفظ المنتجات العادية حسب المكان الذي اختاره المستخدم
      // إذا اختار مجموعة: stores/storeId/sections/sectionId/groups/groupId/products
      // إذا اختار قسم فقط: stores/storeId/sections/sectionId/products
      // إذا لم يختر قسم: stores/storeId/products
      if (sectionId) {
        productData.sectionId = sectionId;
        productData.sectionTitle = selectedSection ? selectedSection.title : section;
        productData.section = productData.section || sectionId;
      }

      if (groupId) {
        productData.groupId = groupId;
        productData.groupTitle = selectedGroup ? selectedGroup.title : groupId;
        productData.modelId = groupId;
        productData.modelLabel = selectedGroup ? selectedGroup.title : groupId;
      }

      if (sectionId && groupId) {
        await db
          .collection("stores")
          .doc(storeId)
          .collection("sections")
          .doc(sectionId)
          .collection("groups")
          .doc(groupId)
          .collection("products")
          .doc(productDocId)
          .set(productData, { merge: true });
      } else if (sectionId) {
        await db
          .collection("stores")
          .doc(storeId)
          .collection("sections")
          .doc(sectionId)
          .collection("products")
          .doc(productDocId)
          .set(productData, { merge: true });
      } else {
        await db
          .collection("stores")
          .doc(storeId)
          .collection("products")
          .doc(productDocId)
          .set(productData, { merge: true });
      }

      showMessage("productMessage", "تم حفظ المنتج بنجاح ✅", "green");

      form.reset();
      resetProductImageState(true);
      resetProductDetailImagesState();

      document.getElementById("productActive").checked = true;

      if (document.getElementById("productCurrency")) {
        document.getElementById("productCurrency").value = "LBP";
      }

      if (document.getElementById("productButtonType")) {
        document.getElementById("productButtonType").value = "store_default";
      }
      updateProductStoreDefaultsUI();

      await loadSectionsForSelectedStore();
      await loadGroupsForSelectedSection();
      await refreshProductOrderAfterSelection();

    } catch (error) {
      console.error("Error adding product:", error);
      showMessage("productMessage", "صار خطأ أثناء حفظ المنتج", "red");
    }
  });
}

/* =========================
   ALL PRODUCTS MANAGER
========================= */

let allProductsList = [];
let allProductsFilteredList = [];
let allProductsCurrentPage = 1;
const allProductsPageSize = 30;
let editingAllProductPath = "";
let allProductEditImageBlob = null;
let allProductEditImageExtension = "webp";

function getProductGroupIdFromPath(path) {
  const parts = String(path || "").split("/");
  const index = parts.indexOf("groups");
  if (index >= 0 && parts[index + 1]) return parts[index + 1];
  return "";
}

function getAnyAdminStoreById(storeId) {
  return adminAllStores.find(function (store) {
    return store.id === storeId;
  }) || adminStores.find(function (store) {
    return store.id === storeId;
  }) || null;
}

function productCreatedMillis(data) {
  const createdAt = data && data.createdAt;
  if (createdAt && typeof createdAt.toMillis === "function") return createdAt.toMillis();
  if (createdAt && typeof createdAt.seconds === "number") return createdAt.seconds * 1000;
  return 0;
}

function setAllProductsManagerMessage(text, type) {
  const box = document.getElementById("allProductsManagerMessage");
  if (!box) return;
  box.textContent = text || "";
  box.className = "all-products-manager-message" + (type ? " " + type : "");
}

async function loadAllProductsForAdmin() {
  const countBox = document.getElementById("allProductsCount");
  const list = document.getElementById("allProductsList");

  if (!countBox || !list) return;

  list.innerHTML = `<div class="loading-line">جاري تحميل كل المنتجات...</div>`;
  closeAllProductEditor();

  try {
    const [productsSnap, sectionsSnap, groupsSnap] = await Promise.all([
      db.collectionGroup("products").get(),
      db.collectionGroup("sections").get().catch(function () { return { forEach: function () {} }; }),
      db.collectionGroup("groups").get().catch(function () { return { forEach: function () {} }; })
    ]);

    const sectionTitleMap = {};
    sectionsSnap.forEach(function (doc) {
      const storeId = getProductStoreIdFromPath(doc.ref.path);
      if (!storeId) return;
      const data = doc.data() || {};
      sectionTitleMap[storeId + "::" + doc.id] = data.title || data.name || doc.id;
    });

    const groupTitleMap = {};
    groupsSnap.forEach(function (doc) {
      const storeId = getProductStoreIdFromPath(doc.ref.path);
      const sectionId = getProductSectionIdFromPath(doc.ref.path);
      if (!storeId || !sectionId) return;
      const data = doc.data() || {};
      groupTitleMap[storeId + "::" + sectionId + "::" + doc.id] = data.title || data.name || doc.id;
    });

    allProductsList = [];

    productsSnap.forEach(function (doc) {
      const data = doc.data() || {};
      const path = doc.ref.path;

      const storeId = getProductStoreIdFromPath(path) || String(data.storeId || data.mainCategory || "").trim();
      const store = storeId ? getAnyAdminStoreById(storeId) : null;
      const storeName = store ? store.title : String(data.storeName || data.store || storeId || "بدون متجر");

      const sectionId = getProductSectionIdFromPath(path) || String(data.sectionId || "").trim();
      const sectionTitle = sectionId
        ? (sectionTitleMap[storeId + "::" + sectionId] || data.sectionTitle || data.section || sectionId)
        : "";

      const groupId = getProductGroupIdFromPath(path) || String(data.groupId || data.modelId || "").trim();
      const groupTitle = groupId
        ? (groupTitleMap[storeId + "::" + sectionId + "::" + groupId] || data.groupTitle || data.modelLabel || groupId)
        : "";

      allProductsList.push({
        id: doc.id,
        path: path,
        storeId: storeId,
        storeName: storeName,
        sectionId: sectionId,
        sectionTitle: sectionTitle,
        groupId: groupId,
        groupTitle: groupTitle,
        createdMillis: productCreatedMillis(data),
        data: data
      });
    });

    populateAllProductsStoreFilter();
    updateAllProductsDependentFilters(true);
    updateAllProductsSummary();
    applyAllProductsFilters(true);
  } catch (error) {
    console.error("Error loading all products:", error);
    list.innerHTML = renderErrorState("تعذّر تحميل المنتجات", "جرّب تحديث الصفحة.");
  }
}

function updateAllProductsSummary() {
  const total = allProductsList.length;
  const active = allProductsList.filter(function (item) { return item.data.active !== false; }).length;
  const hidden = total - active;

  const totalBox = document.getElementById("allProductsCount");
  const activeBox = document.getElementById("allProductsActiveCount");
  const hiddenBox = document.getElementById("allProductsHiddenCount");

  if (totalBox) totalBox.textContent = total;
  if (activeBox) activeBox.textContent = active;
  if (hiddenBox) hiddenBox.textContent = hidden;
}

function populateAllProductsStoreFilter() {
  const select = document.getElementById("allProductsStoreFilter");
  if (!select) return;

  const current = select.value;
  const map = new Map();
  allProductsList.forEach(function (item) {
    if (!item.storeId) return;
    if (!map.has(item.storeId)) map.set(item.storeId, item.storeName || item.storeId);
  });

  const stores = Array.from(map.entries()).sort(function (a, b) {
    return String(a[1]).localeCompare(String(b[1]), "ar");
  });

  select.innerHTML = `<option value="">كل المتاجر</option>` + stores.map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");

  if (stores.some(function (entry) { return entry[0] === current; })) select.value = current;
}

function updateAllProductsDependentFilters(resetSection) {
  const storeSelect = document.getElementById("allProductsStoreFilter");
  const sectionSelect = document.getElementById("allProductsSectionFilter");
  const groupSelect = document.getElementById("allProductsGroupFilter");
  if (!storeSelect || !sectionSelect || !groupSelect) return;

  const storeId = storeSelect.value;
  const previousSection = resetSection ? "" : sectionSelect.value;
  const previousGroup = resetSection ? "" : groupSelect.value;

  if (!storeId) {
    sectionSelect.disabled = true;
    sectionSelect.innerHTML = `<option value="">اختر متجر أولاً</option>`;
    groupSelect.disabled = true;
    groupSelect.innerHTML = `<option value="">اختر قسم أولاً</option>`;
    return;
  }

  const sectionMap = new Map();
  allProductsList.forEach(function (item) {
    if (item.storeId !== storeId || !item.sectionId) return;
    if (!sectionMap.has(item.sectionId)) sectionMap.set(item.sectionId, item.sectionTitle || item.sectionId);
  });

  const sections = Array.from(sectionMap.entries()).sort(function (a, b) {
    return String(a[1]).localeCompare(String(b[1]), "ar");
  });

  sectionSelect.disabled = false;
  sectionSelect.innerHTML = `<option value="">كل الأقسام</option>` + sections.map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");

  if (sections.some(function (entry) { return entry[0] === previousSection; })) {
    sectionSelect.value = previousSection;
  }

  const sectionId = sectionSelect.value;
  if (!sectionId) {
    groupSelect.disabled = true;
    groupSelect.innerHTML = `<option value="">اختر قسم أولاً</option>`;
    return;
  }

  const groupMap = new Map();
  allProductsList.forEach(function (item) {
    if (item.storeId !== storeId || item.sectionId !== sectionId || !item.groupId) return;
    if (!groupMap.has(item.groupId)) groupMap.set(item.groupId, item.groupTitle || item.groupId);
  });

  const groups = Array.from(groupMap.entries()).sort(function (a, b) {
    return String(a[1]).localeCompare(String(b[1]), "ar");
  });

  groupSelect.disabled = false;
  groupSelect.innerHTML = `<option value="">كل المجموعات</option>` + groups.map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");

  if (groups.some(function (entry) { return entry[0] === previousGroup; })) {
    groupSelect.value = previousGroup;
  }
}

function clearAllProductsFilters() {
  const ids = [
    "allProductsSearch",
    "allProductsStoreFilter",
    "allProductsSectionFilter",
    "allProductsGroupFilter",
    "allProductsStatusFilter",
    "allProductsTypeFilter"
  ];

  ids.forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const sort = document.getElementById("allProductsSort");
  if (sort) sort.value = "store_name";

  updateAllProductsDependentFilters(true);
  applyAllProductsFilters(true);
}

function applyAllProductsFilters(resetPage) {
  if (resetPage) allProductsCurrentPage = 1;

  const search = String(document.getElementById("allProductsSearch")?.value || "").trim().toLowerCase();
  const storeId = String(document.getElementById("allProductsStoreFilter")?.value || "").trim();
  const sectionId = String(document.getElementById("allProductsSectionFilter")?.value || "").trim();
  const groupId = String(document.getElementById("allProductsGroupFilter")?.value || "").trim();
  const status = String(document.getElementById("allProductsStatusFilter")?.value || "").trim();
  const type = String(document.getElementById("allProductsTypeFilter")?.value || "").trim();
  const sort = String(document.getElementById("allProductsSort")?.value || "store_name").trim();

  let filtered = allProductsList.filter(function (item) {
    const data = item.data || {};
    const active = data.active !== false;

    if (storeId && item.storeId !== storeId) return false;
    if (sectionId && item.sectionId !== sectionId) return false;
    if (groupId && item.groupId !== groupId) return false;
    if (status === "active" && !active) return false;
    if (status === "inactive" && active) return false;
    if (type === "offer" && !isOfferData(data)) return false;
    if (type === "product" && isOfferData(data)) return false;

    if (search) {
      const haystack = [
        item.id,
        item.storeName,
        item.sectionTitle,
        item.groupTitle,
        data.title,
        data.name,
        data.titleEn,
        data.description,
        data.descriptionEn,
        data.price
      ].join(" ").toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  filtered.sort(function (a, b) {
    if (sort === "newest") return b.createdMillis - a.createdMillis;
    if (sort === "order") {
      const ao = Number.isFinite(Number(a.data.order)) ? Number(a.data.order) : 999999;
      const bo = Number.isFinite(Number(b.data.order)) ? Number(b.data.order) : 999999;
      return ao - bo || a.storeName.localeCompare(b.storeName, "ar");
    }
    if (sort === "name") {
      return offerTitle(a.data, a.id).localeCompare(offerTitle(b.data, b.id), "ar");
    }
    return a.storeName.localeCompare(b.storeName, "ar") ||
      offerTitle(a.data, a.id).localeCompare(offerTitle(b.data, b.id), "ar");
  });

  allProductsFilteredList = filtered;

  const filteredCount = document.getElementById("allProductsFilteredCount");
  if (filteredCount) filteredCount.textContent = filtered.length;

  renderAllProductsForAdmin(filtered);
}

function renderAllProductsForAdmin(products) {
  const list = document.getElementById("allProductsList");
  if (!list) return;

  if (!products.length) {
    list.innerHTML = renderEmptyState("🔎", "ما في منتجات مطابقة", "غيّر البحث أو الفلاتر لعرض منتجات أخرى.");
    renderAllProductsPagination(0);
    return;
  }

  const pageCount = Math.max(1, Math.ceil(products.length / allProductsPageSize));
  allProductsCurrentPage = Math.min(Math.max(1, allProductsCurrentPage), pageCount);
  const start = (allProductsCurrentPage - 1) * allProductsPageSize;
  const visibleProducts = products.slice(start, start + allProductsPageSize);

  list.innerHTML = visibleProducts.map(function (item) {
    const data = item.data || {};
    const title = offerTitle(data, item.id);
    const active = data.active !== false;
    const image = String(data.image || data.imageUrl || (Array.isArray(data.images) ? data.images[0] : "") || "").trim();
    const placeParts = [item.sectionTitle, item.groupTitle].filter(Boolean).map(escapeHtml);
    const encodedPath = encodeURIComponent(item.path);
    const typeLabel = isOfferData(data) ? "عرض" : "منتج";

    return `
      <div class="admin-offer-item all-product-item ${active ? "" : "inactive"}">
        <div class="admin-offer-thumb">
          ${image ? `<img src="${escapeHtml(image)}" alt="">` : `<span>📦</span>`}
        </div>

        <div class="admin-offer-info">
          <div class="all-product-title-row">
            <h4>${escapeHtml(title)}</h4>
            <span class="all-product-kind">${typeLabel}</span>
          </div>
          <p>المتجر: ${escapeHtml(item.storeName || "بدون متجر")}</p>
          <p>السعر: ${escapeHtml(offerPrice(data))}</p>
          <p>القسم/المجموعة: ${placeParts.length ? placeParts.join(" / ") : "بدون قسم"}</p>
          <small>${escapeHtml(item.path)}</small>
        </div>

        <div class="admin-offer-actions all-product-actions">
          <span class="status-pill ${active ? "active" : "off"}">${active ? "مفعل" : "مخفي"}</span>
          <button type="button" class="soft-btn mini-btn" onclick="openAllProductEditor(decodeURIComponent('${encodedPath}'))">تعديل</button>
          <button type="button" class="soft-btn mini-btn" title="المميّز بيطلع أوّل شي برابط المحل" onclick="toggleProductFeaturedFromAll(decodeURIComponent('${encodedPath}'), ${data.featured === true ? "false" : "true"})">${data.featured === true ? "⭐ مميّز" : "☆ ميّزو"}</button>
          <button type="button" class="soft-btn mini-btn" onclick="toggleProductActiveFromAll(decodeURIComponent('${encodedPath}'), ${active ? "false" : "true"})">
            ${active ? "إخفاء" : "تفعيل"}
          </button>
          <button type="button" class="danger-btn mini-btn" onclick="deleteProductFromAll(decodeURIComponent('${encodedPath}'))">حذف</button>
        </div>
      </div>
    `;
  }).join("");

  renderAllProductsPagination(pageCount);
}

function renderAllProductsPagination(pageCount) {
  const box = document.getElementById("allProductsPagination");
  if (!box) return;
  if (!pageCount || pageCount <= 1) {
    box.innerHTML = "";
    return;
  }

  box.innerHTML = `
    <button class="soft-btn" type="button" onclick="changeAllProductsPage(-1)" ${allProductsCurrentPage <= 1 ? "disabled" : ""}>السابق</button>
    <span>صفحة <b>${allProductsCurrentPage}</b> من <b>${pageCount}</b></span>
    <button class="soft-btn" type="button" onclick="changeAllProductsPage(1)" ${allProductsCurrentPage >= pageCount ? "disabled" : ""}>التالي</button>
  `;
}

function changeAllProductsPage(direction) {
  const pageCount = Math.max(1, Math.ceil(allProductsFilteredList.length / allProductsPageSize));
  allProductsCurrentPage = Math.min(pageCount, Math.max(1, allProductsCurrentPage + Number(direction || 0)));
  renderAllProductsForAdmin(allProductsFilteredList);
  document.getElementById("allProductsList")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function findAllProductByPath(path) {
  return allProductsList.find(function (item) {
    return item.path === path;
  }) || null;
}

function openAllProductEditor(path) {
  const item = findAllProductByPath(path);
  const panel = document.getElementById("allProductEditPanel");
  if (!item || !panel) return;

  const data = item.data || {};
  const store = item.storeId ? getAnyAdminStoreById(item.storeId) : null;
  editingAllProductPath = path;
  resetAllProductEditImageState();

  document.getElementById("allProductEditHeading").textContent = offerTitle(data, item.id);
  document.getElementById("allProductEditPath").textContent = item.path;
  document.getElementById("allProductEditLocation").textContent = [
    item.storeName,
    item.sectionTitle,
    item.groupTitle
  ].filter(Boolean).join(" / ") || "بدون متجر أو قسم محدد";

  document.getElementById("allProductEditTitle").value = data.title || data.name || "";
  document.getElementById("allProductEditTitleEn").value = data.titleEn || data.nameEn || "";
  document.getElementById("allProductEditDescription").value = data.description || data.desc || "";
  document.getElementById("allProductEditDescriptionEn").value = data.descriptionEn || data.descEn || "";
  document.getElementById("allProductEditPrice").value = data.price ?? "";
  document.getElementById("allProductEditCurrency").value = ["LBP", "USD", "TEXT"].includes(String(data.currency || "").toUpperCase())
    ? String(data.currency).toUpperCase()
    : "LBP";

  const buttonType = ["cart", "buy", "order"].includes(String(data.buttonType || ""))
    ? String(data.buttonType)
    : "store_default";
  document.getElementById("allProductEditButtonType").value = buttonType;

  const buttonHint = document.getElementById("allProductEditButtonHint");
  if (buttonHint) {
    buttonHint.textContent = store
      ? `إعداد المتجر الافتراضي: ${getButtonTypeLabel(store.defaultButtonType || "cart")}.`
      : "ما في إعداد متجر معروف لهذا المنتج.";
  }

  const areaField = document.getElementById("allProductEditAreaField");
  const areaInput = document.getElementById("allProductEditArea");
  const areaHint = document.getElementById("allProductEditAreaHint");

  if (store && store.useProductArea === false) {
    areaField?.classList.add("hidden");
    if (areaInput) {
      areaInput.value = "";
      areaInput.disabled = true;
    }
  } else {
    areaField?.classList.remove("hidden");
    if (areaInput) {
      areaInput.disabled = false;
      const savedArea = String(data.area || "").trim();
      areaInput.value = savedArea && (!store || savedArea !== String(store.area || "").trim()) ? savedArea : "";
      areaInput.placeholder = store && store.area ? `اتركها فارغة لاستخدام: ${store.area}` : "اكتب المنطقة عند الحاجة";
    }
    if (areaHint) {
      areaHint.textContent = store && store.area
        ? `المنطقة الافتراضية للمتجر: ${store.area}`
        : "لا توجد منطقة افتراضية محفوظة للمتجر.";
    }
  }

  document.getElementById("allProductEditOrder").value = Number(data.order || 1);
  document.getElementById("allProductEditActive").checked = data.active !== false;

  const image = String(data.image || data.imageUrl || "").trim();
  const preview = document.getElementById("allProductEditImagePreview");
  if (preview) {
    if (image) preview.src = image;
    else preview.removeAttribute("src");
  }

  const message = document.getElementById("allProductEditMessage");
  if (message) message.textContent = "";

  panel.classList.remove("hidden");
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeAllProductEditor() {
  editingAllProductPath = "";
  resetAllProductEditImageState();
  const panel = document.getElementById("allProductEditPanel");
  if (panel) panel.classList.add("hidden");
}

function setupAllProductEditImageUpload() {
  const input = document.getElementById("allProductEditImageFile");
  if (!input || input.dataset.ready === "1") return;
  input.dataset.ready = "1";

  input.addEventListener("change", async function () {
    const file = input.files && input.files[0] ? input.files[0] : null;
    allProductEditImageBlob = null;
    allProductEditImageExtension = "webp";
    const status = document.getElementById("allProductEditImageStatus");

    if (!file) {
      if (status) status.textContent = "";
      return;
    }

    if (!String(file.type || "").startsWith("image/")) {
      input.value = "";
      if (status) {
        status.textContent = "الملف المختار ليس صورة";
        status.className = "translation-status error";
      }
      return;
    }

    if (status) {
      status.textContent = "جاري ضغط الصورة...";
      status.className = "translation-status";
    }

    try {
      const result = await compressImageToTarget(file, 80 * 1024);
      allProductEditImageBlob = result.blob;
      allProductEditImageExtension = result.extension;

      const preview = document.getElementById("allProductEditImagePreview");
      if (preview) preview.src = URL.createObjectURL(result.blob);

      if (status) {
        status.textContent = `جاهزة للرفع ✅ ${formatFileSize(file.size)} ← ${formatFileSize(result.blob.size)}`;
        status.className = "translation-status success";
      }
    } catch (error) {
      console.error("Error compressing edited product image:", error);
      allProductEditImageBlob = file;
      allProductEditImageExtension = getImageExtension(file.type);
      if (status) {
        status.textContent = "تعذر الضغط، سيتم رفع الصورة الأصلية";
        status.className = "translation-status error";
      }
    }
  });
}

function resetAllProductEditImageState() {
  allProductEditImageBlob = null;
  allProductEditImageExtension = "webp";
  const input = document.getElementById("allProductEditImageFile");
  const status = document.getElementById("allProductEditImageStatus");
  if (input) input.value = "";
  if (status) {
    status.textContent = "";
    status.className = "translation-status";
  }
}

async function uploadAllProductEditedImage(item) {
  if (!allProductEditImageBlob) return "";
  if (!firebase.storage) throw new Error("Firebase Storage SDK غير محمّل");

  const parts = [];
  if (item.storeId) {
    parts.push("stores", cleanId(item.storeId));
    if (item.sectionId) parts.push("sections", cleanId(item.sectionId));
    if (item.groupId) parts.push("groups", cleanId(item.groupId));
    parts.push("products", cleanId(item.id));
  } else {
    parts.push("products", cleanId(item.id));
  }
  parts.push(`main.${allProductEditImageExtension}`);

  const storagePath = parts.join("/");
  const ref = firebase.storage().ref().child(storagePath);
  await ref.put(allProductEditImageBlob, {
    contentType: allProductEditImageBlob.type || "image/webp",
    customMetadata: {
      storeId: item.storeId || "",
      sectionId: item.sectionId || "",
      groupId: item.groupId || "",
      productId: item.id || ""
    }
  });

  return await ref.getDownloadURL();
}

async function saveAllProductEdits(event) {
  if (event) event.preventDefault();
  if (!editingAllProductPath) return;

  const item = findAllProductByPath(editingAllProductPath);
  if (!item) return;

  const title = document.getElementById("allProductEditTitle").value.trim();
  const titleEn = document.getElementById("allProductEditTitleEn").value.trim();
  const description = document.getElementById("allProductEditDescription").value.trim();
  const descriptionEn = document.getElementById("allProductEditDescriptionEn").value.trim();
  const price = document.getElementById("allProductEditPrice").value.trim();
  const currency = document.getElementById("allProductEditCurrency").value;
  const selectedButtonType = document.getElementById("allProductEditButtonType").value;
  const order = Math.max(1, Number(document.getElementById("allProductEditOrder").value || 1));
  const active = document.getElementById("allProductEditActive").checked;
  const store = item.storeId ? getAnyAdminStoreById(item.storeId) : null;

  if (!title || !price) {
    showMessage("allProductEditMessage", "اسم المنتج والسعر مطلوبين", "red");
    return;
  }

  const buttonType = selectedButtonType === "store_default"
    ? ((store && store.defaultButtonType) || "cart")
    : selectedButtonType;
  const buttonText = getButtonTypeLabel(buttonType);
  const buttonTextEn = getButtonTypeLabelEn(buttonType);

  const areaInput = document.getElementById("allProductEditArea");
  const area = store && store.useProductArea === false
    ? ""
    : ((areaInput && !areaInput.disabled ? areaInput.value.trim() : "") || (store ? store.area : "") || "");

  const updateData = {
    title: title,
    name: title,
    titleEn: titleEn,
    description: description,
    descriptionEn: descriptionEn,
    price: price,
    currency: currency,
    buttonType: buttonType,
    buttonText: buttonText,
    buttonTextEn: buttonTextEn,
    area: area,
    order: order,
    active: active,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  showMessage("allProductEditMessage", "جاري حفظ التعديلات...", "#555");

  try {
    if (allProductEditImageBlob) {
      const imageUrl = await uploadAllProductEditedImage(item);
      updateData.image = imageUrl;
      updateData.imageUrl = imageUrl;
    }

    await db.doc(editingAllProductPath).set(updateData, { merge: true });
    await loadAllProductsForAdmin();
    setAllProductsManagerMessage(`تم حفظ تعديلات "${title}" بنجاح ✅`, "success");
  } catch (error) {
    console.error("Error saving product edits:", error);
    showMessage("allProductEditMessage", "صار خطأ أثناء حفظ التعديلات", "red");
  }
}

// ⭐ منتج مميّز: بيطلع أوّل شي برابط المحل (go.html / matajer-group.web.app)
async function toggleProductFeaturedFromAll(path, featured) {
  if (!path) return;
  try {
    await db.doc(path).set({
      featured: featured,
      featuredAt: featured ? firebase.firestore.FieldValue.serverTimestamp() : null,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    const item = findAllProductByPath(path);
    if (item) item.data.featured = featured;
    applyAllProductsFilters(false);
    setAllProductsManagerMessage(featured ? "⭐ صار مميّز، بيطلع أوّل شي برابط المحل (خلال 5 دقايق)" : "شلنا النجمة ✅", "success");
  } catch (error) {
    console.error("Error toggling featured:", error);
    alert("صار خطأ أثناء تعديل النجمة");
  }
}

async function toggleProductActiveFromAll(path, active) {
  if (!path) return;

  try {
    await db.doc(path).set({
      active: active,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    const item = findAllProductByPath(path);
    if (item) item.data.active = active;
    updateAllProductsSummary();
    applyAllProductsFilters(false);
    setAllProductsManagerMessage(active ? "تم تفعيل المنتج ✅" : "تم إخفاء المنتج ✅", "success");
  } catch (error) {
    console.error("Error toggling product:", error);
    alert("صار خطأ أثناء تعديل حالة المنتج");
  }
}

async function deleteProductFromAll(path) {
  if (!path) return;
  const item = findAllProductByPath(path);
  const title = item ? offerTitle(item.data, item.id) : "هذا المنتج";
  const ok = confirm(`أكيد بدك تحذف "${title}" نهائيًا؟\n\nسيتم حذف مستند المنتج من Firebase، ولن يتم تغيير باقي المنتجات.`);
  if (!ok) return;

  try {
    await db.doc(path).delete();
    if (editingAllProductPath === path) closeAllProductEditor();
    await loadAllProductsForAdmin();
    setAllProductsManagerMessage(`تم حذف "${title}" من المنتجات ✅`, "success");
  } catch (error) {
    console.error("Error deleting product:", error);
    alert("صار خطأ أثناء حذف المنتج");
  }
}


/* =========================
   AUTOMATIC ADMIN IDS
========================= */

function transliterateArabicForId(value) {
  const map = {
    "ا":"a","أ":"a","إ":"i","آ":"a","ب":"b","ت":"t","ث":"th","ج":"j","ح":"h","خ":"kh",
    "د":"d","ذ":"dh","ر":"r","ز":"z","س":"s","ش":"sh","ص":"s","ض":"d","ط":"t","ظ":"z",
    "ع":"a","غ":"gh","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h","ة":"a",
    "و":"w","ؤ":"w","ي":"y","ى":"a","ئ":"y","ء":""
  };

  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .split("")
    .map(function (char) { return map[char] !== undefined ? map[char] : char; })
    .join("");
}

function buildAutomaticAdminId(prefix, preferredValue, fallbackValue) {
  let source = String(preferredValue || "").trim() || String(fallbackValue || "").trim();
  let id = cleanId(transliterateArabicForId(source))
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (!id) id = `${prefix}_${Date.now().toString(36)}`;
  return id;
}

async function ensureUniqueIdInCollection(collectionRef, baseId) {
  let base = cleanId(baseId) || `item_${Date.now().toString(36)}`;
  let candidate = base;
  let counter = 2;

  while ((await collectionRef.doc(candidate).get()).exists) {
    candidate = `${base}_${counter++}`;
  }
  return candidate;
}

async function ensureUniqueStoreId(baseId) {
  let base = cleanId(baseId) || `store_${Date.now().toString(36)}`;
  let candidate = base;
  let counter = 2;

  while (true) {
    const [storeDoc, categoryDoc] = await Promise.all([
      db.collection("stores").doc(candidate).get(),
      db.collection("categories").doc(candidate).get()
    ]);
    if (!storeDoc.exists && !categoryDoc.exists) return candidate;
    candidate = `${base}_${counter++}`;
  }
}

/* =========================
   STORE MANAGEMENT
========================= */

function resetStoreFormDefaults() {
  const form = document.getElementById("storeForm");
  if (form) form.reset();

  const storeIdInput = document.getElementById("storeId");
  if (storeIdInput) {
    storeIdInput.readOnly = true;
    storeIdInput.value = "";
  }
  resetStoreImageState(true);

  const order = document.getElementById("storeOrder");
  const defaultButton = document.getElementById("storeDefaultButtonType");
  const useArea = document.getElementById("storeUseProductArea");
  const homeLimit = document.getElementById("storeHomeProductLimit");
  const showHome = document.getElementById("storeShowProductsOnHome");
  const active = document.getElementById("storeActive");
  const syncExisting = document.getElementById("storeSyncExistingProducts");

  if (order) order.value = "1";
  if (defaultButton) defaultButton.value = "cart";
  if (useArea) useArea.checked = true;
  if (homeLimit) homeLimit.value = "4";
  if (showHome) showHome.checked = true;
  if (active) active.checked = true;
  if (syncExisting) syncExisting.checked = true;

  updateStoreAreaSettingsUI();
}

function setStoreMode(mode) {
  currentStoreMode = mode === "edit" ? "edit" : "add";

  const addBtn = document.getElementById("storeAddModeBtn");
  const editBtn = document.getElementById("storeEditModeBtn");
  const chooser = document.getElementById("storeEditChooser");
  const empty = document.getElementById("storeEditEmpty");
  const form = document.getElementById("storeForm");
  const formTitle = document.getElementById("storeFormTitle");
  const formSubtitle = document.getElementById("storeFormSubtitle");
  const badge = document.getElementById("storeModeBadge");
  const submitBtn = document.getElementById("storeSubmitBtn");
  const syncRow = document.getElementById("storeSyncExistingProductsRow");
  const editSelect = document.getElementById("storeEditSelect");

  if (addBtn) addBtn.classList.toggle("active", currentStoreMode === "add");
  if (editBtn) editBtn.classList.toggle("active", currentStoreMode === "edit");

  resetStoreFormDefaults();
  showMessage("storeMessageBox", "", "");

  if (currentStoreMode === "add") {
    if (chooser) chooser.classList.add("hidden");
    if (empty) empty.classList.add("hidden");
    if (form) form.classList.remove("hidden");
    if (syncRow) syncRow.classList.add("hidden");
    if (editSelect) editSelect.value = "";
    if (formTitle) formTitle.textContent = "إضافة متجر جديد";
    if (formSubtitle) formSubtitle.textContent = "عبّي بيانات المتجر وإعداداته مرة واحدة.";
    if (badge) badge.textContent = "متجر جديد";
    if (submitBtn) submitBtn.textContent = "إضافة المتجر";
    return;
  }

  if (chooser) chooser.classList.remove("hidden");
  if (empty) empty.classList.remove("hidden");
  if (form) form.classList.add("hidden");
  if (syncRow) syncRow.classList.remove("hidden");
  if (editSelect) editSelect.value = "";
  if (formTitle) formTitle.textContent = "تعديل إعدادات المتجر";
  if (formSubtitle) formSubtitle.textContent = "اختر متجرًا من الأعلى لتحميل كل إعداداته الحالية.";
  if (badge) badge.textContent = "وضع التعديل";
  if (submitBtn) submitBtn.textContent = "حفظ تعديلات المتجر";
}

function setupStoreForm() {
  const form = document.getElementById("storeForm");
  if (!form) return;

  const useProductAreaInput = document.getElementById("storeUseProductArea");
  if (useProductAreaInput && useProductAreaInput.dataset.ready !== "1") {
    useProductAreaInput.dataset.ready = "1";
    useProductAreaInput.addEventListener("change", updateStoreAreaSettingsUI);
  }

  [document.getElementById("storeTitle"), document.getElementById("storeTitleEn")].forEach(function (input) {
    if (!input || input.dataset.autoIdReady === "1") return;
    input.dataset.autoIdReady = "1";
    input.addEventListener("input", refreshAutomaticStoreId);
  });

  setStoreMode("add");

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const storeIdInput = document.getElementById("storeId");
    let storeId = cleanId(storeIdInput ? storeIdInput.value : "");
    const title = document.getElementById("storeTitle").value.trim();
    const name = document.getElementById("storeName").value.trim();
    const subtitle = document.getElementById("storeSubtitle").value.trim();
    const description = document.getElementById("storeDescription").value.trim();
    const titleEn = document.getElementById("storeTitleEn").value.trim();
    const nameEn = document.getElementById("storeNameEn").value.trim();
    const subtitleEn = document.getElementById("storeSubtitleEn").value.trim();
    const descriptionEn = document.getElementById("storeDescriptionEn").value.trim();
    if (currentStoreMode === "add") {
      storeId = buildAutomaticAdminId("store", titleEn || nameEn, title || name);
      storeId = await ensureUniqueStoreId(storeId);
      if (storeIdInput) storeIdInput.value = storeId;
    }
    let image = document.getElementById("storeImage").value.trim();

    const defaultButtonTypeElement = document.getElementById("storeDefaultButtonType");
    const defaultButtonType = defaultButtonTypeElement ? defaultButtonTypeElement.value.trim() : "cart";
    const buttonText = getButtonTypeLabel(defaultButtonType);
    const buttonTextEn = getButtonTypeLabelEn(defaultButtonType);

    const useProductAreaElement = document.getElementById("storeUseProductArea");
    const useProductArea = useProductAreaElement ? useProductAreaElement.checked : true;
    const area = useProductArea ? document.getElementById("storeArea").value.trim() : "";

    const whatsapp = document.getElementById("storeWhatsapp").value.trim();
    const whatsappMessage = document.getElementById("storeWhatsappMessage").value.trim();
    const whatsappMessageEn = document.getElementById("storeWhatsappMessageEn").value.trim();
    const order = Number(document.getElementById("storeOrder").value || 1);
    const active = document.getElementById("storeActive").checked;

    const homeProductLimitElement = document.getElementById("storeHomeProductLimit");
    const homeProductLimit = Math.max(1, Number(homeProductLimitElement ? homeProductLimitElement.value : 4) || 4);

    const showProductsOnHomeElement = document.getElementById("storeShowProductsOnHome");
    const showProductsOnHome = showProductsOnHomeElement ? showProductsOnHomeElement.checked : true;

    if (!storeId || !title || !name) {
      showMessage("storeMessageBox", "عبّي اسم المتجر، وسيتم إنشاء storeId تلقائيًا", "red");
      return;
    }

    if (!whatsapp || !whatsappMessage) {
      showMessage("storeMessageBox", "عبّي رقم واتساب ورسالة الطلب الخاصة بالمتجر", "red");
      return;
    }

    if (currentStoreMode === "edit") {
      const selectedStoreId = document.getElementById("storeEditSelect")
        ? document.getElementById("storeEditSelect").value.trim()
        : "";
      if (!selectedStoreId || selectedStoreId !== storeId) {
        showMessage("storeMessageBox", "اختر متجر صحيح للتعديل", "red");
        return;
      }
    }

    const sharedStoreData = {
      active: active,
      title: title,
      name: name,
      subtitle: subtitle,
      description: description,
      titleEn: titleEn,
      nameEn: nameEn,
      subtitleEn: subtitleEn,
      descriptionEn: descriptionEn,
      image: image,
      logo: image,
      area: area,
      defaultButtonType: defaultButtonType,
      buttonText: buttonText,
      buttonTextEn: buttonTextEn,
      useProductArea: useProductArea,
      whatsapp: whatsapp,
      whatsappNumber: whatsapp,
      phone: whatsapp,
      whatsappMessage: whatsappMessage,
      customOrderMessage: whatsappMessage,
      messageWhatsapp: whatsappMessage,
      whatsappMessageEn: whatsappMessageEn,
      customOrderMessageEn: whatsappMessageEn,
      messageWhatsappEn: whatsappMessageEn,
      order: order,
      route: storeId,
      mainCategory: storeId,
      showProductsOnHome: showProductsOnHome,
      homeProductLimit: homeProductLimit,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    const categoryData = Object.assign({}, sharedStoreData);
    const storeData = Object.assign({}, sharedStoreData);

    const submitBtn = document.getElementById("storeSubmitBtn");
    const originalButtonText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = currentStoreMode === "edit" ? "جاري حفظ التعديلات..." : "جاري إضافة المتجر...";
    }

    try {
      if (compressedStoreImageBlob) {
        showMessage("storeMessageBox", "جاري رفع صورة المتجر...", "#555");
        image = await uploadStoreImageToFirebase(storeId);
        categoryData.image = image;
        categoryData.logo = image;
        storeData.image = image;
        storeData.logo = image;
        if (document.getElementById("storeImage")) document.getElementById("storeImage").value = image;
      }

      await db.collection("categories").doc(storeId).set(categoryData, { merge: true });
      await db.collection("stores").doc(storeId).set(storeData, { merge: true });

      let syncedProducts = 0;
      let syncWarning = "";
      const syncExisting = document.getElementById("storeSyncExistingProducts");
      if (currentStoreMode === "edit" && syncExisting && syncExisting.checked) {
        showMessage("storeMessageBox", "تم حفظ المتجر، جاري تحديث إعدادات التواصل للمنتجات القديمة...", "#555");
        try {
          syncedProducts = await syncStoreCommunicationSettingsToExistingProducts(
            storeId,
            whatsapp,
            whatsappMessage,
            whatsappMessageEn
          );
        } catch (syncError) {
          console.error("Store settings saved but old products sync failed:", syncError);
          syncWarning = " — تم حفظ المتجر لكن تعذر تحديث بعض المنتجات القديمة";
        }
      }

      const savedMode = currentStoreMode;
      await loadStoresForAdmin();

      if (savedMode === "edit") {
        const editSelect = document.getElementById("storeEditSelect");
        if (editSelect) editSelect.value = storeId;
        const syncText = syncedProducts > 0 ? ` وتم تحديث ${syncedProducts} منتج قديم` : "";
        showMessage("storeMessageBox", `تم حفظ تعديلات المتجر بنجاح ✅${syncText}${syncWarning}`, syncWarning ? "orange" : "green");
      } else {
        resetStoreFormDefaults();
        showMessage("storeMessageBox", "تمت إضافة المتجر وإعداداته بنجاح ✅", "green");
      }

    } catch (error) {
      console.error("Error saving store:", error);
      showMessage("storeMessageBox", "صار خطأ أثناء حفظ إعدادات المتجر", "red");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalButtonText || (currentStoreMode === "edit" ? "حفظ تعديلات المتجر" : "إضافة المتجر");
      }
    }
  });
}

async function loadSelectedStoreForEdit() {
  const select = document.getElementById("storeEditSelect");
  const form = document.getElementById("storeForm");
  const empty = document.getElementById("storeEditEmpty");
  if (!select) return;

  const storeId = select.value.trim();

  if (!storeId) {
    resetStoreFormDefaults();
    if (form) form.classList.add("hidden");
    if (empty) empty.classList.remove("hidden");
    return;
  }

  if (form) form.classList.add("hidden");
  if (empty) {
    empty.classList.remove("hidden");
    empty.innerHTML = `<strong>جاري تحميل المتجر...</strong><span>يتم الآن قراءة إعداداته من Firebase.</span>`;
  }

  try {
    let doc = await db.collection("stores").doc(storeId).get();

    if (!doc.exists) {
      doc = await db.collection("categories").doc(storeId).get();
    }

    if (!doc.exists) {
      if (empty) empty.innerHTML = `<strong>تعذر العثور على المتجر</strong><span>جرّب تحديث الصفحة ثم اختر المتجر من جديد.</span>`;
      return;
    }

    const data = doc.data() || {};

    document.getElementById("storeId").value = storeId;
    document.getElementById("storeId").readOnly = true;
    document.getElementById("storeTitle").value = data.title || data.name || storeId;
    document.getElementById("storeName").value = data.name || data.title || storeId;
    document.getElementById("storeSubtitle").value = data.subtitle || "";
    document.getElementById("storeDescription").value = data.description || data.desc || "";
    document.getElementById("storeTitleEn").value = data.titleEn || "";
    document.getElementById("storeNameEn").value = data.nameEn || data.titleEn || "";
    document.getElementById("storeSubtitleEn").value = data.subtitleEn || "";
    document.getElementById("storeDescriptionEn").value = data.descriptionEn || data.descEn || "";
    const existingStoreImage = data.image || data.logo || data.imageUrl || "";
    document.getElementById("storeImage").value = existingStoreImage;
    resetStoreImageState(true);
    if (existingStoreImage) showExistingStoreImage(existingStoreImage);
    document.getElementById("storeDefaultButtonType").value = ["cart", "buy", "order"].includes(String(data.defaultButtonType || ""))
      ? String(data.defaultButtonType)
      : inferButtonTypeFromStoreData(data);
    document.getElementById("storeUseProductArea").checked = data.useProductArea !== false;
    document.getElementById("storeArea").value = data.area || data.address || "";
    updateStoreAreaSettingsUI();
    document.getElementById("storeWhatsapp").value = data.whatsapp || data.whatsappNumber || data.phone || "";
    document.getElementById("storeWhatsappMessage").value = data.whatsappMessage || data.customOrderMessage || data.messageWhatsapp || "";
    document.getElementById("storeWhatsappMessageEn").value = data.whatsappMessageEn || data.customOrderMessageEn || data.messageWhatsappEn || "";
    document.getElementById("storeOrder").value = typeof data.order === "number" ? data.order : 1;
    document.getElementById("storeHomeProductLimit").value = typeof data.homeProductLimit === "number" ? data.homeProductLimit : 4;
    document.getElementById("storeShowProductsOnHome").checked = data.showProductsOnHome !== false;
    document.getElementById("storeActive").checked = data.active !== false;
    document.getElementById("storeSyncExistingProducts").checked = true;

    if (empty) empty.classList.add("hidden");
    if (form) form.classList.remove("hidden");
    showMessage("storeMessageBox", "تم تحميل إعدادات المتجر للتعديل ✅", "green");
  } catch (error) {
    console.error("Error loading store for edit:", error);
    if (empty) empty.innerHTML = `<strong>صار خطأ أثناء تحميل المتجر</strong><span>جرّب تحديث الصفحة.</span>`;
  }
}


function refreshAutomaticStoreId() {
  if (currentStoreMode !== "add") return;
  const idInput = document.getElementById("storeId");
  const title = document.getElementById("storeTitle");
  const titleEn = document.getElementById("storeTitleEn");
  if (!idInput) return;
  idInput.value = buildAutomaticAdminId("store", titleEn ? titleEn.value : "", title ? title.value : "");
}

function setupStoreImageUpload() {
  const input = document.getElementById("storeImageFile");
  if (!input || input.dataset.ready === "1") return;
  input.dataset.ready = "1";

  input.addEventListener("change", async function () {
    const file = input.files && input.files[0] ? input.files[0] : null;
    compressedStoreImageBlob = null;
    compressedStoreImageExtension = "webp";
    if (!file) return;

    if (!String(file.type || "").startsWith("image/")) {
      showMessage("storeMessageBox", "الملف المختار ليس صورة", "red");
      input.value = "";
      return;
    }

    const box = document.getElementById("storeImagePreviewBox");
    const preview = document.getElementById("storeImagePreview");
    const originalSize = document.getElementById("storeImageOriginalSize");
    const compressedSize = document.getElementById("storeImageCompressedSize");
    if (box) box.classList.remove("hidden");
    if (originalSize) originalSize.textContent = formatFileSize(file.size);
    setStoreImageUploadStatus("جاري ضغط الصورة...", "#555");

    try {
      const result = await compressImageToTarget(file, 80 * 1024);
      compressedStoreImageBlob = result.blob;
      compressedStoreImageExtension = result.extension;
      if (preview) preview.src = URL.createObjectURL(result.blob);
      if (compressedSize) compressedSize.textContent = formatFileSize(result.blob.size);
      setStoreImageUploadStatus("الصورة جاهزة للرفع ✅", "green");
    } catch (error) {
      console.error("Error compressing store image:", error);
      compressedStoreImageBlob = file;
      compressedStoreImageExtension = getImageExtension(file.type);
      if (preview) preview.src = URL.createObjectURL(file);
      if (compressedSize) compressedSize.textContent = "—";
      setStoreImageUploadStatus("تعذر الضغط، سيتم رفع الصورة الأصلية", "orange");
    }
  });
}

function setStoreImageUploadStatus(text, color) {
  const el = document.getElementById("storeImageUploadStatus");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#333";
}

function resetStoreImageState(clearInput) {
  compressedStoreImageBlob = null;
  compressedStoreImageExtension = "webp";
  const input = document.getElementById("storeImageFile");
  const preview = document.getElementById("storeImagePreview");
  const box = document.getElementById("storeImagePreviewBox");
  const originalSize = document.getElementById("storeImageOriginalSize");
  const compressedSize = document.getElementById("storeImageCompressedSize");
  const status = document.getElementById("storeImageUploadStatus");
  if (clearInput && input) input.value = "";
  if (preview) preview.removeAttribute("src");
  if (box) box.classList.add("hidden");
  if (originalSize) originalSize.textContent = "—";
  if (compressedSize) compressedSize.textContent = "—";
  if (status) status.textContent = "";
}

function showExistingStoreImage(url) {
  const box = document.getElementById("storeImagePreviewBox");
  const preview = document.getElementById("storeImagePreview");
  const originalSize = document.getElementById("storeImageOriginalSize");
  const compressedSize = document.getElementById("storeImageCompressedSize");
  if (box) box.classList.remove("hidden");
  if (preview) preview.src = url;
  if (originalSize) originalSize.textContent = "الصورة الحالية";
  if (compressedSize) compressedSize.textContent = "—";
  setStoreImageUploadStatus("يمكنك اختيار صورة جديدة لاستبدالها", "#666");
}

async function uploadStoreImageToFirebase(storeId) {
  if (!compressedStoreImageBlob) return document.getElementById("storeImage") ? document.getElementById("storeImage").value.trim() : "";
  if (!firebase.storage) throw new Error("Firebase Storage SDK غير محمّل");

  const storagePath = `stores/${cleanId(storeId)}/store_image.${compressedStoreImageExtension}`;
  const ref = firebase.storage().ref().child(storagePath);
  await ref.put(compressedStoreImageBlob, { contentType: compressedStoreImageBlob.type || "image/webp" });
  return await ref.getDownloadURL();
}

function fillDefaultStoreWhatsappMessage() {
  const textarea = document.getElementById("storeWhatsappMessage");
  if (!textarea) return;

  if (textarea.value.trim()) {
    const replace = confirm("يوجد رسالة مكتوبة حاليًا. هل تريد استبدالها بالرسالة الجاهزة؟");
    if (!replace) return;
  }

  textarea.value = [
    "✨ *مرحباً {storeName}!* ✨",
    "",
    "أود طلب المنتج التالي:",
    "━━━━━━━━━━━━━━━━━━",
    "📦 *المنتج:* {product}",
    "💵 *السعر:* {price}",
    "🛍️ *القسم:* {category}",
    "━━━━━━━━━━━━━━━━━━",
    "",
    "الاسم:",
    "العنوان:",
    "رقم الهاتف:",
    "",
    "وشكراً لكم 🤍"
  ].join("\n");
}

function fillDefaultStoreWhatsappMessageEn() {
  const textarea = document.getElementById("storeWhatsappMessageEn");
  if (!textarea) return;

  if (textarea.value.trim()) {
    const replace = confirm("يوجد رسالة إنكليزية مكتوبة حاليًا. هل تريد استبدالها بالرسالة الجاهزة؟");
    if (!replace) return;
  }

  textarea.value = [
    "✨ *Hello {storeName}!* ✨",
    "",
    "I would like to order the following product:",
    "━━━━━━━━━━━━━━━━━━",
    "📦 *Product:* {product}",
    "💵 *Price:* {price}",
    "🛍️ *Category:* {category}",
    "━━━━━━━━━━━━━━━━━━",
    "",
    "Name:",
    "Address:",
    "Phone number:",
    "",
    "Thank you 🤍"
  ].join("\\n");
}

function inferButtonTypeFromStoreData(data) {
  const text = String(data.buttonText || data.buyButtonText || data.orderButtonText || "").toLowerCase();
  if (text.includes("شراء") || text.includes("buy")) return "buy";
  if (text.includes("اطلب") || text.includes("طلب") || text.includes("order")) return "order";
  return "cart";
}

async function syncStoreCommunicationSettingsToExistingProducts(storeId, whatsapp, whatsappMessage, whatsappMessageEn) {
  if (!storeId) return 0;

  const refsByPath = new Map();

  try {
    const groupSnapshot = await db.collectionGroup("products").get();
    groupSnapshot.forEach(function (doc) {
      const data = doc.data() || {};
      const pathStoreId = getProductStoreIdFromPath(doc.ref.path);
      const dataStoreId = String(data.storeId || data.mainCategory || "").trim();
      if (pathStoreId === storeId || dataStoreId === storeId) {
        refsByPath.set(doc.ref.path, doc.ref);
      }
    });
  } catch (error) {
    console.warn("collectionGroup products sync fallback:", error);
  }

  // احتياط للمنتجات القديمة الموجودة في root products.
  try {
    const legacySnapshot = await db.collection("products").get();
    legacySnapshot.forEach(function (doc) {
      const data = doc.data() || {};
      const dataStoreId = String(data.storeId || data.mainCategory || "").trim();
      if (dataStoreId === storeId) refsByPath.set(doc.ref.path, doc.ref);
    });
  } catch (error) {
    console.warn("legacy products sync fallback:", error);
  }

  const refs = Array.from(refsByPath.values());
  const chunkSize = 350;

  for (let i = 0; i < refs.length; i += chunkSize) {
    const batch = db.batch();
    refs.slice(i, i + chunkSize).forEach(function (ref) {
      batch.set(ref, {
        whatsapp: whatsapp,
        whatsappNumber: whatsapp,
        phone: whatsapp,
        whatsappMessage: whatsappMessage,
        customOrderMessage: whatsappMessage,
        messageWhatsapp: whatsappMessage,
        whatsappMessageEn: whatsappMessageEn || "",
        customOrderMessageEn: whatsappMessageEn || "",
        messageWhatsappEn: whatsappMessageEn || "",
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    });
    await batch.commit();
  }

  return refs.length;
}

/* =========================
   STORE SECTIONS MANAGER
========================= */

function resetSectionFormDefaults(keepStore) {
  const store = document.getElementById("sectionStoreId");
  const storeValue = keepStore && store ? store.value : "";
  const form = document.getElementById("sectionForm");
  if (form) form.reset();
  if (store && keepStore) store.value = storeValue;
  if (store) store.disabled = false;
  const id = document.getElementById("sectionId");
  if (id) { id.value = ""; id.readOnly = true; }
  const order = document.getElementById("sectionOrder");
  const active = document.getElementById("sectionActive");
  if (order) order.value = "1";
  if (active) active.checked = true;
}

function setSectionMode(mode) {
  currentSectionMode = mode === "edit" ? "edit" : "add";
  const addBtn = document.getElementById("sectionAddModeBtn");
  const editBtn = document.getElementById("sectionEditModeBtn");
  const chooser = document.getElementById("sectionEditChooser");
  const empty = document.getElementById("sectionEditEmpty");
  const form = document.getElementById("sectionForm");
  const title = document.getElementById("sectionFormTitle");
  const subtitle = document.getElementById("sectionFormSubtitle");
  const badge = document.getElementById("sectionModeBadge");
  const submit = document.getElementById("sectionSubmitBtn");

  if (addBtn) addBtn.classList.toggle("active", currentSectionMode === "add");
  if (editBtn) editBtn.classList.toggle("active", currentSectionMode === "edit");
  resetSectionFormDefaults(false);
  showMessage("sectionMessageBox", "", "");

  if (currentSectionMode === "add") {
    if (chooser) chooser.classList.add("hidden");
    if (empty) empty.classList.add("hidden");
    if (form) form.classList.remove("hidden");
    if (title) title.textContent = "إضافة قسم جديد";
    if (subtitle) subtitle.textContent = "اختر المتجر واكتب اسم القسم، والـ sectionId يتم إنشاؤه تلقائيًا.";
    if (badge) badge.textContent = "قسم جديد";
    if (submit) submit.textContent = "إضافة القسم";
  } else {
    if (chooser) chooser.classList.remove("hidden");
    if (empty) empty.classList.remove("hidden");
    if (form) form.classList.add("hidden");
    const editStore = document.getElementById("sectionEditStoreId");
    const editSelect = document.getElementById("sectionEditSelect");
    if (editStore) editStore.value = "";
    if (editSelect) editSelect.innerHTML = `<option value="">اختر متجر أولاً</option>`;
    if (title) title.textContent = "تعديل قسم موجود";
    if (subtitle) subtitle.textContent = "اختر المتجر والقسم من الأعلى لتحميل إعداداته.";
    if (badge) badge.textContent = "وضع التعديل";
    if (submit) submit.textContent = "حفظ تعديلات القسم";
  }
}

function refreshAutomaticSectionId() {
  if (currentSectionMode !== "add") return;
  const id = document.getElementById("sectionId");
  const title = document.getElementById("sectionTitle");
  const titleEn = document.getElementById("sectionTitleEn");
  if (id) id.value = buildAutomaticAdminId("section", titleEn ? titleEn.value : "", title ? title.value : "");
}

function setupSectionForm() {
  const form = document.getElementById("sectionForm");
  if (!form) return;

  [document.getElementById("sectionTitle"), document.getElementById("sectionTitleEn")].forEach(function (input) {
    if (!input || input.dataset.autoIdReady === "1") return;
    input.dataset.autoIdReady = "1";
    input.addEventListener("input", refreshAutomaticSectionId);
  });

  setSectionMode("add");

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const storeId = document.getElementById("sectionStoreId").value.trim();
    const title = document.getElementById("sectionTitle").value.trim();
    const titleEn = document.getElementById("sectionTitleEn").value.trim();
    const order = Number(document.getElementById("sectionOrder").value || 1);
    const active = document.getElementById("sectionActive").checked;
    let sectionId = cleanId(document.getElementById("sectionId").value);

    if (!storeId) return showMessage("sectionMessageBox", "اختر المتجر أولاً", "red");
    if (!title) return showMessage("sectionMessageBox", "اكتب اسم القسم", "red");

    if (currentSectionMode === "add") {
      sectionId = buildAutomaticAdminId("section", titleEn, title);
      sectionId = await ensureUniqueIdInCollection(db.collection("stores").doc(storeId).collection("sections"), sectionId);
      document.getElementById("sectionId").value = sectionId;
    } else {
      const selectedStore = document.getElementById("sectionEditStoreId").value.trim();
      const selectedSection = document.getElementById("sectionEditSelect").value.trim();
      if (!selectedStore || !selectedSection || selectedStore !== storeId || selectedSection !== sectionId) {
        return showMessage("sectionMessageBox", "اختر القسم الصحيح للتعديل", "red");
      }
    }

    const data = {
      id: sectionId, sectionId: sectionId,
      title: title, name: title,
      titleEn: titleEn, nameEn: titleEn,
      order: order, active: active, storeId: storeId,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (currentSectionMode === "add") data.createdAt = firebase.firestore.FieldValue.serverTimestamp();

    try {
      await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).set(data, { merge: true });
      await loadSectionsManagerForStore();
      await loadSectionsForSelectedStore();
      await loadGroupsForSelectedSection();

      if (currentSectionMode === "edit") {
        showMessage("sectionMessageBox", "تم حفظ تعديلات القسم بنجاح ✅", "green");
        await loadSectionsForSectionEditStore();
        document.getElementById("sectionEditSelect").value = sectionId;
      } else {
        resetSectionFormDefaults(true);
        showMessage("sectionMessageBox", "تمت إضافة القسم بنجاح ✅", "green");
      }
    } catch (error) {
      console.error("Error saving section:", error);
      showMessage("sectionMessageBox", "صار خطأ أثناء حفظ القسم", "red");
    }
  });
}

async function loadSectionsForSectionEditStore() {
  const storeSelect = document.getElementById("sectionEditStoreId");
  const sectionSelect = document.getElementById("sectionEditSelect");
  const form = document.getElementById("sectionForm");
  const empty = document.getElementById("sectionEditEmpty");
  if (!storeSelect || !sectionSelect) return;
  const storeId = storeSelect.value.trim();
  if (form) form.classList.add("hidden");
  if (empty) empty.classList.remove("hidden");
  sectionSelect.innerHTML = `<option value="">${storeId ? "جاري تحميل الأقسام..." : "اختر متجر أولاً"}</option>`;
  if (!storeId) return;

  try {
    const snap = await db.collection("stores").doc(storeId).collection("sections").get();
    const items = [];
    snap.forEach(function (doc) {
      const d = doc.data() || {};
      items.push({ id: doc.id, title: d.title || d.name || doc.id, active: d.active !== false, order: Number(d.order || 999999) });
    });
    items.sort(function (a,b) { return a.order - b.order; });
    sectionSelect.innerHTML = `<option value="">اختر القسم للتعديل</option>` + items.map(function (s) {
      return `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title)}${s.active ? "" : " — موقوف"}</option>`;
    }).join("");
  } catch (error) {
    console.error("Error loading section edit list:", error);
    sectionSelect.innerHTML = `<option value="">تعذر تحميل الأقسام</option>`;
  }
}

async function loadSelectedSectionForEdit() {
  const storeId = document.getElementById("sectionEditStoreId") ? document.getElementById("sectionEditStoreId").value.trim() : "";
  const sectionId = document.getElementById("sectionEditSelect") ? document.getElementById("sectionEditSelect").value.trim() : "";
  const form = document.getElementById("sectionForm");
  const empty = document.getElementById("sectionEditEmpty");
  if (!storeId || !sectionId) {
    if (form) form.classList.add("hidden");
    if (empty) empty.classList.remove("hidden");
    return;
  }

  try {
    const doc = await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).get();
    if (!doc.exists) return;
    const data = doc.data() || {};
    document.getElementById("sectionStoreId").value = storeId;
    document.getElementById("sectionStoreId").disabled = true;
    document.getElementById("sectionId").value = doc.id;
    document.getElementById("sectionTitle").value = data.title || data.name || doc.id;
    document.getElementById("sectionTitleEn").value = data.titleEn || data.nameEn || "";
    document.getElementById("sectionOrder").value = typeof data.order === "number" ? data.order : 1;
    document.getElementById("sectionActive").checked = data.active !== false;
    if (empty) empty.classList.add("hidden");
    if (form) form.classList.remove("hidden");
    await loadSectionsManagerForStore();
    showMessage("sectionMessageBox", "تم تحميل القسم للتعديل ✅", "green");
  } catch (error) {
    console.error("Error loading section for edit:", error);
    showMessage("sectionMessageBox", "تعذر تحميل القسم للتعديل", "red");
  }
}

async function loadSectionsManagerForStore() {
  const storeSelect = document.getElementById("sectionStoreId");
  const listBox = document.getElementById("sectionsList");
  if (!storeSelect || !listBox) return;
  const storeId = storeSelect.value.trim();
  if (!storeId) { listBox.innerHTML = renderEmptyState("🏬", "اختر متجرًا", "اختر متجرًا لعرض أقسامه."); return; }
  listBox.innerHTML = "جاري تحميل الأقسام...";

  try {
    const snapshot = await db.collection("stores").doc(storeId).collection("sections").get();
    if (snapshot.empty) { listBox.innerHTML = renderEmptyState("🗂️", "لا يوجد أقسام بعد", "أضف قسمًا جديدًا لهذا المتجر."); return; }
    const sections = [];
    snapshot.forEach(function (doc) {
      const data = doc.data() || {};
      sections.push({ id: doc.id, title: data.title || data.name || doc.id, titleEn: data.titleEn || data.nameEn || "", order: typeof data.order === "number" ? data.order : 999999, active: data.active !== false, updatedAt: formatUserDate(data.updatedAt) });
    });
    sections.sort(function (a,b) { return a.order - b.order; });
    listBox.innerHTML = sections.map(function (section) {
      return `<div class="section-row-card ${section.active ? "" : "inactive"}"><div><b>${escapeHtml(section.title)}</b><p>${escapeHtml(section.id)} ${section.titleEn ? "- " + escapeHtml(section.titleEn) : ""}</p><small>الترتيب: ${section.order}${section.updatedAt ? " | آخر تحديث: " + escapeHtml(section.updatedAt) : ""}</small></div><div class="section-actions"><span class="status-pill ${section.active ? "active" : "off"}">${section.active ? "مفعل" : "موقوف"}</span><button type="button" onclick="editSectionFromList('${escapeAttr(storeId)}','${escapeAttr(section.id)}')">تعديل</button><button type="button" onclick="toggleSectionActive('${escapeAttr(storeId)}','${escapeAttr(section.id)}', ${section.active ? "false" : "true"})">${section.active ? "إيقاف" : "تفعيل"}</button></div></div>`;
    }).join("");
  } catch (error) {
    console.error("Error loading sections manager:", error);
    listBox.innerHTML = renderErrorState("تعذّر تحميل الأقسام", "جرّب تحديث الصفحة.");
  }
}

async function editSectionFromList(storeId, sectionId) {
  setSectionMode("edit");
  const editStore = document.getElementById("sectionEditStoreId");
  if (editStore) editStore.value = storeId;
  await loadSectionsForSectionEditStore();
  const editSelect = document.getElementById("sectionEditSelect");
  if (editSelect) editSelect.value = sectionId;
  await loadSelectedSectionForEdit();
}

async function toggleSectionActive(storeId, sectionId, active) {
  try {
    await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).set({ active: active, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    await loadSectionsManagerForStore();
    await loadSectionsForSelectedStore();
    if (currentSectionMode === "edit") await loadSectionsForSectionEditStore();
  } catch (error) {
    console.error("Error toggling section:", error);
    showMessage("sectionMessageBox", "تعذر تعديل حالة القسم", "red");
  }
}

function escapeAttr(value) {
  return String(value || "").replaceAll("&", "&amp;").replaceAll("'", "&#39;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/* =========================
   SECTION GROUPS / MODELS MANAGER
========================= */

async function loadSectionsForGroupStore() {
  const storeSelect = document.getElementById("groupStoreId");
  const sectionSelect = document.getElementById("groupSectionId");
  if (!storeSelect || !sectionSelect) return;
  const storeId = storeSelect.value.trim();
  if (!storeId) { sectionSelect.innerHTML = `<option value="">اختر متجر أولاً</option>`; return; }
  sectionSelect.innerHTML = `<option value="">جاري تحميل الأقسام...</option>`;
  try {
    const snapshot = await db.collection("stores").doc(storeId).collection("sections").get();
    const sections = [];
    snapshot.forEach(function (doc) { const data = doc.data() || {}; if (data.active === false) return; sections.push({ id: doc.id, title: data.title || data.name || doc.id, order: typeof data.order === "number" ? data.order : 999999 }); });
    sections.sort(function (a,b) { return a.order - b.order; });
    sectionSelect.innerHTML = sections.length ? `<option value="">اختر القسم</option>` + sections.map(function (s) { return `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title)}</option>`; }).join("") : `<option value="">لا يوجد أقسام لهذا المتجر</option>`;
  } catch (error) { console.error("Error loading group sections:", error); sectionSelect.innerHTML = `<option value="">تعذر تحميل الأقسام</option>`; }
}

function resetGroupFormDefaults(keepLocation) {
  const store = document.getElementById("groupStoreId");
  const section = document.getElementById("groupSectionId");
  const oldStore = keepLocation && store ? store.value : "";
  const oldSection = keepLocation && section ? section.value : "";
  const form = document.getElementById("groupForm");
  if (form) form.reset();
  if (store) { store.disabled = false; if (keepLocation) store.value = oldStore; }
  if (section) { section.disabled = false; if (keepLocation) section.value = oldSection; }
  const id = document.getElementById("groupId");
  if (id) { id.value = ""; id.readOnly = true; }
  const order = document.getElementById("groupOrder");
  const active = document.getElementById("groupActive");
  if (order) order.value = "1";
  if (active) active.checked = true;
}

function setGroupMode(mode) {
  currentGroupMode = mode === "edit" ? "edit" : "add";
  const addBtn = document.getElementById("groupAddModeBtn");
  const editBtn = document.getElementById("groupEditModeBtn");
  const chooser = document.getElementById("groupEditChooser");
  const empty = document.getElementById("groupEditEmpty");
  const form = document.getElementById("groupForm");
  const title = document.getElementById("groupFormTitle");
  const subtitle = document.getElementById("groupFormSubtitle");
  const badge = document.getElementById("groupModeBadge");
  const submit = document.getElementById("groupSubmitBtn");
  if (addBtn) addBtn.classList.toggle("active", currentGroupMode === "add");
  if (editBtn) editBtn.classList.toggle("active", currentGroupMode === "edit");
  resetGroupFormDefaults(false);
  showMessage("groupMessageBox", "", "");

  if (currentGroupMode === "add") {
    if (chooser) chooser.classList.add("hidden");
    if (empty) empty.classList.add("hidden");
    if (form) form.classList.remove("hidden");
    if (title) title.textContent = "إضافة مجموعة جديدة";
    if (subtitle) subtitle.textContent = "اختر المتجر والقسم واكتب اسم المجموعة، والـID يتم إنشاؤه تلقائيًا.";
    if (badge) badge.textContent = "مجموعة جديدة";
    if (submit) submit.textContent = "إضافة المجموعة";
  } else {
    if (chooser) chooser.classList.remove("hidden");
    if (empty) empty.classList.remove("hidden");
    if (form) form.classList.add("hidden");
    const editStore = document.getElementById("groupEditStoreId");
    const editSection = document.getElementById("groupEditSectionId");
    const editSelect = document.getElementById("groupEditSelect");
    if (editStore) editStore.value = "";
    if (editSection) editSection.innerHTML = `<option value="">اختر متجر أولاً</option>`;
    if (editSelect) editSelect.innerHTML = `<option value="">اختر قسم أولاً</option>`;
    if (title) title.textContent = "تعديل مجموعة موجودة";
    if (subtitle) subtitle.textContent = "اختر المتجر والقسم والمجموعة من الأعلى.";
    if (badge) badge.textContent = "وضع التعديل";
    if (submit) submit.textContent = "حفظ تعديلات المجموعة";
  }
}

function refreshAutomaticGroupId() {
  if (currentGroupMode !== "add") return;
  const id = document.getElementById("groupId");
  const title = document.getElementById("groupTitle");
  const titleEn = document.getElementById("groupTitleEn");
  if (id) id.value = buildAutomaticAdminId("group", titleEn ? titleEn.value : "", title ? title.value : "");
}

function setupGroupForm() {
  const form = document.getElementById("groupForm");
  if (!form) return;
  [document.getElementById("groupTitle"), document.getElementById("groupTitleEn")].forEach(function (input) {
    if (!input || input.dataset.autoIdReady === "1") return;
    input.dataset.autoIdReady = "1";
    input.addEventListener("input", refreshAutomaticGroupId);
  });
  setGroupMode("add");

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const storeId = document.getElementById("groupStoreId").value.trim();
    const sectionId = document.getElementById("groupSectionId").value.trim();
    const title = document.getElementById("groupTitle").value.trim();
    const titleEn = document.getElementById("groupTitleEn").value.trim();
    const order = Number(document.getElementById("groupOrder").value || 1);
    const active = document.getElementById("groupActive").checked;
    let groupId = cleanId(document.getElementById("groupId").value);
    if (!storeId || !sectionId) return showMessage("groupMessageBox", "اختر المتجر والقسم أولاً", "red");
    if (!title) return showMessage("groupMessageBox", "اكتب اسم المجموعة", "red");

    if (currentGroupMode === "add") {
      groupId = buildAutomaticAdminId("group", titleEn, title);
      groupId = await ensureUniqueIdInCollection(db.collection("stores").doc(storeId).collection("sections").doc(sectionId).collection("groups"), groupId);
      document.getElementById("groupId").value = groupId;
    } else {
      const selectedStore = document.getElementById("groupEditStoreId").value.trim();
      const selectedSection = document.getElementById("groupEditSectionId").value.trim();
      const selectedGroup = document.getElementById("groupEditSelect").value.trim();
      if (selectedStore !== storeId || selectedSection !== sectionId || selectedGroup !== groupId) return showMessage("groupMessageBox", "اختر المجموعة الصحيحة للتعديل", "red");
    }

    const data = { id: groupId, groupId: groupId, modelId: groupId, title: title, name: title, titleEn: titleEn, nameEn: titleEn, modelLabel: title, order: order, active: active, storeId: storeId, sectionId: sectionId, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    if (currentGroupMode === "add") data.createdAt = firebase.firestore.FieldValue.serverTimestamp();

    try {
      await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).collection("groups").doc(groupId).set(data, { merge: true });
      await loadGroupsManagerForSection();
      await loadGroupsForSelectedSection();
      if (currentGroupMode === "edit") {
        showMessage("groupMessageBox", "تم حفظ تعديلات المجموعة بنجاح ✅", "green");
        await loadGroupsForGroupEditSection();
        document.getElementById("groupEditSelect").value = groupId;
      } else {
        resetGroupFormDefaults(true);
        showMessage("groupMessageBox", "تمت إضافة المجموعة بنجاح ✅", "green");
      }
    } catch (error) { console.error("Error saving group:", error); showMessage("groupMessageBox", "صار خطأ أثناء حفظ المجموعة", "red"); }
  });
}

async function loadSectionsForGroupEditStore() {
  const store = document.getElementById("groupEditStoreId");
  const section = document.getElementById("groupEditSectionId");
  const group = document.getElementById("groupEditSelect");
  const form = document.getElementById("groupForm");
  const empty = document.getElementById("groupEditEmpty");
  if (!store || !section || !group) return;
  const storeId = store.value.trim();
  if (form) form.classList.add("hidden");
  if (empty) empty.classList.remove("hidden");
  group.innerHTML = `<option value="">اختر قسم أولاً</option>`;
  section.innerHTML = `<option value="">${storeId ? "جاري تحميل الأقسام..." : "اختر متجر أولاً"}</option>`;
  if (!storeId) return;
  try {
    const snap = await db.collection("stores").doc(storeId).collection("sections").get();
    const items = [];
    snap.forEach(function (doc) { const d=doc.data()||{}; items.push({id:doc.id,title:d.title||d.name||doc.id,active:d.active!==false,order:Number(d.order||999999)}); });
    items.sort(function(a,b){return a.order-b.order;});
    section.innerHTML = `<option value="">اختر القسم</option>` + items.map(function(s){return `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title)}${s.active?"":" — موقوف"}</option>`;}).join("");
  } catch(error) { console.error("Error loading group edit sections:", error); section.innerHTML = `<option value="">تعذر تحميل الأقسام</option>`; }
}

async function loadGroupsForGroupEditSection() {
  const storeId = document.getElementById("groupEditStoreId") ? document.getElementById("groupEditStoreId").value.trim() : "";
  const sectionId = document.getElementById("groupEditSectionId") ? document.getElementById("groupEditSectionId").value.trim() : "";
  const select = document.getElementById("groupEditSelect");
  const form = document.getElementById("groupForm");
  const empty = document.getElementById("groupEditEmpty");
  if (!select) return;
  if (form) form.classList.add("hidden");
  if (empty) empty.classList.remove("hidden");
  select.innerHTML = `<option value="">${sectionId ? "جاري تحميل المجموعات..." : "اختر قسم أولاً"}</option>`;
  if (!storeId || !sectionId) return;
  try {
    const snap = await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).collection("groups").get();
    const items=[];
    snap.forEach(function(doc){const d=doc.data()||{};items.push({id:doc.id,title:d.title||d.name||doc.id,active:d.active!==false,order:Number(d.order||999999)});});
    items.sort(function(a,b){return a.order-b.order;});
    select.innerHTML = `<option value="">اختر المجموعة للتعديل</option>` + items.map(function(g){return `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title)}${g.active?"":" — موقوف"}</option>`;}).join("");
  } catch(error){console.error("Error loading group edit list:",error);select.innerHTML=`<option value="">تعذر تحميل المجموعات</option>`;}
}

async function loadSelectedGroupForEdit() {
  const storeId = document.getElementById("groupEditStoreId") ? document.getElementById("groupEditStoreId").value.trim() : "";
  const sectionId = document.getElementById("groupEditSectionId") ? document.getElementById("groupEditSectionId").value.trim() : "";
  const groupId = document.getElementById("groupEditSelect") ? document.getElementById("groupEditSelect").value.trim() : "";
  const form = document.getElementById("groupForm");
  const empty = document.getElementById("groupEditEmpty");
  if (!storeId || !sectionId || !groupId) { if(form)form.classList.add("hidden"); if(empty)empty.classList.remove("hidden"); return; }
  try {
    const doc = await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).collection("groups").doc(groupId).get();
    if (!doc.exists) return;
    const data=doc.data()||{};
    document.getElementById("groupStoreId").value=storeId;
    document.getElementById("groupStoreId").disabled=true;
    await loadSectionsForGroupStore();
    document.getElementById("groupSectionId").value=sectionId;
    document.getElementById("groupSectionId").disabled=true;
    document.getElementById("groupId").value=doc.id;
    document.getElementById("groupTitle").value=data.title||data.name||doc.id;
    document.getElementById("groupTitleEn").value=data.titleEn||data.nameEn||"";
    document.getElementById("groupOrder").value=typeof data.order==="number"?data.order:1;
    document.getElementById("groupActive").checked=data.active!==false;
    if(empty)empty.classList.add("hidden"); if(form)form.classList.remove("hidden");
    await loadGroupsManagerForSection();
    showMessage("groupMessageBox","تم تحميل المجموعة للتعديل ✅","green");
  } catch(error){console.error("Error loading group for edit:",error);showMessage("groupMessageBox","تعذر تحميل المجموعة للتعديل","red");}
}

async function loadGroupsManagerForSection() {
  const storeSelect=document.getElementById("groupStoreId");
  const sectionSelect=document.getElementById("groupSectionId");
  const listBox=document.getElementById("groupsList");
  if(!storeSelect||!sectionSelect||!listBox)return;
  const storeId=storeSelect.value.trim(), sectionId=sectionSelect.value.trim();
  if(!storeId||!sectionId){listBox.innerHTML=renderEmptyState("👉","اختر متجرًا وقسمًا","اختر متجرًا وقسمًا لعرض المجموعات / الموديلات.");return;}
  listBox.innerHTML="جاري تحميل المجموعات...";
  try{
    const snapshot=await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).collection("groups").get();
    if(snapshot.empty){listBox.innerHTML=renderEmptyState("🗂️","لا يوجد مجموعات بعد","أضف مجموعة جديدة لهذا القسم.");return;}
    const groups=[];
    snapshot.forEach(function(doc){const data=doc.data()||{};groups.push({id:doc.id,title:data.title||data.name||doc.id,titleEn:data.titleEn||data.nameEn||"",order:typeof data.order==="number"?data.order:999999,active:data.active!==false,updatedAt:formatUserDate(data.updatedAt)});});
    groups.sort(function(a,b){return a.order-b.order;});
    listBox.innerHTML=groups.map(function(group){return `<div class="section-row-card ${group.active?"":"inactive"}"><div><b>${escapeHtml(group.title)}</b><p>${escapeHtml(group.id)} ${group.titleEn?"- "+escapeHtml(group.titleEn):""}</p><small>الترتيب: ${group.order}${group.updatedAt?" | آخر تحديث: "+escapeHtml(group.updatedAt):""}</small></div><div class="section-actions"><span class="status-pill ${group.active?"active":"off"}">${group.active?"مفعل":"موقوف"}</span><button type="button" onclick="editGroupFromList('${escapeAttr(storeId)}','${escapeAttr(sectionId)}','${escapeAttr(group.id)}')">تعديل</button><button type="button" onclick="toggleGroupActive('${escapeAttr(storeId)}','${escapeAttr(sectionId)}','${escapeAttr(group.id)}', ${group.active?"false":"true"})">${group.active?"إيقاف":"تفعيل"}</button></div></div>`;}).join("");
  }catch(error){console.error("Error loading groups manager:",error);listBox.innerHTML=renderErrorState("تعذّر تحميل المجموعات","جرّب تحديث الصفحة.");}
}

async function editGroupFromList(storeId, sectionId, groupId) {
  setGroupMode("edit");
  const editStore=document.getElementById("groupEditStoreId"); if(editStore)editStore.value=storeId;
  await loadSectionsForGroupEditStore();
  const editSection=document.getElementById("groupEditSectionId"); if(editSection)editSection.value=sectionId;
  await loadGroupsForGroupEditSection();
  const editSelect=document.getElementById("groupEditSelect"); if(editSelect)editSelect.value=groupId;
  await loadSelectedGroupForEdit();
}

async function toggleGroupActive(storeId, sectionId, groupId, active) {
  try{
    await db.collection("stores").doc(storeId).collection("sections").doc(sectionId).collection("groups").doc(groupId).set({active:active,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
    await loadGroupsManagerForSection();
    await loadGroupsForSelectedSection();
    if(currentGroupMode==="edit")await loadGroupsForGroupEditSection();
  }catch(error){console.error("Error toggling group:",error);showMessage("groupMessageBox","تعذر تعديل حالة المجموعة","red");}
}

/* =========================
   BANNERS / SLIDER — ADD / MANAGE
========================= */

function setBannerMode(mode) {
  currentBannerMode = mode === "manage" ? "manage" : "add";
  const addPanel = document.getElementById("bannerAddPanel");
  const managePanel = document.getElementById("bannerManagePanel");
  const addBtn = document.getElementById("bannerAddModeBtn");
  const manageBtn = document.getElementById("bannerManageModeBtn");

  if (addPanel) addPanel.classList.toggle("hidden", currentBannerMode !== "add");
  if (managePanel) managePanel.classList.toggle("hidden", currentBannerMode !== "manage");
  if (addBtn) addBtn.classList.toggle("active", currentBannerMode === "add");
  if (manageBtn) manageBtn.classList.toggle("active", currentBannerMode === "manage");

  if (currentBannerMode === "manage") {
    cancelBannerEdit(false);
    loadBannersForAdmin();
  }
}

function setupBannerForm() {
  const form = document.getElementById("bannerForm");
  if (!form || form.dataset.ready === "1") return;
  form.dataset.ready = "1";

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    await saveBannerFromForm();
  });

  const storeSelect = document.getElementById("bannerStoreId");
  if (storeSelect && storeSelect.dataset.bannerReady !== "1") {
    storeSelect.dataset.bannerReady = "1";
    storeSelect.addEventListener("change", async function () {
      if (!currentEditingBannerId) await refreshBannerOrder();
      const store = getStoreById(storeSelect.value.trim());
      const whatsapp = document.getElementById("bannerWhatsapp");
      if (whatsapp && !whatsapp.value.trim() && store && store.whatsapp) {
        whatsapp.placeholder = `رقم المتجر الحالي: ${store.whatsapp}`;
      } else if (whatsapp) {
        whatsapp.placeholder = "اتركه فارغًا لاستخدام رقم المتجر";
      }
    });
  }

  refreshBannerOrder();
}

function setupBannerImageUpload() {
  const input = document.getElementById("bannerImageFile");
  if (!input || input.dataset.ready === "1") return;
  input.dataset.ready = "1";

  input.addEventListener("change", async function () {
    const file = input.files && input.files[0] ? input.files[0] : null;
    if (!file) return;
    if (!String(file.type || "").startsWith("image/")) {
      showMessage("bannerMessageBox", "الملف المختار ليس صورة", "red");
      input.value = "";
      return;
    }

    const box = document.getElementById("bannerImagePreviewBox");
    const preview = document.getElementById("bannerImagePreview");
    const original = document.getElementById("bannerImageOriginalSize");
    const compressed = document.getElementById("bannerImageCompressedSize");
    if (box) box.classList.remove("hidden");
    if (original) original.textContent = formatFileSize(file.size);
    setBannerImageStatus("جاري ضغط الصورة...", "#555");

    try {
      const result = await compressImageToTarget(file, 120 * 1024);
      compressedBannerImageBlob = result.blob;
      compressedBannerImageExtension = result.extension;
      if (preview) preview.src = URL.createObjectURL(result.blob);
      if (compressed) compressed.textContent = formatFileSize(result.blob.size);
      setBannerImageStatus("الصورة جاهزة للرفع ✅", "green");
    } catch (error) {
      console.error("Error compressing banner image:", error);
      compressedBannerImageBlob = file;
      compressedBannerImageExtension = getImageExtension(file.type);
      if (preview) preview.src = URL.createObjectURL(file);
      if (compressed) compressed.textContent = "—";
      setBannerImageStatus("تعذر الضغط، سيتم رفع الصورة الأصلية", "orange");
    }
  });
}

function setBannerImageStatus(text, color) {
  const el = document.getElementById("bannerImageUploadStatus");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#333";
}

function resetBannerImageState(clearInput, keepExistingPreview) {
  compressedBannerImageBlob = null;
  compressedBannerImageExtension = "webp";
  const input = document.getElementById("bannerImageFile");
  const box = document.getElementById("bannerImagePreviewBox");
  const preview = document.getElementById("bannerImagePreview");
  const original = document.getElementById("bannerImageOriginalSize");
  const compressed = document.getElementById("bannerImageCompressedSize");
  if (clearInput && input) input.value = "";
  if (!keepExistingPreview) {
    if (box) box.classList.add("hidden");
    if (preview) preview.removeAttribute("src");
  }
  if (original) original.textContent = "—";
  if (compressed) compressed.textContent = "—";
  setBannerImageStatus("", "");
}

async function uploadBannerImageToFirebase(bannerId) {
  if (!compressedBannerImageBlob) return { url: "", path: "" };
  if (!firebase.storage) throw new Error("Firebase Storage SDK غير محمّل");

  const storagePath = `banners/${cleanId(bannerId)}/main.${compressedBannerImageExtension}`;
  const ref = firebase.storage().ref().child(storagePath);
  await ref.put(compressedBannerImageBlob, {
    contentType: compressedBannerImageBlob.type || "image/webp",
    customMetadata: { bannerId: bannerId || "" }
  });
  return { url: await ref.getDownloadURL(), path: storagePath };
}

function setBannerOrderStatus(text, color) {
  const el = document.getElementById("bannerOrderStatus");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#666";
}

async function getNextBannerOrder() {
  const input = document.getElementById("bannerOrder");
  setBannerOrderStatus("جاري حساب ترتيب السلايدر التالي...", "#555");
  try {
    const snapshot = await db.collection("banners").get();
    let maxOrder = 0;
    snapshot.forEach(function (doc) {
      const n = Number((doc.data() || {}).order);
      if (Number.isFinite(n) && n > maxOrder) maxOrder = n;
    });
    const next = Math.max(1, maxOrder + 1);
    if (input) input.value = String(next);
    setBannerOrderStatus(`الترتيب التالي تلقائيًا: ${next}`, "green");
    return next;
  } catch (error) {
    console.error("Error calculating banner order:", error);
    if (input) input.value = "1";
    setBannerOrderStatus("تعذر حساب الترتيب تلقائيًا.", "red");
    return 1;
  }
}

async function refreshBannerOrder() {
  if (currentEditingBannerId) return Number(document.getElementById("bannerOrder")?.value || 1);
  return await getNextBannerOrder();
}

async function saveBannerFromForm() {
  const storeId = document.getElementById("bannerStoreId")?.value.trim() || "";
  const store = getStoreById(storeId) || adminAllStores.find(function (s) { return s.id === storeId; });
  const title = document.getElementById("bannerTitle")?.value.trim() || "";
  const titleEn = document.getElementById("bannerTitleEn")?.value.trim() || "";
  const description = document.getElementById("bannerDescription")?.value.trim() || "";
  const descriptionEn = document.getElementById("bannerDescriptionEn")?.value.trim() || "";
  const message = document.getElementById("bannerMessage")?.value.trim() || "";
  const messageEn = document.getElementById("bannerMessageEn")?.value.trim() || "";
  const buttonText = document.getElementById("bannerButtonText")?.value.trim() || "تسوّق";
  const buttonTextEn = document.getElementById("bannerButtonTextEn")?.value.trim() || "Shop Now";
  const rawWhatsapp = document.getElementById("bannerWhatsapp")?.value.trim() || "";
  const active = !!document.getElementById("bannerActive")?.checked;

  if (!storeId || !store || !title) {
    showMessage("bannerMessageBox", "اختر المتجر واكتب عنوان السلايدر", "red");
    return;
  }
  if (!currentEditingBannerId && !compressedBannerImageBlob) {
    showMessage("bannerMessageBox", "اختر صورة السلايدر من الجهاز", "red");
    return;
  }

  const isEditing = !!currentEditingBannerId;
  let order = Number(document.getElementById("bannerOrder")?.value || 1);
  if (!isEditing) order = await getNextBannerOrder();
  const bannerId = isEditing ? currentEditingBannerId : createProductDocId(storeId, title, order);
  let imageUrl = currentEditingBannerImageUrl || "";
  let storageImagePath = currentEditingBannerStoragePath || "";

  try {
    if (compressedBannerImageBlob) {
      setBannerImageStatus("جاري رفع الصورة إلى Firebase...", "#555");
      const uploaded = await uploadBannerImageToFirebase(bannerId);
      imageUrl = uploaded.url;
      storageImagePath = uploaded.path;
    }

    const data = {
      active,
      title,
      titleEn,
      description,
      descriptionEn,
      message,
      messageEn,
      imageUrl,
      image: imageUrl,
      storageImagePath,
      buttonText,
      buttonTextEn,
      whatsapp: rawWhatsapp || store.whatsapp || "",
      order,
      storeId,
      storeName: store.title,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!isEditing) data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    await db.collection("banners").doc(bannerId).set(data, { merge: true });

    showMessage("bannerMessageBox", isEditing ? "تم تعديل السلايدر بنجاح ✅" : "تم حفظ السلايدر بنجاح ✅", "green");
    resetBannerForm();
    await loadBannersForAdmin(true);
    if (isEditing) setBannerMode("manage");
  } catch (error) {
    console.error("Error saving banner:", error);
    showMessage("bannerMessageBox", "صار خطأ أثناء حفظ السلايدر", "red");
  }
}

function resetBannerForm() {
  const form = document.getElementById("bannerForm");
  if (form) form.reset();
  currentEditingBannerId = "";
  currentEditingBannerImageUrl = "";
  currentEditingBannerStoragePath = "";
  resetBannerImageState(true, false);

  const heading = document.getElementById("bannerFormHeading");
  const hint = document.getElementById("bannerFormHint");
  const submit = document.getElementById("bannerSubmitBtn");
  const cancel = document.getElementById("bannerCancelEditBtn");
  if (heading) heading.textContent = "إضافة سلايدر جديد";
  if (hint) hint.textContent = "اختر المتجر وأدخل بيانات الإعلان، والصورة تُرفع من الجهاز وتُضغط تلقائيًا.";
  if (submit) submit.textContent = "حفظ السلايدر";
  if (cancel) cancel.classList.add("hidden");

  const buttonText = document.getElementById("bannerButtonText");
  const buttonTextEn = document.getElementById("bannerButtonTextEn");
  const active = document.getElementById("bannerActive");
  if (buttonText) buttonText.value = "تسوّق";
  if (buttonTextEn) buttonTextEn.value = "Shop Now";
  if (active) active.checked = true;
  refreshBannerOrder();
}

function cancelBannerEdit(clearMessage) {
  if (!currentEditingBannerId) return;
  resetBannerForm();
  if (clearMessage !== false) showMessage("bannerMessageBox", "تم إلغاء التعديل", "#555");
}

function populateBannerStoreFilter() {
  const select = document.getElementById("bannerStoreFilter");
  if (!select) return;
  const current = select.value;
  const map = new Map();
  adminAllStores.forEach(function (store) { map.set(store.id, store.title); });
  adminBannersCache.forEach(function (item) {
    if (item.storeId && !map.has(item.storeId)) map.set(item.storeId, item.storeName || item.storeId);
  });
  select.innerHTML = '<option value="">كل المتاجر</option>' + Array.from(map.entries()).map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");
  if (Array.from(select.options).some(function (o) { return o.value === current; })) select.value = current;
}

async function loadBannersForAdmin(forceReload) {
  const list = document.getElementById("bannersAdminList");
  if (!list) return;
  if (!forceReload && adminBannersCache.length) {
    populateBannerStoreFilter();
    applyBannerFilters();
    return;
  }

  list.innerHTML = `<div class="loading-line">جاري تحميل السلايدر...</div>`;
  try {
    const snapshot = await db.collection("banners").get();
    adminBannersCache = snapshot.docs.map(function (doc) {
      const data = doc.data() || {};
      const storeId = String(data.storeId || "").trim();
      const store = adminAllStores.find(function (s) { return s.id === storeId; });
      return {
        id: doc.id,
        storeId,
        storeName: data.storeName || (store ? store.title : storeId),
        data
      };
    });
    populateBannerStoreFilter();
    bannersCurrentPage = 1;
    applyBannerFilters();
  } catch (error) {
    console.error("Error loading banners:", error);
    list.innerHTML = renderErrorState("تعذّر تحميل السلايدر", "جرّب تحديث الصفحة.");
  }
}

function updateBannerSummary(filteredCount) {
  const total = adminBannersCache.length;
  const active = adminBannersCache.filter(function (item) { return item.data.active !== false; }).length;
  const hidden = total - active;
  const values = {
    bannersTotalCount: total,
    bannersActiveCount: active,
    bannersHiddenCount: hidden,
    bannersFilteredCount: typeof filteredCount === "number" ? filteredCount : total
  };
  Object.keys(values).forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(values[id]);
  });
}

function applyBannerFilters(resetPage) {
  const q = String(document.getElementById("bannerSearchInput")?.value || "").trim().toLowerCase();
  const storeId = document.getElementById("bannerStoreFilter")?.value || "";
  const status = document.getElementById("bannerStatusFilter")?.value || "";
  const sort = document.getElementById("bannerSortFilter")?.value || "order";
  if (resetPage !== false) bannersCurrentPage = 1;

  adminBannersFiltered = adminBannersCache.filter(function (item) {
    const data = item.data || {};
    const active = data.active !== false;
    if (storeId && item.storeId !== storeId) return false;
    if (status === "active" && !active) return false;
    if (status === "hidden" && active) return false;
    if (q) {
      const haystack = [data.title, data.titleEn, data.description, data.descriptionEn, data.message, item.storeName, item.storeId, item.id].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  adminBannersFiltered.sort(function (a, b) {
    if (sort === "newest") {
      const at = a.data.createdAt && a.data.createdAt.toMillis ? a.data.createdAt.toMillis() : 0;
      const bt = b.data.createdAt && b.data.createdAt.toMillis ? b.data.createdAt.toMillis() : 0;
      return bt - at;
    }
    if (sort === "title") return String(a.data.title || a.id).localeCompare(String(b.data.title || b.id), "ar");
    if (sort === "store") return String(a.storeName || a.storeId).localeCompare(String(b.storeName || b.storeId), "ar");
    return Number(a.data.order || 999999) - Number(b.data.order || 999999);
  });

  updateBannerSummary(adminBannersFiltered.length);
  renderBannersForAdmin(adminBannersFiltered);
}

function renderBannersForAdmin(items) {
  const list = document.getElementById("bannersAdminList");
  if (!list) return;
  if (!items.length) {
    list.innerHTML = renderEmptyState("🖼️", "لا يوجد سلايدر مطابق", "غيّر البحث أو الفلاتر، أو أضف سلايدر جديدًا.");
    renderBannersPagination(0);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(items.length / bannersPageSize));
  bannersCurrentPage = Math.min(Math.max(1, bannersCurrentPage), totalPages);
  const start = (bannersCurrentPage - 1) * bannersPageSize;
  const pageItems = items.slice(start, start + bannersPageSize);

  list.innerHTML = pageItems.map(function (item) {
    const data = item.data || {};
    const active = data.active !== false;
    const image = String(data.imageUrl || data.image || "").trim();
    const id = escapeAttr(item.id);
    return `
      <div class="admin-offer-item ${active ? "" : "inactive"}">
        <div class="admin-offer-thumb">${image ? `<img src="${escapeHtml(image)}" alt="">` : `<span>🖼️</span>`}</div>
        <div class="admin-offer-info">
          <h4>${escapeHtml(data.title || item.id)}</h4>
          <p>المتجر: ${escapeHtml(item.storeName || item.storeId || "بدون متجر")}</p>
          <p>الترتيب: ${escapeHtml(String(data.order || 1))} · الزر: ${escapeHtml(data.buttonText || "تسوّق")}</p>
          <p>${escapeHtml(data.description || "بدون وصف")}</p>
          <small>banners/${escapeHtml(item.id)}</small>
        </div>
        <div class="admin-offer-actions offer-actions-4">
          <span class="status-pill ${active ? "active" : "off"}">${active ? "مفعل" : "مخفي"}</span>
          <button type="button" class="soft-btn mini-btn" onclick="editBannerFromAdmin('${id}')">تعديل</button>
          <button type="button" class="soft-btn mini-btn" onclick="toggleBannerActive('${id}', ${active ? "false" : "true"})">${active ? "إخفاء" : "تفعيل"}</button>
          <button type="button" class="danger-btn mini-btn" onclick="deleteBannerFromAdmin('${id}')">حذف</button>
        </div>
      </div>`;
  }).join("");
  renderBannersPagination(items.length);
}

function renderBannersPagination(totalItems) {
  const box = document.getElementById("bannersPagination");
  if (!box) return;
  const pages = Math.ceil(totalItems / bannersPageSize);
  if (pages <= 1) { box.innerHTML = ""; return; }
  box.innerHTML = `
    <button type="button" class="soft-btn" ${bannersCurrentPage <= 1 ? "disabled" : ""} onclick="changeBannersPage(-1)">السابق</button>
    <span>صفحة ${bannersCurrentPage} من ${pages}</span>
    <button type="button" class="soft-btn" ${bannersCurrentPage >= pages ? "disabled" : ""} onclick="changeBannersPage(1)">التالي</button>`;
}

function changeBannersPage(delta) {
  const pages = Math.max(1, Math.ceil(adminBannersFiltered.length / bannersPageSize));
  bannersCurrentPage = Math.min(pages, Math.max(1, bannersCurrentPage + delta));
  renderBannersForAdmin(adminBannersFiltered);
  document.getElementById("bannersAdminList")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function editBannerFromAdmin(id) {
  if (!id) return;
  try {
    let item = adminBannersCache.find(function (x) { return x.id === id; });
    if (!item) {
      const doc = await db.collection("banners").doc(id).get();
      if (!doc.exists) throw new Error("السلايدر غير موجود");
      const data = doc.data() || {};
      item = { id: doc.id, storeId: data.storeId || "", storeName: data.storeName || "", data };
    }

    const data = item.data || {};
    currentEditingBannerId = item.id;
    currentEditingBannerImageUrl = String(data.imageUrl || data.image || "").trim();
    currentEditingBannerStoragePath = String(data.storageImagePath || "").trim();
    setBannerMode("add");

    const storeSelect = document.getElementById("bannerStoreId");
    if (storeSelect && item.storeId && !Array.from(storeSelect.options).some(function (o) { return o.value === item.storeId; })) {
      const option = document.createElement("option");
      option.value = item.storeId;
      option.textContent = item.storeName || item.storeId;
      storeSelect.appendChild(option);
    }
    if (storeSelect) storeSelect.value = item.storeId || "";

    document.getElementById("bannerTitle").value = data.title || "";
    document.getElementById("bannerTitleEn").value = data.titleEn || "";
    document.getElementById("bannerDescription").value = data.description || "";
    document.getElementById("bannerDescriptionEn").value = data.descriptionEn || "";
    document.getElementById("bannerMessage").value = data.message || "";
    document.getElementById("bannerMessageEn").value = data.messageEn || "";
    document.getElementById("bannerButtonText").value = data.buttonText || "تسوّق";
    document.getElementById("bannerButtonTextEn").value = data.buttonTextEn || "Shop Now";
    document.getElementById("bannerWhatsapp").value = data.whatsapp || "";
    document.getElementById("bannerOrder").value = typeof data.order === "number" ? data.order : 1;
    document.getElementById("bannerActive").checked = data.active !== false;
    setBannerOrderStatus("أنت تعدّل سلايدر موجودًا — سيتم الحفاظ على ترتيبه الحالي.", "#555");

    const heading = document.getElementById("bannerFormHeading");
    const hint = document.getElementById("bannerFormHint");
    const submit = document.getElementById("bannerSubmitBtn");
    const cancel = document.getElementById("bannerCancelEditBtn");
    if (heading) heading.textContent = "تعديل السلايدر";
    if (hint) hint.textContent = "سيتم تعديل نفس إعلان السلايدر بدون إنشاء نسخة جديدة.";
    if (submit) submit.textContent = "حفظ التعديلات";
    if (cancel) cancel.classList.remove("hidden");

    resetBannerImageState(true, !!currentEditingBannerImageUrl);
    if (currentEditingBannerImageUrl) {
      const box = document.getElementById("bannerImagePreviewBox");
      const preview = document.getElementById("bannerImagePreview");
      if (box) box.classList.remove("hidden");
      if (preview) preview.src = currentEditingBannerImageUrl;
      setBannerImageStatus("الصورة الحالية — اختر صورة جديدة فقط إذا بدك تستبدلها.", "#555");
    }

    showMessage("bannerMessageBox", "تم تحميل السلايدر للتعديل ✅", "green");
    document.getElementById("bannerTab")?.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    console.error("Error loading banner for edit:", error);
    showMessage("bannerManagerMessage", "تعذر تحميل السلايدر للتعديل", "red");
  }
}

async function toggleBannerActive(id, active) {
  if (!id) return;
  try {
    await db.collection("banners").doc(id).set({
      active,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    const item = adminBannersCache.find(function (x) { return x.id === id; });
    if (item) item.data.active = active;
    applyBannerFilters(false);
    showMessage("bannerManagerMessage", active ? "تم تفعيل السلايدر ✅" : "تم إخفاء السلايدر ✅", "green");
  } catch (error) {
    console.error("Error toggling banner:", error);
    showMessage("bannerManagerMessage", "صار خطأ أثناء تعديل حالة السلايدر", "red");
  }
}

async function deleteBannerFromAdmin(id) {
  if (!id) return;
  if (!confirm("أكيد بدك تحذف هذا السلايدر نهائيًا؟")) return;
  try {
    const item = adminBannersCache.find(function (x) { return x.id === id; });
    await db.collection("banners").doc(id).delete();
    const storagePath = item && item.data ? String(item.data.storageImagePath || "").trim() : "";
    if (storagePath && firebase.storage) {
      try { await firebase.storage().ref().child(storagePath).delete(); } catch (storageError) { console.warn("Banner image cleanup skipped:", storageError); }
    }
    adminBannersCache = adminBannersCache.filter(function (x) { return x.id !== id; });
    applyBannerFilters(false);
    showMessage("bannerManagerMessage", "تم حذف السلايدر نهائيًا ✅", "green");
  } catch (error) {
    console.error("Error deleting banner:", error);
    showMessage("bannerManagerMessage", "صار خطأ أثناء حذف السلايدر", "red");
  }
}

/* =========================
   NOTIFICATION OFFER LINK
========================= */

function isOfferForNotification(data, pathText) {
  if (!data || data.active === false) return false;

  const type = String(data.type || "").toLowerCase().trim();
  const main = String(data.mainCategory || "").toLowerCase().trim();
  const category = String(data.category || "").toLowerCase().trim();
  const section = String(data.section || "").toLowerCase().trim();
  const sectionId = String(data.sectionId || "").toLowerCase().trim();
  const title = String(data.title || data.name || "").toLowerCase().trim();
  const path = String(pathText || "").toLowerCase().trim();

  return type === "offer" ||
    type === "offers" ||
    main === "offer" ||
    main === "offers" ||
    category === "offer" ||
    category === "offers" ||
    section === "offer" ||
    section === "offers" ||
    sectionId === "offer" ||
    sectionId === "offers" ||
    type.includes("offer") ||
    main.includes("offer") ||
    category.includes("offer") ||
    section.includes("offer") ||
    sectionId.includes("offer") ||
    title.includes("عرض") ||
    path.includes("/offers/") ||
    path.includes("/offer/") ||
    path.includes("section/offer") ||
    path.includes("sections/offers");
}

function notificationOfferTitle(data, docId) {
  return String(data.title || data.name || data.titleAr || data.nameAr || docId || "عرض").trim();
}

function notificationOfferImage(data) {
  const images = Array.isArray(data.images) ? data.images : [];
  return String(data.imageUrl || data.image || data.photo || images[0] || "").trim();
}

function notificationOfferPrice(data) {
  const price = String(data.price || data.oldPrice || "").trim();
  const currency = String(data.currency || "").trim();
  return price ? `${price}${currency && !price.includes(currency) ? " " + currency : ""}` : "";
}


async function loadNotificationSectionsForSelectedStore() {
  const sectionSelect = document.getElementById("notificationSectionId");
  const storeSelect = document.getElementById("notificationStoreId");
  if (!sectionSelect) return;

  const storeId = storeSelect ? storeSelect.value.trim() : "";
  sectionSelect.innerHTML = `<option value="">كل الأقسام / بدون تحديد قسم</option>`;

  if (!storeId) return;

  try {
    const sectionsSnapshot = await db.collection("stores").doc(storeId).collection("sections").get();
    const sections = [];

    sectionsSnapshot.forEach(function (doc) {
      const data = doc.data() || {};
      if (data.active === false) return;
      sections.push({
        id: doc.id,
        title: data.title || data.name || data.sectionTitle || doc.id,
        order: Number(data.order || 9999)
      });
    });

    sections.sort(function (a, b) {
      return a.order - b.order;
    });

    sections.forEach(function (section) {
      const option = document.createElement("option");
      option.value = section.id;
      option.textContent = section.title + " - " + section.id;
      sectionSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Error loading notification sections:", error);
    sectionSelect.innerHTML = `<option value="">تعذر تحميل الأقسام - سيتم تحميل كل المنتجات</option>`;
  }
}

function getProductStoreIdFromPath(path) {
  const parts = String(path || "").split("/");
  const index = parts.indexOf("stores");
  if (index >= 0 && parts[index + 1]) return parts[index + 1];
  return "";
}

function getProductSectionIdFromPath(path) {
  const parts = String(path || "").split("/");
  const index = parts.indexOf("sections");
  if (index >= 0 && parts[index + 1]) return parts[index + 1];
  return "";
}

function addNotificationOfferOption(select, doc, data, storeId, storeName, allowAnyProduct) {
  if (!select || !data || data.active === false) return;
  if (!allowAnyProduct && !isOfferForNotification(data, doc.ref.path)) return;

  const title = notificationOfferTitle(data, doc.id);
  if (!title || title === "null") return;

  const exists = Array.from(select.options).some(function (option) {
    return option.value === doc.ref.path;
  });
  if (exists) return;

  const price = notificationOfferPrice(data);
  const imageUrl = notificationOfferImage(data);
  const option = document.createElement("option");

  option.value = doc.ref.path;
  option.textContent = `${title}${price ? " - " + price : ""}${storeName ? " - " + storeName : ""}`;
  option.dataset.offerId = doc.id;
  option.dataset.productId = doc.id;
  option.dataset.productPath = doc.ref.path;
  option.dataset.offerPath = doc.ref.path;
  option.dataset.offerTitle = title;
  option.dataset.offerPrice = price;
  option.dataset.imageUrl = imageUrl;
  option.dataset.storeId = storeId || String(data.storeId || data.mainCategory || "");
  option.dataset.storeName = storeName || String(data.storeName || "");

  select.appendChild(option);
}

async function loadNotificationOffersForSelectedStore() {
  const select = document.getElementById("notificationOfferPath");
  if (!select) return;

  const storeSelect = document.getElementById("notificationStoreId");
  const sectionSelect = document.getElementById("notificationSectionId");
  const selectedStoreId = storeSelect ? storeSelect.value.trim() : "";
  const selectedSectionId = sectionSelect ? sectionSelect.value.trim() : "";

  select.innerHTML = `<option value="">جاري تحميل المنتجات...</option>`;

  try {
    select.innerHTML = `<option value="">بدون ربط بعرض محدد</option>`;

    let addedCount = 0;

    function addCountedOption(doc, data, storeId, storeName, allowAnyProduct) {
      const before = select.options.length;
      addNotificationOfferOption(select, doc, data, storeId, storeName, allowAnyProduct);
      if (select.options.length > before) addedCount += 1;
    }

    // الطريقة الأقوى: نقرأ كل collections اسمها products أينما كانت داخل Firebase،
    // ثم نفلتر حسب المتجر والقسم من المسار نفسه. هذا يحل مشكلة الأقسام والمجموعات الداخلية.
    let allProductsSnapshot;
    try {
      allProductsSnapshot = await db.collectionGroup("products").get();
      console.log("[DEBUG loadNotificationOffersForSelectedStore] collectionGroup(products) نجح ✅ — عدد المستندات:", allProductsSnapshot.size);
      if (allProductsSnapshot.size > 0) {
        console.log("[DEBUG loadNotificationOffersForSelectedStore] مسار أول مستند:", allProductsSnapshot.docs[0].ref.path);
      }
    } catch (queryError) {
      console.error("[DEBUG loadNotificationOffersForSelectedStore] collectionGroup(products) فشل ❌");
      console.error("[DEBUG loadNotificationOffersForSelectedStore] error.code:", queryError.code);
      console.error("[DEBUG loadNotificationOffersForSelectedStore] error.message:", queryError.message);
      console.error("[DEBUG loadNotificationOffersForSelectedStore] الخطأ كامل:", queryError);
      throw queryError;
    }

    allProductsSnapshot.forEach(function (doc) {
      const data = doc.data() || {};
      const path = doc.ref.path;
      const pathStoreId = getProductStoreIdFromPath(path);
      const pathSectionId = getProductSectionIdFromPath(path);
      const dataStoreId = String(data.storeId || data.mainCategory || "").trim();
      const productStoreId = pathStoreId || dataStoreId;

      if (selectedStoreId && productStoreId !== selectedStoreId) return;
      if (selectedSectionId && pathSectionId !== selectedSectionId && String(data.sectionId || "").trim() !== selectedSectionId) return;

      const store = productStoreId ? getStoreById(productStoreId) : null;
      const storeName = store ? store.title : String(data.storeName || productStoreId || "");

      // أول تحميل: نفضل العروض فقط، إذا ما لقينا منرجع نعرض الكل تحت.
      addCountedOption(doc, data, productStoreId, storeName, false);
    });

    // احتياطي: إذا ما لقى عروض، نعرض كل المنتجات النشطة حتى تقدر تربط أي منتج بالإشعار.
    if (addedCount === 0) {
      allProductsSnapshot.forEach(function (doc) {
        const data = doc.data() || {};
        const path = doc.ref.path;
        const pathStoreId = getProductStoreIdFromPath(path);
        const pathSectionId = getProductSectionIdFromPath(path);
        const dataStoreId = String(data.storeId || data.mainCategory || "").trim();
        const productStoreId = pathStoreId || dataStoreId;

        if (selectedStoreId && productStoreId !== selectedStoreId) return;
        if (selectedSectionId && pathSectionId !== selectedSectionId && String(data.sectionId || "").trim() !== selectedSectionId) return;

        const store = productStoreId ? getStoreById(productStoreId) : null;
        const storeName = store ? store.title : String(data.storeName || productStoreId || "");
        addCountedOption(doc, data, productStoreId, storeName, true);
      });

      if (addedCount > 0) {
        select.options[0].textContent = "اختر المنتج / العرض المرتبط بالإشعار";
      }
    }

    // احتياطي قديم: products القديمة إذا في شي بعدها موجود فيها.
    if (addedCount === 0) {
      const legacySnapshot = await db.collection("products").get();
      legacySnapshot.forEach(function (doc) {
        const data = doc.data() || {};
        const productStoreId = String(data.storeId || data.mainCategory || "").trim();
        if (selectedStoreId && productStoreId !== selectedStoreId) return;
        addCountedOption(doc, data, productStoreId, data.storeName || productStoreId, true);
      });
    }

    if (addedCount === 0) {
      select.innerHTML = `<option value="">ما في منتجات ظاهرة - جرّب بدون اختيار قسم أو تأكد أن المنتجات Active</option>`;
    } else {
      console.log("Notification linked products loaded:", addedCount);
    }
  } catch (error) {
    console.error("Error loading offers/products for notification:", error);
    console.error("[DEBUG loadNotificationOffersForSelectedStore] error.code:", error.code);
    console.error("[DEBUG loadNotificationOffersForSelectedStore] error.message:", error.message);
    select.innerHTML = `<option value="">تعذر تحميل المنتجات - افتح Console لمعرفة الخطأ</option>`;
  }
}

function fillNotificationFromSelectedOffer() {
  const select = document.getElementById("notificationOfferPath");
  if (!select || !select.value) return;

  const option = select.options[select.selectedIndex];
  const titleInput = document.getElementById("notificationTitle");
  const bodyInput = document.getElementById("notificationBody");
  const imageInput = document.getElementById("notificationImageUrl");
  const storeSelect = document.getElementById("notificationStoreId");

  const offerTitle = option.dataset.offerTitle || "";
  const offerPrice = option.dataset.offerPrice || "";
  const imageUrl = option.dataset.imageUrl || "";
  const storeId = option.dataset.storeId || "";

  if (storeSelect && storeId) {
    storeSelect.value = storeId;
  }

  if (titleInput && !titleInput.value.trim() && offerTitle) {
    titleInput.value = `عرض جديد: ${offerTitle}`;
  }

  if (bodyInput && !bodyInput.value.trim()) {
    bodyInput.value = offerPrice
      ? `اضغط لمشاهدة العرض بسعر ${offerPrice}`
      : "اضغط لمشاهدة العرض والتفاصيل";
  }

  if (imageInput && !imageInput.value.trim() && imageUrl) {
    imageInput.value = imageUrl;
  }
}

function getSelectedNotificationOfferData() {
  const select = document.getElementById("notificationOfferPath");
  if (!select || !select.value) {
    return {
      productPath: "",
      offerPath: "",
      productId: "",
      offerId: "",
      offerTitle: "",
      offerPrice: ""
    };
  }

  const option = select.options[select.selectedIndex];
  return {
    productPath: option.dataset.productPath || select.value,
    offerPath: option.dataset.offerPath || select.value,
    productId: option.dataset.productId || "",
    offerId: option.dataset.offerId || "",
    offerTitle: option.dataset.offerTitle || "",
    offerPrice: option.dataset.offerPrice || ""
  };
}

async function markLinkedProductAsOffer(selectedOffer, notificationRefId) {
  if (!selectedOffer || !selectedOffer.productPath) return false;

  const productRef = db.doc(selectedOffer.productPath);

  await productRef.set({
    // هذه الحقول تجعل نفس المنتج يظهر ضمن قسم العروض بدون إنشاء نسخة مكررة.
    type: "offer",
    isOffer: true,
    showInOffers: true,
    offerActive: true,
    notificationOffer: true,
    linkedNotificationId: notificationRefId || "",
    offerPath: selectedOffer.offerPath || selectedOffer.productPath || "",
    productPath: selectedOffer.productPath || "",
    offerTitle: selectedOffer.offerTitle || "",
    offerPrice: selectedOffer.offerPrice || "",
    offerUpdatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true });

  return true;
}

/* =========================
   NOTIFICATIONS MANAGER V33
========================= */

function setNotificationMode(mode) {
  currentNotificationMode = mode === "manage" ? "manage" : "add";

  const addBtn = document.getElementById("notificationAddModeBtn");
  const manageBtn = document.getElementById("notificationManageModeBtn");
  const addPanel = document.getElementById("notificationAddPanel");
  const managePanel = document.getElementById("notificationManagePanel");

  if (addBtn) addBtn.classList.toggle("active", currentNotificationMode === "add");
  if (manageBtn) manageBtn.classList.toggle("active", currentNotificationMode === "manage");
  if (addPanel) addPanel.classList.toggle("hidden", currentNotificationMode !== "add");
  if (managePanel) managePanel.classList.toggle("hidden", currentNotificationMode !== "manage");

  if (currentNotificationMode === "manage") loadNotificationsForAdmin();
}

function notificationPushLabel(status) {
  if (status === "sent") return "تم الإرسال";
  if (status === "failed") return "فشل Push";
  return "قيد الإرسال";
}

function notificationPushClass(status) {
  if (status === "sent") return "active";
  if (status === "failed") return "cancelled";
  return "pending";
}

function setNotificationManagerMessage(text, type) {
  const box = document.getElementById("notificationManagerMessage");
  if (!box) return;
  box.textContent = text || "";
  box.className = "all-products-manager-message" + (type ? " " + type : "");
}

async function loadNotificationsForAdmin() {
  const list = document.getElementById("notificationManagerList");
  if (!list) return;
  list.innerHTML = `<div class="loading-line">جاري تحميل الإشعارات...</div>`;

  try {
    const snapshot = await db.collection("notifications").orderBy("createdAt", "desc").get();
    adminNotificationsCache = snapshot.docs.map(function (doc) {
      const data = doc.data() || {};
      return {
        id: doc.id,
        title: String(data.title || "إشعار بدون عنوان"),
        body: String(data.body || data.message || ""),
        storeId: String(data.storeId || ""),
        storeName: String(data.storeName || ""),
        pushStatus: String(data.pushStatus || "pending").toLowerCase(),
        active: data.active !== false,
        imageUrl: String(data.imageUrl || data.image || ""),
        createdAt: data.createdAt,
        productPath: String(data.productPath || data.offerPath || "")
      };
    });

    fillNotificationManagerStoreFilter();
    applyNotificationManagerFilters();
  } catch (error) {
    console.error("Error loading notifications manager:", error);
    list.innerHTML = renderErrorState("تعذّر تحميل الإشعارات", "جرّب تحديث الصفحة.");
  }
}

function fillNotificationManagerStoreFilter() {
  const select = document.getElementById("notificationManageStoreFilter");
  if (!select) return;
  const current = select.value;
  const map = new Map();
  adminNotificationsCache.forEach(function (item) {
    if (!item.storeId && !item.storeName) return;
    const key = item.storeId || item.storeName;
    map.set(key, item.storeName || item.storeId);
  });
  select.innerHTML = `<option value="">كل المتاجر</option>` + Array.from(map.entries()).map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");
  if (Array.from(select.options).some(function (o) { return o.value === current; })) select.value = current;
}

function applyNotificationManagerFilters() {
  const list = document.getElementById("notificationManagerList");
  if (!list) return;
  const search = String(document.getElementById("notificationManageSearch")?.value || "").trim().toLowerCase();
  const storeFilter = String(document.getElementById("notificationManageStoreFilter")?.value || "");
  const statusFilter = String(document.getElementById("notificationManageStatusFilter")?.value || "");

  const sent = adminNotificationsCache.filter(function (i) { return i.pushStatus === "sent"; }).length;
  const failed = adminNotificationsCache.filter(function (i) { return i.pushStatus === "failed"; }).length;
  const pending = adminNotificationsCache.length - sent - failed;
  const setText = function (id, value) { const el = document.getElementById(id); if (el) el.textContent = String(value); };
  setText("notificationManageTotal", adminNotificationsCache.length);
  setText("notificationManageSent", sent);
  setText("notificationManageFailed", failed);
  setText("notificationManagePending", pending);

  const filtered = adminNotificationsCache.filter(function (item) {
    const haystack = [item.title, item.body, item.storeName, item.storeId, item.id].join(" ").toLowerCase();
    if (search && !haystack.includes(search)) return false;
    if (storeFilter && item.storeId !== storeFilter && item.storeName !== storeFilter) return false;
    if (statusFilter && item.pushStatus !== statusFilter) return false;
    return true;
  });

  if (!filtered.length) {
    list.innerHTML = renderEmptyState("🔔", "لا توجد نتائج", "غيّر البحث أو الفلاتر لعرض إشعارات أخرى.");
    return;
  }

  list.innerHTML = filtered.map(function (item) {
    const status = item.pushStatus === "sent" || item.pushStatus === "failed" ? item.pushStatus : "pending";
    const image = item.imageUrl;
    return `
      <div class="admin-offer-item ${item.active ? "" : "inactive"}">
        <div class="admin-offer-thumb">${image ? `<img src="${escapeHtml(image)}" alt="">` : `<span>🔔</span>`}</div>
        <div class="admin-offer-info">
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(item.body || "بدون نص")}</p>
          <p>المتجر: ${escapeHtml(item.storeName || item.storeId || "إشعار عام")}</p>
          <p>التاريخ: ${escapeHtml(formatUserDate(item.createdAt) || "غير متوفر")}</p>
          ${item.productPath ? `<small>${escapeHtml(item.productPath)}</small>` : ""}
        </div>
        <div class="admin-offer-actions">
          <span class="status-pill ${notificationPushClass(status)}">${notificationPushLabel(status)}</span>
          <button class="soft-btn mini-btn" type="button" onclick="toggleNotificationActive('${escapeAttr(item.id)}', ${item.active ? "false" : "true"})">${item.active ? "إخفاء" : "تفعيل"}</button>
          <button class="danger-btn mini-btn" type="button" onclick="deleteNotificationFromAdmin('${escapeAttr(item.id)}')">حذف</button>
        </div>
      </div>`;
  }).join("");
}

function clearNotificationManagerFilters() {
  const search = document.getElementById("notificationManageSearch");
  const store = document.getElementById("notificationManageStoreFilter");
  const status = document.getElementById("notificationManageStatusFilter");
  if (search) search.value = "";
  if (store) store.value = "";
  if (status) status.value = "";
  applyNotificationManagerFilters();
}

async function toggleNotificationActive(id, active) {
  try {
    await db.collection("notifications").doc(id).set({ active: active, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    setNotificationManagerMessage(active ? "تم تفعيل الإشعار ✅" : "تم إخفاء الإشعار ✅", "success");
    await loadNotificationsForAdmin();
  } catch (error) {
    console.error("Error toggling notification:", error);
    setNotificationManagerMessage("تعذر تعديل حالة الإشعار.", "error");
  }
}

async function deleteNotificationFromAdmin(id) {
  if (!confirm("أكيد بدك تحذف هذا الإشعار نهائيًا؟")) return;
  try {
    await db.collection("notifications").doc(id).delete();
    setNotificationManagerMessage("تم حذف الإشعار ✅", "success");
    await loadNotificationsForAdmin();
  } catch (error) {
    console.error("Error deleting notification:", error);
    setNotificationManagerMessage("تعذر حذف الإشعار.", "error");
  }
}

/* =========================
   ADD NOTIFICATION
========================= */

function setupNotificationForm() {
  const form = document.getElementById("notificationForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const title = document.getElementById("notificationTitle").value.trim();
    const body = document.getElementById("notificationBody").value.trim();
    const titleEn = document.getElementById("notificationTitleEn").value.trim();
    const bodyEn = document.getElementById("notificationBodyEn").value.trim();
    const imageUrl = document.getElementById("notificationImageUrl")
      ? document.getElementById("notificationImageUrl").value.trim()
      : "";
    const storeId = document.getElementById("notificationStoreId")
      ? document.getElementById("notificationStoreId").value.trim()
      : "";
    const store = storeId ? getStoreById(storeId) : null;
    const storeName = store ? store.title : "";
    const selectedOffer = getSelectedNotificationOfferData();

    if (!title || !body) {
      showMessage("notificationMessage", "عبّي عنوان ونص الإشعار", "red");
      return;
    }

    showMessage("notificationMessage", "جاري حفظ وإرسال الإشعار...", "#555");

    const notificationData = {
      title: title,
      titleEn: titleEn,
      body: body,
      bodyEn: bodyEn,
      message: body,
      imageUrl: imageUrl,
      image: imageUrl,
      read: false,
      active: true,
      type: "offer",
      storeId: storeId,
      storeName: storeName,
      targetType: selectedOffer.productPath ? "offer" : "notifications",
      productPath: selectedOffer.productPath,
      offerPath: selectedOffer.offerPath,
      productId: selectedOffer.productId,
      offerId: selectedOffer.offerId,
      offerTitle: selectedOffer.offerTitle,
      offerPrice: selectedOffer.offerPrice,
      source: "admin_v2",
      pushStatus: "pending",
      pushMessage: "جاري الإرسال",
      data: {
        type: "offer",
        imageUrl: imageUrl,
        storeId: storeId,
        storeName: storeName,
        targetType: selectedOffer.productPath ? "offer" : "notifications",
        productPath: selectedOffer.productPath,
        offerPath: selectedOffer.offerPath,
        productId: selectedOffer.productId,
        offerId: selectedOffer.offerId,
        offerTitle: selectedOffer.offerTitle,
        offerPrice: selectedOffer.offerPrice
      },
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      const notificationRef = await db.collection("notifications").add(notificationData);

      console.log("Notification saved:", notificationRef.id);

      let productMarkedAsOffer = false;
      try {
        productMarkedAsOffer = await markLinkedProductAsOffer(selectedOffer, notificationRef.id);
        if (productMarkedAsOffer) {
          await notificationRef.update({
            offerAddedToProducts: true,
            offerAddedMessage: "تم تفعيل المنتج ضمن العروض",
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          console.log("Linked product marked as offer:", selectedOffer.productPath);
        }
      } catch (offerError) {
        console.error("Error marking linked product as offer:", offerError);
        await notificationRef.update({
          offerAddedToProducts: false,
          offerAddedMessage: offerError && offerError.message ? offerError.message : String(offerError),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }

      try {
        if (!firebase.functions) {
          throw new Error("Firebase Functions SDK is not loaded");
        }

        const functions = firebase.app().functions("us-central1");
        const sendNotificationToAll = functions.httpsCallable("sendNotificationToAll");

        console.log("Calling sendNotificationToAll...");

        const result = await sendNotificationToAll({
          title: title,
          body: body,
          imageUrl: imageUrl || "",
          notificationId: notificationRef.id,
          storeId: storeId || "",
          type: selectedOffer.productPath ? "offer" : "notifications",
          targetType: selectedOffer.productPath ? "offer" : "notifications",
          productPath: selectedOffer.productPath || "",
          offerPath: selectedOffer.offerPath || "",
          productId: selectedOffer.productId || "",
          offerId: selectedOffer.offerId || "",
          offerTitle: selectedOffer.offerTitle || "",
          offerPrice: selectedOffer.offerPrice || ""
        });

        console.log("Push result:", result);

        await notificationRef.update({
          pushStatus: "sent",
          pushMessage: "تم إرسال Push بنجاح",
          pushResult: result && result.data ? result.data : null,
          pushedAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        showMessage(
          "notificationMessage",
          productMarkedAsOffer
            ? "تم حفظ الإشعار وإرساله Push وإضافة المنتج إلى العروض ✅"
            : "تم حفظ الإشعار وإرساله Push لكل المستخدمين ✅",
          "green"
        );
      } catch (pushError) {
        console.error("Error sending push notification:", pushError);

        await notificationRef.update({
          pushStatus: "failed",
          pushMessage: pushError && pushError.message ? pushError.message : String(pushError),
          pushedAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        showMessage(
          "notificationMessage",
          "تم حفظ الإشعار داخل التطبيق، لكن فشل إرسال Push ⚠️ افتح document وشوف pushMessage",
          "orange"
        );
      }

      form.reset();
    } catch (error) {
      console.error("Error adding notification:", error);
      showMessage("notificationMessage", "صار خطأ أثناء حفظ الإشعار", "red");
    }
  });
}



/* =========================
   STATS / ANALYTICS
========================= */


function getCurrentAdminUidForStats() {
  try {
    if (typeof auth !== "undefined" && auth.currentUser) {
      return String(auth.currentUser.uid || "").trim();
    }
  } catch (error) {}
  return "";
}

function isInternalAnalyticsEvent(event) {
  try {
    const currentAdminUid = getCurrentAdminUidForStats();
    const eventUserId = String(event.userId || event.uid || "").trim();

    if (currentAdminUid && eventUserId && currentAdminUid === eventUserId) {
      return true;
    }

    const source = String(event.source || "").toLowerCase().trim();
    const page = String(event.page || "").toLowerCase();
    const url = String(event.url || "").toLowerCase();
    const referrer = String(event.referrer || "").toLowerCase();
    const visitorId = String(event.visitorId || "").toLowerCase();

    if (source === "admin" || source === "admin_v2") return true;

    if (
      page.includes("admin") ||
      page.includes("login") ||
      url.includes("admin") ||
      url.includes("admin-v2") ||
      url.includes("login") ||
      url.includes("localhost") ||
      url.includes("127.0.0.1") ||
      referrer.includes("admin") ||
      visitorId.includes("admin")
    ) {
      return true;
    }

    return false;
  } catch (error) {
    return false;
  }
}

async function deleteCollectionInBatches(collectionName, limitSize) {
  let totalDeleted = 0;
  let hasMore = true;
  const batchLimit = limitSize || 400;

  while (hasMore) {
    const snapshot = await db.collection(collectionName).limit(batchLimit).get();

    if (snapshot.empty) {
      hasMore = false;
      break;
    }

    const batch = db.batch();

    snapshot.forEach(function (doc) {
      batch.delete(doc.ref);
    });

    await batch.commit();
    totalDeleted += snapshot.size;

    if (snapshot.size < batchLimit) {
      hasMore = false;
    }
  }

  return totalDeleted;
}


/* أجهزة التطبيق: كل تلفون بيفتح التطبيق بيسجّل token بـ fcm_tokens
   مع platform و updatedAt (آخر مرّة فتح). منقرا الكل ومنعدّ هون. */
async function loadAppDeviceStats() {
  const ids = ["statsDevicesTotal", "statsDevicesAndroid", "statsDevicesIos",
    "statsDevicesActive1", "statsDevicesActive7", "statsDevicesActive30"];
  const put = function (id, v) { const el = document.getElementById(id); if (el) el.textContent = v; };
  try {
    const snap = await db.collection("fcm_tokens").get();
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    let android = 0, ios = 0, a1 = 0, a7 = 0, a30 = 0;
    snap.forEach(function (doc) {
      const d = doc.data() || {};
      if (d.platform === "ios") ios++;
      else if (d.platform === "android") android++;
      const t = d.updatedAt && d.updatedAt.toMillis ? d.updatedAt.toMillis()
        : (d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : 0);
      const age = now - t;
      if (t && age <= day) a1++;
      if (t && age <= 7 * day) a7++;
      if (t && age <= 30 * day) a30++;
    });
    put("statsDevicesTotal", snap.size);
    put("statsDevicesAndroid", android);
    put("statsDevicesIos", ios);
    put("statsDevicesActive1", a1);
    put("statsDevicesActive7", a7);
    put("statsDevicesActive30", a30);
  } catch (error) {
    console.error("loadAppDeviceStats:", error);
    ids.forEach(function (id) { put(id, "—"); });
  }
}

async function loadAdminStats() {
  setStatsMessage("جاري تحميل الإحصائيات من Firebase...", "#777");
  loadAppDeviceStats();

  try {
    const [
      storesSnap,
      usersSnap,
      eventsSnap,
      productsSnap,
      notificationsSnap,
      sectionsSnap,
      groupsSnap
    ] = await Promise.all([
      db.collection("categories").get(),
      db.collection("users").get().catch(function () { return { size: 0, forEach: function () {} }; }),
      db.collection("analyticsEvents").get().catch(function () { return { size: 0, forEach: function () {} }; }),
      db.collectionGroup("products").get()
        .then(function (snap) {
          console.log("[DEBUG loadAdminStats] collectionGroup(products) نجح ✅ — عدد المستندات:", snap.size);
          if (snap.size > 0) {
            console.log("[DEBUG loadAdminStats] مسار أول مستند:", snap.docs[0].ref.path);
          }
          return snap;
        })
        .catch(function (error) {
          console.error("[DEBUG loadAdminStats] collectionGroup(products) فشل ❌");
          console.error("[DEBUG loadAdminStats] error.code:", error.code);
          console.error("[DEBUG loadAdminStats] error.message:", error.message);
          console.error("[DEBUG loadAdminStats] الخطأ كامل:", error);
          throw error;
        }),
      db.collection("notifications").get().catch(function () { return { size: 0, docs: [], forEach: function () {} }; }),
      db.collectionGroup("sections").get().catch(function () { return { size: 0, forEach: function () {} }; }),
      db.collectionGroup("groups").get().catch(function () { return { size: 0, forEach: function () {} }; })
    ]);

    const stores = [];
    const contentStats = {};

    storesSnap.forEach(function (doc) {
      const data = doc.data() || {};
      const store = {
        id: doc.id,
        title: data.title || data.name || doc.id,
        name: data.name || data.title || doc.id,
        active: data.active !== false
      };
      stores.push(store);
      contentStats[doc.id] = createEmptyContentStats(doc.id, store.title, store.active);
    });

    sectionsSnap.forEach(function (doc) {
      const storeId = getStoreIdFromPath(doc.ref.path) || String((doc.data() || {}).storeId || "").trim();
      if (!storeId) return;
      ensureContentStats(contentStats, storeId, storeId);
      const data = doc.data() || {};
      contentStats[storeId].sections += 1;
      if (data.active === false) contentStats[storeId].inactiveSections += 1;
    });

    groupsSnap.forEach(function (doc) {
      const storeId = getStoreIdFromPath(doc.ref.path) || String((doc.data() || {}).storeId || "").trim();
      if (!storeId) return;
      ensureContentStats(contentStats, storeId, storeId);
      const data = doc.data() || {};
      contentStats[storeId].groups += 1;
      if (data.active === false) contentStats[storeId].inactiveGroups += 1;
    });

    let activeProducts = 0;
    let inactiveProducts = 0;
    let offersCount = 0;

    productsSnap.forEach(function (doc) {
      const data = doc.data() || {};
      const storeId = getStoreIdFromPath(doc.ref.path) || String(data.storeId || data.mainCategory || "").trim() || "unknown";
      const store = getStoreById(storeId);
      ensureContentStats(contentStats, storeId, store ? store.title : String(data.storeName || storeId));

      contentStats[storeId].products += 1;

      if (data.active === false) {
        inactiveProducts += 1;
        contentStats[storeId].inactiveProducts += 1;
      } else {
        activeProducts += 1;
        contentStats[storeId].activeProducts += 1;
      }

      if (isOfferData(data)) {
        offersCount += 1;
        contentStats[storeId].offers += 1;
      }
    });

    const notificationSummary = buildNotificationSummary(notificationsSnap);

    setStatsNumber("statsStoresCount", stores.length);
    setStatsNumber("statsUsersCount", usersSnap.size || 0);
    setStatsNumber("statsProductsCount", productsSnap.size || 0);
    setStatsNumber("statsActiveProductsCount", activeProducts);
    setStatsNumber("statsInactiveProductsCount", inactiveProducts);
    setStatsNumber("statsOffersCount", offersCount);
    setStatsNumber("statsNotificationsCount", notificationsSnap.size || 0);
    setStatsNumber("statsSectionsCount", sectionsSnap.size || 0);
    setStatsNumber("statsGroupsCount", groupsSnap.size || 0);

    const counts = {};
    const visitors = new Set();
    const productRequests = {};
    const storeVisits = {};
    const storeStats = {};
    const recentEvents = [];

    stores.forEach(function (store) {
      storeStats[store.id] = createEmptyStoreStats(store.id, store.title);
    });

    if (eventsSnap && eventsSnap.forEach) {
      eventsSnap.forEach(function (doc) {
        const event = doc.data() || {};

        // لا نحسب نشاط الأدمن أو صفحات الإدارة ضمن إحصائيات العملاء
        if (isInternalAnalyticsEvent(event)) {
          return;
        }

        const type = getEventType(event);

        counts[type] = (counts[type] || 0) + 1;

        const visitorId = event.visitorId || event.userId || event.uid || "";
        if (visitorId) visitors.add(visitorId);

        const dateObj = getEventDateObject(event);
        const storeId = getEventStoreId(event);
        const storeName = getEventStoreName(event, storeId);

        if (storeId) {
          if (!storeStats[storeId]) {
            storeStats[storeId] = createEmptyStoreStats(storeId, storeName || storeId);
          }
          updateStoreStats(storeStats[storeId], event, type, visitorId, dateObj);
        }

        if (type === "store_click" || type === "store_view") {
          const key = storeName || storeId || "متجر بدون اسم";
          storeVisits[key] = (storeVisits[key] || 0) + 1;
        }

        if (isRequestEvent(event, type)) {
          const productName = event.productTitle || event.productName || event.title || event.productId || "منتج بدون اسم";
          productRequests[productName] = (productRequests[productName] || 0) + 1;
        }

        recentEvents.push({
          type: type,
          label: buildEventLabel(event),
          date: getEventDateText(event),
          dateObj: dateObj
        });
      });
    }

    setStatsNumber("statsEventsCount", eventsSnap.size || 0);
    setStatsNumber("statsUniqueVisitorsCount", visitors.size);
    setStatsNumber("statsSiteVisitsCount", counts.site_visit || counts.home_page_visit || 0);
    setStatsNumber("statsLoginPageVisitsCount", counts.login_page_visit || 0);
    setStatsNumber("statsRegisterSuccessCount", counts.register_success || 0);
    setStatsNumber("statsLoginSuccessCount", counts.login_success || 0);
    setStatsNumber("statsWhatsappOrdersCount", (counts.whatsapp_order_click || 0) + (counts.whatsapp_order || 0));

    renderContentStatsList("contentStatsList", contentStats);
    renderStoreAnalyticsList("storeAnalyticsList", storeStats);
    renderTopList("topProductsList", productRequests, "لا يوجد طلبات أو ضغطات على المنتجات بعد");
    renderTopList("topStoresList", storeVisits, "لا يوجد دخول على المتاجر بعد");
    renderNotificationStats("notificationStatsList", notificationSummary);

    const sortedRecent = recentEvents
      .sort(function (a, b) {
        return (b.dateObj ? b.dateObj.getTime() : 0) - (a.dateObj ? a.dateObj.getTime() : 0);
      })
      .slice(0, 30);

    renderRecentEvents("recentEventsList", sortedRecent);

    setStatsMessage("تم تحديث الإحصائيات بنجاح ✅", "green");
  } catch (error) {
    console.error("Error loading stats:", error);
    console.error("[DEBUG loadAdminStats] error.code:", error.code);
    console.error("[DEBUG loadAdminStats] error.message:", error.message);
    setStatsMessage("صار خطأ أثناء تحميل الإحصائيات. افتح Console وشوف الخطأ.", "red");
  }
}

function getStoreIdFromPath(path) {
  const parts = String(path || "").split("/");
  const index = parts.indexOf("stores");
  if (index >= 0 && parts[index + 1]) return parts[index + 1];
  return "";
}

function createEmptyContentStats(storeId, storeName, active) {
  return {
    storeId: storeId || "",
    storeName: storeName || storeId || "متجر بدون اسم",
    active: active !== false,
    sections: 0,
    inactiveSections: 0,
    groups: 0,
    inactiveGroups: 0,
    products: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    offers: 0
  };
}

function ensureContentStats(contentStats, storeId, storeName) {
  if (!contentStats[storeId]) {
    contentStats[storeId] = createEmptyContentStats(storeId, storeName || storeId, true);
  }
  return contentStats[storeId];
}

function renderContentStatsList(elementId, contentStats) {
  const box = document.getElementById(elementId);
  if (!box) return;

  const stores = Object.values(contentStats || {})
    .sort(function (a, b) {
      return (b.products + b.offers + b.sections + b.groups) - (a.products + a.offers + a.sections + a.groups);
    });

  if (!stores.length) {
    box.innerHTML = renderEmptyState("📊", "لا يوجد محتوى بعد", "أضف متاجر ومنتجات ليظهر ملخصها هنا.");
    return;
  }

  box.innerHTML = stores.map(function (store) {
    return `
      <div class="content-stat-card ${store.active ? "" : "inactive"}">
        <div class="content-stat-head">
          <div>
            <h4>${escapeHtml(store.storeName)}</h4>
            <small>${escapeHtml(store.storeId)}</small>
          </div>
          <span class="status-pill ${store.active ? "active" : "off"}">${store.active ? "مفعل" : "مخفي"}</span>
        </div>

        <div class="content-stat-grid">
          <div><span>الأقسام</span><b>${formatNumber(store.sections)}</b></div>
          <div><span>الموديلات</span><b>${formatNumber(store.groups)}</b></div>
          <div><span>المنتجات</span><b>${formatNumber(store.products)}</b></div>
          <div><span>المفعلة</span><b>${formatNumber(store.activeProducts)}</b></div>
          <div><span>المخفية</span><b>${formatNumber(store.inactiveProducts)}</b></div>
          <div><span>العروض</span><b>${formatNumber(store.offers)}</b></div>
        </div>
      </div>
    `;
  }).join("");
}

function buildNotificationSummary(snapshot) {
  const summary = {
    total: snapshot && typeof snapshot.size === "number" ? snapshot.size : 0,
    sent: 0,
    failed: 0,
    pending: 0,
    linked: 0,
    recent: []
  };

  if (!snapshot || !snapshot.forEach) return summary;

  snapshot.forEach(function (doc) {
    const data = doc.data() || {};
    const status = String(data.pushStatus || "").toLowerCase().trim();

    if (status === "sent") summary.sent += 1;
    else if (status === "failed") summary.failed += 1;
    else if (status === "pending") summary.pending += 1;

    if (data.productPath || data.offerPath || data.productId) summary.linked += 1;

    summary.recent.push({
      title: data.title || data.body || doc.id,
      status: data.pushStatus || "بدون حالة",
      storeName: data.storeName || data.storeId || "عام",
      dateObj: getEventDateObject(data),
      date: getEventDateText(data)
    });
  });

  summary.recent.sort(function (a, b) {
    return (b.dateObj ? b.dateObj.getTime() : 0) - (a.dateObj ? a.dateObj.getTime() : 0);
  });

  summary.recent = summary.recent.slice(0, 8);
  return summary;
}

function renderNotificationStats(elementId, summary) {
  const box = document.getElementById(elementId);
  if (!box) return;

  box.innerHTML = `
    <div class="notification-stats-grid">
      <div><span>الكل</span><b>${formatNumber(summary.total)}</b></div>
      <div><span>Push ناجح</span><b>${formatNumber(summary.sent)}</b></div>
      <div><span>فشل</span><b>${formatNumber(summary.failed)}</b></div>
      <div><span>قيد الإرسال</span><b>${formatNumber(summary.pending)}</b></div>
      <div><span>مرتبطة بمنتج</span><b>${formatNumber(summary.linked)}</b></div>
    </div>
    <div class="recent-notifications-list">
      ${summary.recent.length ? summary.recent.map(function (item) {
        return `
          <div class="activity-row">
            <b>${escapeHtml(item.title)}</b>
            <span>${escapeHtml(item.storeName)} - ${escapeHtml(item.status)} ${item.date ? " - " + escapeHtml(item.date) : ""}</span>
          </div>
        `;
      }).join("") : renderEmptyState("🔔", "لا يوجد إشعارات بعد", "الإشعارات المرسلة رح تظهر هون.")}
    </div>
  `;
}

function createEmptyStoreStats(storeId, storeName) {
  return {
    storeId: storeId || "",
    storeName: storeName || storeId || "متجر بدون اسم",
    visitors: new Set(),
    visits: 0,
    productViews: 0,
    buyClicks: 0,
    orderClicks: 0,
    cartAdds: 0,
    whatsappOrders: 0,
    topProducts: {},
    periods: {
      today: createEmptyPeriodStats("اليوم"),
      week: createEmptyPeriodStats("آخر 7 أيام"),
      month: createEmptyPeriodStats("هذا الشهر"),
      year: createEmptyPeriodStats("هذه السنة")
    },
    lastActivity: null,
    lastActivityLabel: ""
  };
}

function createEmptyPeriodStats(label) {
  return {
    label: label,
    visitors: new Set(),
    visits: 0,
    productViews: 0,
    buyClicks: 0,
    orderClicks: 0,
    cartAdds: 0,
    whatsappOrders: 0,
    topProducts: {}
  };
}

function updateStoreStats(stats, event, type, visitorId, dateObj) {
  updateStoreStatsBucket(stats, event, type, visitorId);

  if (dateObj) {
    if (isToday(dateObj)) updateStoreStatsBucket(stats.periods.today, event, type, visitorId);
    if (isLastDays(dateObj, 7)) updateStoreStatsBucket(stats.periods.week, event, type, visitorId);
    if (isThisMonth(dateObj)) updateStoreStatsBucket(stats.periods.month, event, type, visitorId);
    if (isThisYear(dateObj)) updateStoreStatsBucket(stats.periods.year, event, type, visitorId);
  }

  if (dateObj && (!stats.lastActivity || dateObj > stats.lastActivity)) {
    stats.lastActivity = dateObj;
    stats.lastActivityLabel = buildEventLabel(event);
  }
}

function updateStoreStatsBucket(stats, event, type, visitorId) {
  if (visitorId) stats.visitors.add(visitorId);

  const buttonType = String(event.buttonType || "").toLowerCase();
  const buttonText = String(event.buttonText || event.label || "").toLowerCase();

  if (type === "store_click" || type === "store_view") stats.visits += 1;
  if (type === "product_view" || type === "product_click") stats.productViews += 1;

  if (type === "buy_now" || (type === "product_button_click" && buttonType === "buy") || buttonText.includes("شراء")) {
    stats.buyClicks += 1;
  }

  if (type === "order_now" || (type === "product_button_click" && buttonType === "order") || buttonText.includes("اطلب") || buttonText.includes("طلب")) {
    stats.orderClicks += 1;
  }

  if (type === "add_to_cart" || buttonType === "cart" || buttonText.includes("السلة")) stats.cartAdds += 1;
  if (type === "whatsapp_order_click" || type === "whatsapp_order") stats.whatsappOrders += 1;

  if (isRequestEvent(event, type)) {
    const productName = event.productTitle || event.productName || event.title || event.productId || "منتج بدون اسم";
    stats.topProducts[productName] = (stats.topProducts[productName] || 0) + 1;
  }
}

function renderStoreAnalyticsList(elementId, storeStatsMap) {
  const box = document.getElementById(elementId);
  if (!box) return;

  const stores = Object.values(storeStatsMap || {})
    .sort(function (a, b) {
      return (b.visits + b.productViews + b.buyClicks + b.orderClicks + b.whatsappOrders) -
             (a.visits + a.productViews + a.buyClicks + a.orderClicks + a.whatsappOrders);
    });

  if (!stores.length) {
    box.innerHTML = renderEmptyState("📈", "لا يوجد إحصائيات بعد", "لما يتفاعل الزوار مع المتاجر، رح تظهر هون.");
    return;
  }

  box.innerHTML = stores.map(function (store, index) {
    const topProduct = getTopProductText(store.topProducts);
    const lastActivityDate = store.lastActivity ? store.lastActivity.toLocaleString("ar-LB") : "لا يوجد بعد";
    const totalActions = store.visits + store.productViews + store.buyClicks + store.orderClicks + store.cartAdds + store.whatsappOrders;

    return `
      <details class="store-accordion-card" ${index === 0 ? "open" : ""}>
        <summary class="store-accordion-summary">
          <div class="store-summary-title">
            <strong>${escapeHtml(store.storeName)}</strong>
            <span>${escapeHtml(store.storeId)}</span>
          </div>
          <div class="store-summary-numbers">
            <span><b>${formatNumber(store.visitors.size)}</b> زائر</span>
            <span><b>${formatNumber(store.visits)}</b> دخول</span>
            <span><b>${formatNumber(totalActions)}</b> تفاعل</span>
          </div>
        </summary>

        <div class="store-accordion-body">
          <div class="store-main-row">
            <div class="store-main-stat"><span>زوار المتجر</span><strong>${formatNumber(store.visitors.size)}</strong></div>
            <div class="store-main-stat"><span>دخول المتجر</span><strong>${formatNumber(store.visits)}</strong></div>
            <div class="store-main-stat"><span>فتح المنتجات</span><strong>${formatNumber(store.productViews)}</strong></div>
            <div class="store-main-stat"><span>شراء الآن</span><strong>${formatNumber(store.buyClicks)}</strong></div>
            <div class="store-main-stat"><span>اطلب الآن</span><strong>${formatNumber(store.orderClicks)}</strong></div>
            <div class="store-main-stat"><span>طلبات واتساب</span><strong>${formatNumber(store.whatsappOrders)}</strong></div>
          </div>

          <div class="period-tabs-grid">
            ${renderPeriodCard("اليوم", store.periods.today)}
            ${renderPeriodCard("آخر 7 أيام", store.periods.week)}
            ${renderPeriodCard("هذا الشهر", store.periods.month)}
            ${renderPeriodCard("هذه السنة", store.periods.year)}
          </div>

          <div class="store-clean-footer">
            <div><b>أكثر منتج طلبًا:</b> <span>${escapeHtml(topProduct)}</span></div>
            <div><b>آخر نشاط:</b> <span>${escapeHtml(store.lastActivityLabel || "لا يوجد بعد")}</span></div>
            <div><b>تاريخ آخر نشاط:</b> <span>${escapeHtml(lastActivityDate)}</span></div>
          </div>
        </div>
      </details>
    `;
  }).join("");
}

function renderPeriodCard(title, period) {
  return `
    <div class="period-clean-card">
      <h4>${escapeHtml(title)}</h4>
      <div class="period-clean-grid">
        <div><span>زوار</span><b>${formatNumber(period.visitors.size)}</b></div>
        <div><span>دخول</span><b>${formatNumber(period.visits)}</b></div>
        <div><span>منتجات</span><b>${formatNumber(period.productViews)}</b></div>
        <div><span>شراء</span><b>${formatNumber(period.buyClicks)}</b></div>
        <div><span>طلب</span><b>${formatNumber(period.orderClicks)}</b></div>
        <div><span>واتساب</span><b>${formatNumber(period.whatsappOrders)}</b></div>
      </div>
      <p>الأكثر: ${escapeHtml(getTopProductText(period.topProducts))}</p>
    </div>
  `;
}

function getTopProductText(map) {
  const items = Object.entries(map || {}).sort(function (a, b) { return b[1] - a[1]; });
  if (!items.length) return "لا يوجد بعد";
  return `${items[0][0]} (${formatNumber(items[0][1])})`;
}

function isRequestEvent(event, type) {
  const buttonType = String(event.buttonType || "").toLowerCase();
  const buttonText = String(event.buttonText || "").toLowerCase();
  return (
    type === "product_button_click" || type === "buy_now" || type === "order_now" ||
    type === "add_to_cart" || type === "whatsapp_order_click" || type === "whatsapp_order" ||
    buttonType === "buy" || buttonType === "order" || buttonType === "cart" ||
    buttonText.includes("شراء") || buttonText.includes("اطلب") || buttonText.includes("طلب")
  );
}

function getEventType(event) {
  return event.type || event.event || event.eventType || "unknown";
}

function getEventStoreId(event) {
  return event.storeId || event.mainCategory || event.categoryId || "";
}

function getEventStoreName(event, storeId) {
  return event.storeName || event.storeTitle || event.store || storeId || "";
}

function getEventDateObject(event) {
  const value = event.createdAt || event.timestamp || event.date || event.pushedAt || event.updatedAt;
  if (value && value.toDate) return value.toDate();
  if (typeof value === "string") {
    const date = new Date(value);
    if (!isNaN(date.getTime())) return date;
  }
  return null;
}

function isToday(dateObj) {
  if (!dateObj) return false;
  const now = new Date();
  return dateObj.getFullYear() === now.getFullYear() && dateObj.getMonth() === now.getMonth() && dateObj.getDate() === now.getDate();
}

function isLastDays(dateObj, days) {
  if (!dateObj) return false;
  const now = new Date();
  const diff = now.getTime() - dateObj.getTime();
  return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
}

function isThisMonth(dateObj) {
  if (!dateObj) return false;
  const now = new Date();
  return dateObj.getFullYear() === now.getFullYear() && dateObj.getMonth() === now.getMonth();
}

function isThisYear(dateObj) {
  if (!dateObj) return false;
  const now = new Date();
  return dateObj.getFullYear() === now.getFullYear();
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("ar-LB");
}

function setStatsNumber(elementId, value) {
  const elements = document.querySelectorAll("#" + elementId + ', [data-stat="' + elementId + '"]');
  if (!elements || elements.length === 0) return;
  elements.forEach(function (el) { el.textContent = formatNumber(value); });
}

function setStatsMessage(text, color) {
  const el = document.getElementById("statsMessage");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color || "#333";
}

function renderTopList(elementId, dataMap, emptyText) {
  const box = document.getElementById(elementId);
  if (!box) return;
  const items = Object.entries(dataMap || {}).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
  if (!items.length) {
    box.innerHTML = renderEmptyState("📉", emptyText);
    return;
  }
  box.innerHTML = items.map(function (item) {
    return `<div class="rank-row"><span>${escapeHtml(item[0])}</span><strong>${formatNumber(item[1])}</strong></div>`;
  }).join("");
}

function renderRecentEvents(elementId, events) {
  const box = document.getElementById(elementId);
  if (!box) return;
  if (!events || !events.length) {
    box.innerHTML = renderEmptyState("🕒", "لا يوجد نشاطات بعد", "آخر تفاعلات الزوار والطلبات رح تظهر هون.");
    return;
  }
  box.innerHTML = events.map(function (event) {
    return `<div class="activity-row"><b>${escapeHtml(event.label)}</b><span>${escapeHtml(event.date || "")}</span></div>`;
  }).join("");
}

function buildEventLabel(event) {
  const type = getEventType(event);
  const labels = {
    site_visit: "دخول للموقع",
    home_page_visit: "رجوع للرئيسية",
    login_page_visit: "دخول لصفحة التسجيل",
    guest_click: "ضغط تصفح كزائر",
    login_success: "تسجيل دخول ناجح",
    register_success: "إنشاء حساب جديد",
    logout: "تسجيل خروج",
    store_click: "دخول متجر",
    store_view: "مشاهدة متجر",
    stores_page_visit: "دخول صفحة المتاجر",
    offers_page_visit: "دخول صفحة العروض",
    store_section_click: "ضغط على قسم داخل متجر",
    product_view: "فتح منتج",
    product_click: "ضغط على منتج",
    product_button_click: "ضغط زر المنتج",
    buy_now: "ضغط شراء الآن",
    order_now: "ضغط اطلب الآن",
    add_to_cart: "إضافة للسلة",
    whatsapp_order_click: "ضغط طلب واتساب",
    whatsapp_order: "طلب واتساب",
    support_whatsapp_click: "ضغط واتساب الدعم",
    help_whatsapp_click: "ضغط واتساب المساعدة",
    facebook_click: "ضغط صفحة الفيسبوك",
    whatsapp_group_click: "ضغط غروب الواتساب"
  };
  let label = labels[type] || type;
  if (event.productTitle || event.productName) label += " - " + (event.productTitle || event.productName);
  else if (event.storeName || event.storeTitle || event.storeId) label += " - " + (event.storeName || event.storeTitle || event.storeId);
  return label;
}

function getEventDateText(event) {
  const dateObj = getEventDateObject(event);
  return dateObj ? dateObj.toLocaleString("ar-LB") : "";
}


async function deleteAnalyticsEventsLog() {
  const firstConfirm = confirm(`هل تريد حذف سجل الإحصائيات والنشاطات؟

سيتم حذف:
- analyticsEvents
- analytics_clicks

لن يتم حذف المنتجات أو المتاجر أو المستخدمين أو الإشعارات.`);

  if (!firstConfirm) return;

  const secondConfirm = confirm(`تأكيد نهائي: حذف كل الإحصائيات نهائيًا؟

بعد الحذف ستصبح أرقام الزيارات والطلبات والتفاعل صفر حتى تتسجل نشاطات جديدة.`);

  if (!secondConfirm) return;

  setStatsMessage("جاري حذف كل سجلات الإحصائيات...", "#b91c1c");

  try {
    const deletedEvents = await deleteCollectionInBatches("analyticsEvents", 400);
    const deletedClicks = await deleteCollectionInBatches("analytics_clicks", 400);

    setStatsMessage(
      "تم حذف الإحصائيات بنجاح ✅ analyticsEvents: " +
        formatNumber(deletedEvents) +
        " | analytics_clicks: " +
        formatNumber(deletedClicks),
      "green"
    );

    await loadAdminStats();
  } catch (error) {
    console.error("Error deleting analytics log:", error);
    setStatsMessage("صار خطأ أثناء حذف الإحصائيات. تأكد من صلاحيات Firestore.", "red");
  }
}

/* =========================
   ORDERS V33
========================= */

function orderStatusLabel(status) {
  if (status === "confirmed") return "مؤكد";
  if (status === "cancelled") return "ملغي";
  return "قيد الانتظار";
}

async function loadOrdersForAdmin() {
  const ordersList = document.getElementById("ordersList");
  if (!ordersList) return;
  ordersList.innerHTML = "جاري تحميل الطلبات...";

  try {
    const snapshot = await db.collection("orders").orderBy("createdAt", "desc").get();
    adminOrdersCache = snapshot.docs.map(function (doc) {
      const order = doc.data() || {};
      const rawStatus = String(order.status || "pending").trim().toLowerCase();
      return {
        id: doc.id,
        data: order,
        storeId: String(order.storeId || ""),
        storeName: String(order.storeName || order.storeId || "بدون متجر"),
        customerName: String(order.customerName || order.userName || order.name || ""),
        phone: String(order.phone || order.customerPhone || order.whatsapp || ""),
        status: ["pending", "confirmed", "cancelled"].includes(rawStatus) ? rawStatus : "pending"
      };
    });
    fillOrdersStoreFilter();
    applyOrdersFilters();
  } catch (error) {
    console.error("Error loading orders:", error);
    ordersList.innerHTML = renderErrorState("تعذّر تحميل الطلبات", "جرّب تحديث الصفحة.");
  }
}

function fillOrdersStoreFilter() {
  const select = document.getElementById("ordersStoreFilter");
  if (!select) return;
  const current = select.value;
  const map = new Map();
  adminOrdersCache.forEach(function (item) { map.set(item.storeId || item.storeName, item.storeName); });
  select.innerHTML = `<option value="">كل المتاجر</option>` + Array.from(map.entries()).map(function (entry) {
    return `<option value="${escapeHtml(entry[0])}">${escapeHtml(entry[1])}</option>`;
  }).join("");
  if (Array.from(select.options).some(function (o) { return o.value === current; })) select.value = current;
}

function applyOrdersFilters() {
  const list = document.getElementById("ordersList");
  if (!list) return;
  const search = String(document.getElementById("ordersSearch")?.value || "").trim().toLowerCase();
  const statusFilter = String(document.getElementById("ordersStatusFilter")?.value || "");
  const storeFilter = String(document.getElementById("ordersStoreFilter")?.value || "");

  const counts = { pending: 0, confirmed: 0, cancelled: 0 };
  adminOrdersCache.forEach(function (item) { counts[item.status] += 1; });
  const setText = function (id, value) { const el = document.getElementById(id); if (el) el.textContent = String(value); };
  setText("ordersCount", adminOrdersCache.length);
  setText("ordersPendingCount", counts.pending);
  setText("ordersConfirmedCount", counts.confirmed);
  setText("ordersCancelledCount", counts.cancelled);

  const filtered = adminOrdersCache.filter(function (item) {
    const haystack = [item.id, item.storeId, item.storeName, item.customerName, item.phone].join(" ").toLowerCase();
    if (search && !haystack.includes(search)) return false;
    if (statusFilter && item.status !== statusFilter) return false;
    if (storeFilter && item.storeId !== storeFilter && item.storeName !== storeFilter) return false;
    return true;
  });

  const resultCount = document.getElementById("ordersFilteredCount");
  if (resultCount) resultCount.textContent = `النتائج: ${filtered.length} من ${adminOrdersCache.length}`;

  if (!filtered.length) {
    list.innerHTML = renderEmptyState("🧾", "لا توجد طلبات مطابقة", "غيّر البحث أو الفلاتر لعرض طلبات أخرى.");
    return;
  }

  list.innerHTML = filtered.map(function (item) {
    const order = item.data || {};
    const itemsCount = Array.isArray(order.items) ? order.items.length : 0;
    const total = order.totalAmount != null ? order.totalAmount : (order.total != null ? order.total : 0);
    const currency = order.currency || "";
    const dateText = formatUserDate(order.createdAt);
    return `
      <div class="order-card">
        <div class="order-card-header">
          <div>
            <h3>${escapeHtml(item.storeName)}</h3>
            ${item.customerName ? `<p class="manager-secondary-line">${escapeHtml(item.customerName)}${item.phone ? " · " + escapeHtml(item.phone) : ""}</p>` : ""}
          </div>
          <span>${escapeHtml(dateText || "غير متوفر")}</span>
        </div>
        <div class="order-card-body">
          <span><strong>${itemsCount}</strong> منتج</span>
          <span><strong>${escapeHtml(String(total))}</strong> ${escapeHtml(currency)}</span>
          <span class="order-id-line">#${escapeHtml(item.id)}</span>
        </div>
        <div class="order-card-footer">
          <span class="status-pill ${item.status}">${orderStatusLabel(item.status)}</span>
          <select onchange="updateOrderStatus('${escapeAttr(item.id)}', this.value)">
            <option value="pending" ${item.status === "pending" ? "selected" : ""}>قيد الانتظار</option>
            <option value="confirmed" ${item.status === "confirmed" ? "selected" : ""}>تأكيد</option>
            <option value="cancelled" ${item.status === "cancelled" ? "selected" : ""}>إلغاء</option>
          </select>
        </div>
      </div>`;
  }).join("");
}

function clearOrdersFilters() {
  const search = document.getElementById("ordersSearch");
  const status = document.getElementById("ordersStatusFilter");
  const store = document.getElementById("ordersStoreFilter");
  if (search) search.value = "";
  if (status) status.value = "";
  if (store) store.value = "";
  applyOrdersFilters();
}

async function updateOrderStatus(orderId, status) {
  if (!orderId) return;
  try {
    await db.collection("orders").doc(orderId).update({ status: status, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    await loadOrdersForAdmin();
  } catch (error) {
    console.error("Error updating order status:", error);
    alert("صار خطأ أثناء تعديل حالة الطلب");
  }
}

/* =========================
   USERS V33
========================= */

async function loadUsersForAdmin() {
  const usersList = document.getElementById("usersList");
  if (!usersList) return;
  usersList.innerHTML = "جاري تحميل المشتركين...";

  try {
    const snapshot = await db.collection("users").orderBy("createdAt", "desc").get();
    adminUsersCache = snapshot.docs.map(function (doc) {
      const user = doc.data() || {};
      return { id: doc.id, data: user, name: String(user.name || "بدون اسم"), email: String(user.email || ""), phone: String(user.phone || ""), role: String(user.role || "user").toLowerCase() };
    });
    applyUsersFilters();
  } catch (error) {
    console.error("Error loading users:", error);
    usersList.innerHTML = renderErrorState("تعذّر تحميل المشتركين", "جرّب تحديث الصفحة.");
  }
}

function applyUsersFilters() {
  const list = document.getElementById("usersList");
  if (!list) return;
  const search = String(document.getElementById("usersSearch")?.value || "").trim().toLowerCase();
  const roleFilter = String(document.getElementById("usersRoleFilter")?.value || "");

  const adminCount = adminUsersCache.filter(function (u) { return u.role === "admin"; }).length;
  const normalCount = adminUsersCache.length - adminCount;
  const setText = function (id, value) { const el = document.getElementById(id); if (el) el.textContent = String(value); };
  setText("usersCount", adminUsersCache.length);
  setText("usersNormalCount", normalCount);
  setText("usersAdminCount", adminCount);

  const filtered = adminUsersCache.filter(function (item) {
    const haystack = [item.name, item.email, item.phone, item.id].join(" ").toLowerCase();
    if (search && !haystack.includes(search)) return false;
    if (roleFilter && item.role !== roleFilter) return false;
    return true;
  });
  setText("usersFilteredCount", filtered.length);

  if (!filtered.length) {
    list.innerHTML = renderEmptyState("👥", "لا توجد حسابات مطابقة", "غيّر البحث أو فلتر الدور.");
    return;
  }

  list.innerHTML = filtered.map(function (item) {
    const user = item.data || {};
    const createdAtText = formatUserDate(user.createdAt);
    const lastLoginAtText = formatUserDate(user.lastLoginAt);
    const updatedAtText = formatUserDate(user.updatedAt);
    return `
      <div class="user-card unified-user-card">
        <div class="user-card-head">
          <div>
            <h3>${escapeHtml(item.name)}</h3>
            <p>${escapeHtml(item.email || "بدون إيميل")}</p>
          </div>
          <span class="status-pill ${item.role === "admin" ? "active" : "pending"}">${item.role === "admin" ? "مدير" : "مستخدم"}</span>
        </div>
        ${item.phone ? `<p><strong>الهاتف:</strong> ${escapeHtml(item.phone)}</p>` : ""}
        <div class="user-date-box">
          <p><strong>تاريخ التسجيل:</strong> ${escapeHtml(createdAtText || "غير متوفر")}</p>
          <p><strong>آخر تسجيل دخول:</strong> ${escapeHtml(lastLoginAtText || "غير متوفر بعد")}</p>
          <p><strong>آخر تحديث:</strong> ${escapeHtml(updatedAtText || "غير متوفر")}</p>
        </div>
      </div>`;
  }).join("");
}

function clearUsersFilters() {
  const search = document.getElementById("usersSearch");
  const role = document.getElementById("usersRoleFilter");
  if (search) search.value = "";
  if (role) role.value = "";
  applyUsersFilters();
}

function formatUserDate(value) {
  if (value && value.toDate) {
    return value.toDate().toLocaleString("ar-LB");
  }

  if (typeof value === "string") {
    return value;
  }

  return "";
}

/* =========================
   HELPERS
========================= */

function renderEmptyState(icon, title, text) {
  return `
    <div class="empty-state">
      <div class="empty-state-icon">${icon}</div>
      <div class="empty-state-title">${escapeHtml(title)}</div>
      ${text ? `<div class="empty-state-text">${escapeHtml(text)}</div>` : ""}
    </div>
  `;
}

function renderErrorState(title, text) {
  return `
    <div class="empty-state error">
      <div class="empty-state-icon">⚠️</div>
      <div class="empty-state-title">${escapeHtml(title)}</div>
      ${text ? `<div class="empty-state-text">${escapeHtml(text)}</div>` : ""}
    </div>
  `;
}

function showMessage(elementId, text, color) {
  const box = document.getElementById(elementId);
  if (!box) return;

  box.textContent = text;
  box.style.color = color || "#333";

  setTimeout(function () {
    box.textContent = "";
  }, 4000);
}

function cleanId(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^\w\u0600-\u06FF-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function createProductDocId(storeId, title, order) {
  const cleanStore = cleanId(storeId);
  const cleanTitle = cleanId(title);
  const cleanOrder = String(order || 1).padStart(3, "0");

  return `${cleanStore}_${cleanOrder}_${cleanTitle}`;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* =========================
   ADMIN V2 UI
========================= */

function toggleSystemSidebar() {
  const sidebar = document.getElementById("systemSidebar");
  if (!sidebar) return;
  sidebar.classList.toggle("open");
}

function closeSystemSidebar() {
  const sidebar = document.getElementById("systemSidebar");
  if (sidebar) sidebar.classList.remove("open");
}

// عالشاشات الضيقة (تلفون أو نافذة صغيرة): القائمة بتتسكّر لحالها أول ما تختار قسم،
// حتى ما تضل فوق الصفحة وتغطي المحتوى.
document.addEventListener("click", function (e) {
  if (window.innerWidth > 900) return;
  if (e.target.closest("#systemSidebar .tab-btn")) closeSystemSidebar();
});

document.addEventListener("click", function (e) {
  const sidebar = document.getElementById("systemSidebar");
  if (!sidebar) return;

  const clickedInsideSidebar = sidebar.contains(e.target);
  const clickedMenuButton = e.target.closest(".mobile-menu-btn");

  if (!clickedInsideSidebar && !clickedMenuButton && window.innerWidth <= 900) {
    sidebar.classList.remove("open");
  }
});
