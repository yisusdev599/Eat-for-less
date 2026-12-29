/* ============================================================
   Eat For Less — language switcher (English default ⇄ Spanish)
   The HTML is authored in English. This script swaps text nodes
   and translatable attributes to Spanish when needed, persists
   the choice in localStorage and exposes window.EFL_I18N for
   dynamic messages (toasts, map popups, zone checker…).
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "efl-lang";
  var DEFAULT_LANG = "en";
  var SUPPORTED = { en: true, es: true };

  /* Dynamic strings (not present in the static HTML) --------------- */
  var MESSAGES = {
    en: {
      "lang.switchTo": "Switch to Spanish",

      "store.fallback": "the store",
      "toast.store": " will be available very soon. Email us and we'll let you know at launch.",

      "share.text": "Eat For Less — Your favorite food, for so much less.",
      "share.copied": "Link copied. Share it with whoever you want.",
      "share.manual": "Copy this page's link to share it.",

      "zone.default": "Starting zone: Gaithersburg, Montgomery Village, Redland, and North Potomac.",
      "zone.tooShort": "Enter your city to check coverage.",
      "zone.ok": "Good news! {name} is inside our delivery zone. Eat For Less arrives at launch.",
      "zone.soonKnown": "{name}: very soon.",
      "zone.soonOutside": "Very soon. We don't reach {name} yet.",
      "zone.soonLink": "Email us",
      "zone.soonAfter": " and we'll add it to the expansion list to let you know as soon as we open.",
      "zone.loading": "Searching for \"{query}\"…",
      "zone.notFound": "We couldn't find that city. Check the spelling or add the state or country, for example \"Madrid, Spain\".",
      "zone.error": "We couldn't look up that city right now. Check your connection and try again.",
      "zone.yourCity": "your city",
      "zone.mailto": "mailto:soporte@eatforless.com?subject=I%20want%20Eat%20For%20Less%20in%20my%20city&body=Hi%2C%20I%20want%20to%20add%20my%20city%20to%20the%20expansion%20list.%0A%0ACity%3A",

      "merch.fallback": "This product",
      "toast.merch": " will be in the first drop. Email us at soporte@eatforless.com and we'll let you know.",

      "map.fallback": "We couldn't load the map right now.<br>Email us at <a class=\"text-underline-lime\" href=\"mailto:soporte@eatforless.com\">soporte@eatforless.com</a> and we'll confirm whether we reach your area.",
      "map.note.hq": "Headquarters",
      "map.note.active": "Active delivery",
      "map.note.soon": "Very soon",
      "map.note.inside": "Inside the zone",
      "map.soonTitle": "{name} (very soon)",
      "map.zoomIn": "Zoom in",
      "map.zoomOut": "Zoom out"
    },
    es: {
      "lang.switchTo": "Cambiar a inglés",

      "store.fallback": "la tienda",
      "toast.store": " estará disponible muy pronto. Escríbenos y te avisamos al lanzar.",

      "share.text": "Eat For Less — Tu comida favorita, por mucho menos.",
      "share.copied": "Enlace copiado. Compártelo con quien quieras.",
      "share.manual": "Copia el enlace de esta página para compartirla.",

      "zone.default": "Zona inicial: Gaithersburg, Montgomery Village, Redland y North Potomac.",
      "zone.tooShort": "Escribe tu ciudad para verificar la cobertura.",
      "zone.ok": "¡Buenas noticias! {name} está dentro de nuestra zona de reparto. Eat For Less llega con el lanzamiento.",
      "zone.soonKnown": "{name}: muy pronto.",
      "zone.soonOutside": "Muy pronto. Todavía no llegamos a {name}.",
      "zone.soonLink": "Escríbenos",
      "zone.soonAfter": " y la sumamos a la lista de expansión para avisarte en cuanto abramos.",
      "zone.loading": "Buscando \"{query}\"…",
      "zone.notFound": "No encontramos esa ciudad. Revisa el nombre o añade el estado o país, por ejemplo «Madrid, España».",
      "zone.error": "No pudimos buscar esa ciudad ahora. Revisa tu conexión e inténtalo de nuevo.",
      "zone.yourCity": "tu ciudad",
      "zone.mailto": "mailto:soporte@eatforless.com?subject=Quiero%20Eat%20For%20Less%20en%20mi%20ciudad&body=Hola%2C%20quiero%20sumar%20mi%20ciudad%20a%20la%20lista%20de%20expansi%C3%B3n.%0A%0ACiudad%3A",

      "merch.fallback": "Este producto",
      "toast.merch": " estará en el primer drop. Escríbenos a soporte@eatforless.com y te avisamos.",

      "map.fallback": "No pudimos cargar el mapa en este momento.<br>Escríbenos a <a class=\"text-underline-lime\" href=\"mailto:soporte@eatforless.com\">soporte@eatforless.com</a> y te confirmamos si llegamos a tu zona.",
      "map.note.hq": "Centro de operaciones",
      "map.note.active": "Reparto activo",
      "map.note.soon": "Muy pronto",
      "map.note.inside": "Dentro de la zona",
      "map.soonTitle": "{name} (muy pronto)",
      "map.zoomIn": "Acercar",
      "map.zoomOut": "Alejar"
    }
  };

  var doc = document;
  var data = window.EFL_I18N_DATA || {};
  var dictEs = data.es || {};
  var current = DEFAULT_LANG;
  var textRecords = [];
  var attrRecords = [];
  var initialized = false;

  function has(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function normalizeText(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  /* Current-language lookup with {placeholder} interpolation. */
  function t(key, vars) {
    var table = MESSAGES[current] || MESSAGES.en;
    var text = has(table, key) ? table[key] : has(MESSAGES.en, key) ? MESSAGES.en[key] : key;
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, function (match, name) {
        return has(vars, name) ? String(vars[name]) : match;
      });
    }
    return text;
  }

  /* Translate an English string coming from the static DOM. */
  function translate(value) {
    if (current !== "es") return value;
    var key = normalizeText(value);
    return has(dictEs, key) ? dictEs[key] : value;
  }

  /* ---------- DOM collection (cached English originals) ---------- */
  var SKIP_SELECTOR = 'script,style,noscript,template,[translate="no"],[data-i18n-skip],[data-lang-toggle]';
  var META_TRANSLATABLE = {
    description: true,
    "og:title": true,
    "og:description": true,
    "og:image:alt": true,
    "twitter:title": true,
    "twitter:description": true,
    "twitter:image:alt": true
  };

  function isSkipped(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    return !!(el && el.closest && el.closest(SKIP_SELECTOR));
  }

  function splitWhitespace(raw) {
    var lead = raw.match(/^\s*/)[0];
    var trail = raw.match(/\s*$/)[0];
    var end = raw.length - trail.length;
    var core = end > lead.length ? raw.slice(lead.length, end) : "";
    return { lead: lead, trail: core ? trail : "", core: core };
  }

  function collectText(root, records) {
    if (!root || !doc.createTreeWalker) return;
    var walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var raw = node.nodeValue;
      if (!raw || !raw.trim()) continue;
      if (isSkipped(node)) continue;
      var key = normalizeText(raw);
      if (!has(dictEs, key)) continue;
      var parts = splitWhitespace(raw);
      records.push({ node: node, original: raw, key: key, lead: parts.lead, trail: parts.trail });
    }
  }

  function translatableAttrValue(el, attr) {
    var name = attr.name;
    if (
      name === "aria-label" ||
      name === "alt" ||
      name === "placeholder" ||
      name === "title" ||
      name === "data-merch" ||
      name === "data-store"
    ) {
      return attr.value.trim() ? attr.value : null;
    }
    if (name === "href" && /^mailto:/i.test(attr.value)) return attr.value;
    if (name === "content" && el.tagName === "META") {
      var metaKey = (el.getAttribute("name") || el.getAttribute("property") || "").toLowerCase();
      if (META_TRANSLATABLE[metaKey]) return attr.value;
    }
    return null;
  }

  function collectAttrs(root, records) {
    if (!root || !root.querySelectorAll) return;
    var elements = root.querySelectorAll("*");
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      if (el.closest && el.closest("[data-lang-toggle],[data-i18n-skip]")) continue;
      var attrs = el.attributes;
      for (var j = 0; j < attrs.length; j++) {
        var attr = attrs[j];
        var value = translatableAttrValue(el, attr);
        if (value == null) continue;
        var key = normalizeText(value);
        if (!has(dictEs, key)) continue;
        records.push({ el: el, attr: attr.name, original: attr.value, key: key });
      }
    }
  }

  function applyText(lang) {
    for (var i = 0; i < textRecords.length; i++) {
      var record = textRecords[i];
      record.node.nodeValue = lang === "es" ? record.lead + dictEs[record.key] + record.trail : record.original;
    }
  }

  function applyAttrs(lang) {
    for (var i = 0; i < attrRecords.length; i++) {
      var record = attrRecords[i];
      record.el.setAttribute(record.attr, lang === "es" ? dictEs[record.key] : record.original);
    }
  }

  function updateToggles() {
    var toggles = doc.querySelectorAll("[data-lang-toggle]");
    for (var i = 0; i < toggles.length; i++) {
      var button = toggles[i];
      button.removeAttribute("hidden");
      button.setAttribute("data-lang", current);
      button.setAttribute("aria-label", t("lang.switchTo"));
      button.setAttribute("title", t("lang.switchTo"));
    }
  }

  function dispatchChange() {
    var event;
    try {
      event = new CustomEvent("efl:langchange", { detail: { lang: current } });
    } catch (error) {
      event = doc.createEvent("CustomEvent");
      event.initCustomEvent("efl:langchange", false, false, { lang: current });
    }
    doc.dispatchEvent(event);
  }

  function setLang(lang, options) {
    options = options || {};
    var next = SUPPORTED[lang] ? lang : DEFAULT_LANG;
    var changed = next !== current;
    current = next;
    doc.documentElement.lang = next;
    if (initialized) {
      applyText(next);
      applyAttrs(next);
    }
    updateToggles();
    if (options.persist !== false) {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (error) {
        /* storage blocked: language still applies for this page view */
      }
    }
    if (initialized && options.announce !== false && (changed || options.forceEvent)) {
      dispatchChange();
    }
  }

  function toggle() {
    setLang(current === "en" ? "es" : "en");
  }

  function detectLang() {
    var param = null;
    try {
      param = new URLSearchParams(window.location.search).get("lang");
    } catch (error) {
      param = null;
    }
    if (param) {
      param = param.toLowerCase();
      if (SUPPORTED[param]) {
        try {
          window.localStorage.setItem(STORAGE_KEY, param);
        } catch (error) {
          /* ignore */
        }
        try {
          var url = new URL(window.location.href);
          url.searchParams.delete("lang");
          window.history.replaceState(
            null,
            "",
            url.pathname + (url.search ? url.search : "") + (url.hash || "")
          );
        } catch (error) {
          /* ignore */
        }
        return param;
      }
    }
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED[saved]) return saved;
    } catch (error) {
      /* ignore */
    }
    return DEFAULT_LANG;
  }

  function init() {
    if (initialized) return;
    current = detectLang();
    doc.documentElement.lang = current;
    collectText(doc.documentElement, textRecords);
    collectAttrs(doc.documentElement, attrRecords);
    if (current === "es") {
      applyText("es");
      applyAttrs("es");
    }
    initialized = true;
    updateToggles();
    var toggles = doc.querySelectorAll("[data-lang-toggle]");
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].addEventListener("click", toggle);
    }
  }

  window.EFL_I18N = {
    defaultLang: DEFAULT_LANG,
    getLang: function () {
      return current;
    },
    setLang: function (lang) {
      setLang(lang);
    },
    toggle: toggle,
    t: t,
    translate: translate
  };

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
