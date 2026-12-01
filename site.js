(function () {
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Шапка получает тень при прокрутке
  var hdr = document.querySelector('.hdr');
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Мобильное меню
  var b = document.querySelector('.burger'), n = document.getElementById('mainnav');
  if (b && n) {
    var setMenu = function (open) {
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      var use = b.querySelector('use');
      if (use) use.setAttribute('href', open ? '#i-x' : '#i-list');
      n.classList.toggle('nav--open', open);
      document.body.classList.toggle('is-locked', open);
    };
    b.addEventListener('click', function () { setMenu(b.getAttribute('aria-expanded') !== 'true'); });
    n.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && n.classList.contains('nav--open')) { setMenu(false); b.focus(); }
    });
  }

  // Аккордеон FAQ
  $$('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') === 'true';
      $$('.faq-q').forEach(function (o) { o.setAttribute('aria-expanded', 'false'); });
      q.setAttribute('aria-expanded', String(!open));
    });
  });

  // Появление блоков при прокрутке
  var rises = $$('.rise');
  if (reduce || !('IntersectionObserver' in window)) {
    rises.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var sib = Array.prototype.filter.call(e.target.parentElement.children, function (c) { return c.classList.contains('rise'); });
        e.target.style.transitionDelay = Math.min(Math.max(0, sib.indexOf(e.target)), 5) * 0.06 + 's';
        e.target.classList.add('is-in');
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
    rises.forEach(function (el) { io.observe(el); });
  }

  // Маска телефона
  $$('input[type=tel]').forEach(function (ph) {
    ph.addEventListener('input', function () {
      var raw = ph.value.trim(), pre = raw.indexOf('+7') === 0;
      var d = raw.replace('+7', '').replace(/\D/g, '');
      if ((!pre || d.length === 11) && /^[78]/.test(d)) d = d.slice(1);
      d = d.slice(0, 10);
      var out = '+7';
      if (d.length) out += ' (' + d.slice(0, 3);
      if (d.length >= 3) out += ')';
      if (d.length > 3) out += ' ' + d.slice(3, 6);
      if (d.length > 6) out += '-' + d.slice(6, 8);
      if (d.length > 8) out += '-' + d.slice(8, 10);
      ph.value = d.length ? out : '';
    });
    ph.addEventListener('focus', function () { if (!ph.value) ph.value = '+7 ('; });
    ph.addEventListener('blur', function () { if (ph.value.replace(/\D/g, '').length <= 1) ph.value = ''; });
  });

  // Обработка формы заявки с проверкой телефона
  $$('[data-lead-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var phoneEl = form.querySelector('[name="phone"]');
      var digits = phoneEl ? phoneEl.value.replace(/\D/g, '') : '';
      var status = form.querySelector('.form__status');
      if (!status) {
        status = document.createElement('p');
        status.className = 'form__status full';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        form.appendChild(status);
      }
      if (phoneEl && digits.length < 11) {
        status.classList.add('form__status--err');
        status.textContent = 'Укажите полный номер телефона в формате +7 (___) ___-__-__.';
        phoneEl.focus();
        return;
      }
      status.classList.remove('form__status--err');
      var nameVal = ((form.querySelector('[name="name"]') || {}).value || '').trim().slice(0, 80);
      status.textContent = (nameVal ? nameVal + ', заявка' : 'Заявка') + ' принята. Менеджер свяжется с вами в течение 15 минут и пришлёт расчёт с доставкой.';
      form.reset();
    });
  });

  // Фильтр таблиц / карточек по категории
  $$('[data-filter-group]').forEach(function (group) {
    var targetId = group.getAttribute('data-filter-group');
    var container = document.getElementById(targetId);
    if (!container) return;
    var buttons = $$('[data-filter]', group);
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-filter');
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        $$('[data-cat]', container).forEach(function (row) {
          var cats = (row.getAttribute('data-cat') || '').split(',');
          row.hidden = val !== 'all' && cats.indexOf(val) === -1;
        });
      });
    });
  });

  // Калькулятор нерудных материалов
  var calc = document.querySelector('[data-nerud-calc]');
  if (calc) {
    var MATERIALS = {
      'granit-5-20':   { name: 'Щебень гранитный 5–20 мм',    price: 2720, density: 1.40 },
      'granit-20-40':  { name: 'Щебень гранитный 20–40 мм',   price: 2810, density: 1.40 },
      'graviy-5-20':   { name: 'Щебень гравийный 5–20 мм',    price: 2640, density: 1.38 },
      'izvest-20-40':  { name: 'Щебень известняковый 20–40',  price: 1560, density: 1.30 },
      'vtorich-20-40': { name: 'Вторичный щебень 20–40 мм',   price: 1900, density: 1.28 },
      'pesok-kar':     { name: 'Песок карьерный',             price: 900,  density: 1.50 },
      'pesok-sey':     { name: 'Песок сеяный',                price: 940,  density: 1.55 },
      'pesok-myt':     { name: 'Песок мытый',                 price: 1450, density: 1.60 },
      'pesok-rech':    { name: 'Песок речной',                price: 1250, density: 1.60 },
      'shps-c4':       { name: 'ЩПС С-4 (0–80 мм)',           price: 1360, density: 1.65 },
      'chernozem':     { name: 'Чернозём',                    price: 1800, density: 1.20 },
      'plodorod':      { name: 'Плодородный грунт',           price: 1200, density: 1.25 },
      'keramzit-10-20':{ name: 'Керамзит 10–20 мм',           price: 1510, density: 0.45 }
    };

    var matSel = calc.querySelector('[name="material"]');
    var volIn = calc.querySelector('[name="volume"]');
    var distIn = calc.querySelector('[name="distance"]');
    var outName = calc.querySelector('[data-out="name"]');
    var outVol = calc.querySelector('[data-out="volume"]');
    var outWeight = calc.querySelector('[data-out="weight"]');
    var outTrucks = calc.querySelector('[data-out="trucks"]');
    var outDeliv = calc.querySelector('[data-out="delivery"]');
    var outTotal = calc.querySelector('[data-out="total"]');
    var orderBtn = calc.querySelector('[data-fill-order]');

    var fmt = function (n) { return Math.round(n).toLocaleString('ru-RU'); };

    var update = function () {
      var m = MATERIALS[matSel.value] || MATERIALS['granit-5-20'];
      var vol = Math.max(3, Math.min(2000, parseFloat(volIn.value) || 20));
      var dist = Math.max(0, Math.min(150, parseFloat(distIn.value) || 25));
      var weight = vol * m.density;
      var truckCap = vol <= 10 ? 10 : 20;
      var trips = Math.ceil(vol / truckCap);
      var matCost = vol * m.price;
      var delivCost = trips * (4500 + dist * 140);
      var total = matCost + delivCost;

      if (outName) outName.textContent = m.name;
      if (outVol) outVol.textContent = fmt(vol) + ' м³';
      if (outWeight) outWeight.textContent = '≈ ' + weight.toFixed(1).replace('.', ',') + ' т';
      if (outTrucks) outTrucks.textContent = trips + ' × самосвал ' + truckCap + ' м³';
      if (outDeliv) outDeliv.textContent = fmt(delivCost) + ' ₽';
      if (outTotal) outTotal.textContent = fmt(total) + ' ₽';

      if (orderBtn) {
        orderBtn.setAttribute('data-summary', m.name + ', ' + fmt(vol) + ' м³ (≈ ' + weight.toFixed(1) + ' т), плечо ' + fmt(dist) + ' км');
      }
    };

    [matSel, volIn, distIn].forEach(function (el) {
      if (el) el.addEventListener('input', update);
      if (el) el.addEventListener('change', update);
    });

    if (orderBtn) {
      orderBtn.addEventListener('click', function () {
        var whatInput = document.getElementById('f-what');
        if (whatInput) {
          whatInput.value = orderBtn.getAttribute('data-summary') || '';
        }
      });
    }
    update();
  }

  // Cookie notice
  var c = document.getElementById('cookie');
  var cok = document.getElementById('cookie-ok');
  if (c && cok) {
    try { if (!localStorage.getItem('vn-cookie-ok')) c.hidden = false; } catch (e) { c.hidden = false; }
    cok.addEventListener('click', function () {
      c.hidden = true;
      try { localStorage.setItem('vn-cookie-ok', '1'); } catch (e) {}
    });
  }
})();
