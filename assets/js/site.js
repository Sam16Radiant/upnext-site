// UpNext — site upnext.city : langue, liste d'attente, petites animations.
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  // Clé publique Supabase (la même que dans l'app ; elle ne donne accès qu'à join_waitlist ici).
  var SUPABASE_URL = 'https://nawhmhieponbgmqxnkvg.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_9_s2-JoSycS3GbCh1_-f1g_qK-s7D1U';

  // ---------- Langue ----------
  function store(get, value) {
    try {
      if (get) return localStorage.getItem('upnext-lang');
      localStorage.setItem('upnext-lang', value);
    } catch (e) { /* stockage bloqué : on garde la langue pour cette visite */ }
    return null;
  }
  function pickLang() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'fr' || q === 'en') return q;
    var saved = store(true);
    if (saved === 'fr' || saved === 'en') return saved;
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'fr';
    return /^fr/i.test(nav) ? 'fr' : 'en';
  }
  function setLang(lang) {
    root.lang = lang;
    document.querySelectorAll('[data-title-' + lang + ']').forEach(function (el) {
      el.textContent = el.getAttribute('data-title-' + lang);
    });
    document.querySelectorAll('[data-ph-' + lang + ']').forEach(function (el) {
      el.placeholder = el.getAttribute('data-ph-' + lang);
    });
    document.querySelectorAll('[data-aria-' + lang + ']').forEach(function (el) {
      el.setAttribute('aria-label', el.getAttribute('data-aria-' + lang));
    });
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.set === lang));
    });
    var t = document.querySelector('title');
    if (t && t.dataset[lang]) t.textContent = t.dataset[lang];
  }
  setLang(pickLang());
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.lang button');
    if (!b) return;
    setLang(b.dataset.set);
    store(false, b.dataset.set);
  });

  // ---------- En-tête au défilement ----------
  var top = document.querySelector('.top');
  if (top) {
    var onScroll = function () { top.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- Apparition au défilement ----------
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // ---------- Liste d'attente ----------
  var MSG = {
    fr: { invalid: 'Ce courriel n’a pas l’air valide.', fail: 'Oups, ça n’a pas marché. Réessaie, ou écris-nous à contact@upnext.city.', sending: 'Un instant…' },
    en: { invalid: 'That email doesn’t look right.', fail: 'Oops, that didn’t work. Try again, or email us at contact@upnext.city.', sending: 'One moment…' }
  };
  document.querySelectorAll('[data-waitlist]').forEach(function (box) {
    var form = box.querySelector('form');
    var input = form.querySelector('input[type="email"]');
    var trap = form.querySelector('.hp input');
    var btn = form.querySelector('button');
    var msg = box.querySelector('.form-msg');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var lang = root.lang === 'en' ? 'en' : 'fr';
      var email = input.value.trim();
      msg.classList.remove('error');
      if (trap && trap.value) { box.classList.add('joined'); return; } // robot
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        msg.textContent = MSG[lang].invalid; msg.classList.add('error'); input.focus(); return;
      }
      btn.disabled = true;
      msg.textContent = MSG[lang].sending;
      fetch(SUPABASE_URL + '/rest/v1/rpc/join_waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY },
        body: JSON.stringify({ p_email: email, p_lang: lang, p_source: box.dataset.waitlist || 'site' })
      })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function (ok) {
          if (ok !== true) return Promise.reject('invalid');
          msg.textContent = '';
          document.querySelectorAll('[data-waitlist]').forEach(function (b) { b.classList.add('joined'); });
        })
        .catch(function () { msg.textContent = MSG[lang].fail; msg.classList.add('error'); })
        .then(function () { btn.disabled = false; });
    });
  });
})();
