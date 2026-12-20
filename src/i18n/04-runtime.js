/* ===== src/i18n/04-runtime.js · 当前语言状态、翻译函数、DOM 文本/属性翻译、MutationObserver ===== */
  var lang = 'zh-Hans';
  var origText = new WeakMap();
  var origAttr = new WeakMap();
  var applying = false;

  function norm(s) { return String(s).replace(/^\s+|\s+$/g, ''); }

  function rawTranslate(s) {
    // s has no leading/trailing whitespace
    if (!s) return s;
    if (lang === 'zh-Hans') return s;
    if (lang === 'zh-Hant') return toTrad(s);
    var d = DICTS[lang] || {};
    if (Object.prototype.hasOwnProperty.call(d, s)) return d[s];
    var pats = PATTERNS[lang] || [];
    for (var i = 0; i < pats.length; i++) {
      if (pats[i][0].test(s)) return s.replace(pats[i][0], pats[i][1]);
    }
    // 支持整句前后带标点的字典项（只去掉尾部标点再查一次）
    var m = s.match(/^([\s\S]*?)([：:。.!！?？]+)$/);
    if (m) {
      var base = m[1];
      if (Object.prototype.hasOwnProperty.call(d, base)) return d[base] + m[2];
      for (var j = 0; j < pats.length; j++) if (pats[j][0].test(base)) return base.replace(pats[j][0], pats[j][1]) + m[2];
    }
    return s;
  }

  function translate(s) {
    if (!s) return s;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return s;
    return m[1] + rawTranslate(m[2]) + m[3];
  }

  function okEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest) {
      if (el.closest('script,style,noscript,textarea,[data-no-i18n]')) return false;
    }
    return true;
  }

  function processText(node) {
    if (!node || node.nodeType !== 3) return;
    var parent = node.parentNode;
    if (parent && parent.nodeType === 1 && !okEl(parent)) return;
    var cur = node.nodeValue;
    var rec = origText.get(node);
    if (!rec || cur !== rec.out) {
      rec = { orig: cur, out: cur };
      origText.set(node, rec);
    }
    var out = translate(rec.orig);
    rec.out = out;
    if (out !== cur) {
      applying = true;
      try { node.nodeValue = out; } finally { applying = false; }
    }
  }

  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function processAttr(el, attr) {
    if (!el || el.nodeType !== 1 || !okEl(el)) return;
    var cur = el.getAttribute(attr);
    if (cur == null) return;
    var map = origAttr.get(el);
    if (!map) { map = {}; origAttr.set(el, map); }
    var rec = map[attr];
    if (!rec || cur !== rec.out) {
      rec = { orig: cur, out: cur };
      map[attr] = rec;
    }
    var out = translate(rec.orig);
    rec.out = out;
    if (out !== cur) {
      applying = true;
      try { el.setAttribute(attr, out); } finally { applying = false; }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { processText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && !okEl(root)) return;
    if (root.nodeType === 1) ATTRS.forEach(function (a) { if (root.hasAttribute && root.hasAttribute(a)) processAttr(root, a); });
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = tw.nextNode())) processText(n);
    if (root.querySelectorAll) {
      var els = root.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
      for (var i = 0; i < els.length; i++) ATTRS.forEach(function (a) { if (els[i].hasAttribute(a)) processAttr(els[i], a); });
    }
  }

  var observer = null;
  function init() {
    if (observer) return;
    observer = new MutationObserver(function (muts) {
      if (applying) return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
        } else if (m.type === 'characterData') {
          processText(m.target);
        } else if (m.type === 'attributes') {
          processAttr(m.target, m.attributeName);
        }
      }
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS
    });
    walk(document.body);
  }

  function t(s) {
    if (s == null) return '';
    return rawTranslate(String(s));
  }

  function setLang(code) {
    var ok = LANGS.some(function (l) { return l.code === code; });
    lang = ok ? code : 'zh-Hans';
    var meta = LANGS.filter(function (l) { return l.code === lang; })[0] || LANGS[0];
    document.documentElement.lang = meta.html;
    document.documentElement.setAttribute('data-lang', lang);
    document.title = t('空战指挥官');
    if (observer) walk(document.body);
    return lang;
  }

  function getLang() { return lang; }

