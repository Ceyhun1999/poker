/* ==========================================================================
   POKER ART CLUB — поведение страницы (Vanilla JS, без зависимостей)
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  /* ---------- Мобильное меню ---------- */
  var toggle = $('.menu-toggle');
  var nav = $('#site-nav');
  var mqDesktop = window.matchMedia('(min-width: 1180px)');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.menu-toggle__label', toggle).textContent = open ? 'Закрыть' : 'Меню';
    document.body.style.overflow = open ? 'hidden' : '';
    $('#main').inert = open;
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });
  mqDesktop.addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* ---------- Заставка: окно-пика раскрывается сама при открытии сайта (возвращена по просьбе заказчика 03.12.2026) ----------
     1) белая вуаль с окном-пикой растягивается и открывает фото;
     2) фото, как сданная карта, переезжает из центра на своё место;
     3) проявляются заголовок и текст.
     Запуск по времени (без прокрутки), один раз; кадры — только transform и opacity.
     Не включается при «уменьшении движения» и если главный экран не помещается в окно. */
  (function () {
    var intro = $('[data-intro]');
    if (!intro) return;
    var stage = $('.intro__stage', intro);
    var grid = $('.hero__grid', intro);
    var card = $('.hero__card', intro);
    var veil = $('.intro__veil', intro);
    var fades = Array.prototype.slice.call(intro.querySelectorAll('[data-intro-fade]'));
    var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    var HOLD = 250;       // короткая пауза на пике (заказчик: белый фон не должен висеть долго), мс
    var DURATION = 2600;  // длительность раскрытия, мс
    var HOLE_Y = 0.48;    // центр окна-пики по высоте сцены (как в CSS)
    var on = false, done = false, started = false, raf = 0, cur = 0, timer = 0;
    var g = {};

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    function measure() {
      var sw = stage.clientWidth, sh = stage.clientHeight;
      var holeH = Math.min(Math.min(sw, sh) * .5, 320);
      veil.style.setProperty('--hole-h', holeH + 'px');
      var keep = card.style.transform; card.style.transform = '';
      var sr = stage.getBoundingClientRect(), cr = card.getBoundingClientRect();
      card.style.transform = keep;
      g = {
        dx: (sr.left + sw / 2) - (cr.left + cr.width / 2),
        dy: (sr.top + sh * HOLE_Y) - (cr.top + cr.height / 2),
        cover: 2.1 * Math.hypot(cr.width, cr.height) / holeH
      };
    }

    function render(p) {
      var a = clamp(p / .45);
      veil.style.transform = 'scale(' + Math.pow(g.cover, a * a).toFixed(4) + ')';
      veil.style.opacity = String(1 - clamp((a - .5) / .4));
      var m = 1 - ease(clamp((p - .4) / .4));
      card.style.transform = 'translate(' + (g.dx * m).toFixed(1) + 'px,' + (g.dy * m).toFixed(1) + 'px)';
      var t = ease(clamp((p - .62) / .33));
      fades.forEach(function (el, i) {
        var ti = clamp(t * 1.25 - i * .25);
        el.style.opacity = String(ti);
        el.style.transform = 'translateY(' + ((1 - ti) * 16).toFixed(1) + 'px)';
      });
    }

    function play() {
      if (started || done) return;
      started = true;
      var t0 = performance.now();
      (function step(now) {
        cur = clamp((now - t0) / DURATION);
        render(cur);
        if (cur < 1) raf = requestAnimationFrame(step); else finish();
      })(t0);
    }
    function finish() {
      if (done) return;
      done = true;
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(timer);
      intro.classList.remove('is-on');
      intro.classList.add('is-done');
      [veil, card].concat(fades).forEach(function (el) { el.removeAttribute('style'); });
      on = false;
    }
    function enable() {
      intro.classList.add('is-on');
      if (grid.scrollHeight > stage.clientHeight + 1) { intro.classList.remove('is-on'); return false; }
      measure();
      render(0);
      on = true;
      return true;
    }
    function start() {
      document.documentElement.classList.remove('intro-wait');
      if (done || on) return;
      if (mqReduce.matches || !enable()) { done = true; return; }
      // старт, когда фото готово (не дольше 1,5 с ожидания), плюс короткая пауза на пике
      var img = $('img', card), go = function () { timer = setTimeout(play, HOLD); };
      var waited = setTimeout(go, 800);
      if (img && img.decode) img.decode().then(function () { clearTimeout(waited); go(); }, function () {});
    }

    // клавиатура или клик по баннеру до конца анимации — сразу показать главный экран
    stage.addEventListener('focusin', function () { if (on) finish(); });
    window.addEventListener('resize', function () { if (on && !started) { measure(); render(0); } });
    mqReduce.addEventListener('change', function () { if (on) finish(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
    setTimeout(start, 1200);   // страховка, если шрифты грузятся долго
  })();

  /* ---------- Проявление блоков при прокрутке ---------- */
  (function () {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    items.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- Колода «Почему выбирают нас»: переворот по нажатию и с клавиатуры ---------- */
  (function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.why .rc'));
    if (!cards.length) return;
    function flip(card, on) {
      card.classList.toggle('is-flipped', on);
      card.querySelector('.rc__hit').setAttribute('aria-pressed', String(on));
    }
    // на телефоне и планшете (лента карт) все карты сразу лежат текстом вверх; нажатие показывает лицо карты
    var mqList = window.matchMedia('(max-width: 1023px)');
    function initSide() { cards.forEach(function (c) { flip(c, mqList.matches); }); }
    initSide();
    mqList.addEventListener('change', initSide);
    cards.forEach(function (card) {
      card.querySelector('.rc__hit').addEventListener('click', function () {
        var on = !card.classList.contains('is-flipped');
        if (!mqList.matches) cards.forEach(function (c) { if (c !== card) flip(c, false); });   // на компьютере перевёрнута одна карта
        flip(card, on);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mqList.matches) cards.forEach(function (c) { flip(c, false); });
    });
  })();

  /* ---------- Афиша: стрелки листают ленту карточек ---------- */
  (function () {
    var track = $('.afisha__track');
    if (!track) return;
    var btns = Array.prototype.slice.call(document.querySelectorAll('.afisha__btn'));
    var smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function step() { var c = track.querySelector('.event'); return c ? c.getBoundingClientRect().width + 20 : 300; }
    function sync() {
      var max = track.scrollWidth - track.clientWidth - 2;
      btns[0].disabled = track.scrollLeft <= 2;
      btns[1].disabled = track.scrollLeft >= max;
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { track.scrollBy({ left: step() * Number(b.dataset.dir), behavior: smooth ? 'smooth' : 'auto' }); });
    });
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  })();

  /* ---------- Галерея: Swiper (лента) + Fancybox (просмотр) ---------- */
  (function () {
    var root = $('.gallery');
    if (!root) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (window.Swiper) {
      // непрерывная лента, как на quantum.moscow; при «уменьшить движение» — без автопрокрутки
      new window.Swiper($('.gallery__swiper', root), {
        slidesPerView: 'auto',
        spaceBetween: 12,
        loop: true,
        loopAdditionalSlides: 4,
        grabCursor: true,
        freeMode: reduce ? false : { enabled: true, momentum: false },
        speed: reduce ? 300 : 7000,
        autoplay: reduce ? false : { delay: 0, disableOnInteraction: false, pauseOnMouseEnter: true },
        keyboard: { enabled: true, onlyInViewport: true },
        a11y: { slideLabelMessage: 'Фото {{index}} из {{slidesLength}}' }
      });
    }

    if (window.Fancybox) {
      window.Fancybox.bind('[data-fancybox="gallery"]', {
        Hash: false,
        Thumbs: { type: 'classic' },
        Toolbar: { display: { left: ['infobar'], middle: [], right: ['slideshow', 'thumbs', 'close'] } },
        l10n: {
          CLOSE: 'Закрыть', NEXT: 'Следующее фото', PREV: 'Предыдущее фото', MODAL: 'Окно можно закрыть клавишей Esc',
          ERROR: 'Не удалось загрузить фото', IMAGE_ERROR: 'Фото не найдено', TOGGLE_SLIDESHOW: 'Слайд-шоу',
          TOGGLE_THUMBS: 'Миниатюры', TOGGLE_FULLSCREEN: 'Во весь экран', TOGGLE_ZOOM: 'Увеличить', ZOOMIN: 'Увеличить', ZOOMOUT: 'Уменьшить'
        }
      });
    }
  })();

  /* ---------- Отзывы: слайдер Swiper, оценка мини-картами ----------
     ТОЛЬКО РЕАЛЬНЫЕ ОТЗЫВЫ. Пример записи:
       { name: 'Имя гостя', text: 'Текст отзыва', rating: 5, meta: 'Открытый клубный вечер, ноябрь 2026' }
     rating — от 1 до 5 (сколько мини-карт открыто). */
  // !!! ТЕСТОВЫЕ ОТЗЫВЫ для вёрстки — заменить реальными до запуска сайта (REVIEWS_TEST = false) !!!
  var REVIEWS_TEST = true;
  var REVIEWS = [
    { name: 'Анна К.', rating: 5, meta: 'Открытый клубный вечер',
      text: 'Никогда не играла в покер и боялась, что буду лишней. Ведущий за пятнадцать минут всё объяснил, а дальше было просто весело. Обязательно придём ещё.' },
    { name: 'Дмитрий С.', rating: 5, meta: 'Корпоратив, день рождения',
      text: 'Отмечали день рождения друга: свой стол, турнир только для нашей компании и ужин из ART DE VIE. Гости до сих пор вспоминают финальную раздачу.' },
    { name: 'Мария и Олег', rating: 4, meta: 'Открытый клубный вечер',
      text: 'Пришли поужинать, остались на турнир. Атмосфера камерная, ведущий следит за игрой и никого не торопит.' },
    { name: 'Игорь В.', rating: 5, meta: 'Корпоратив',
      text: 'Искали формат для команды без банкета ради банкета. Покер без ставок отлично сработал: азарт есть, а спорить не о чем, кроме репутации.' },
    { name: 'Екатерина Л.', rating: 5, meta: 'Открытый клубный вечер',
      text: 'Кухня ART DE VIE и правильная тишина за столом. Отдельное спасибо за Бордо — играть с ним действительно приятнее.' }
  ];
  if (REVIEWS_TEST && window.console) console.warn('Poker Art Club: в блоке «Отзывы» стоят ТЕСТОВЫЕ отзывы — заменить реальными до запуска.');

  (function () {
    var root = $('.reviews');
    if (!root) return;
    var list = REVIEWS.filter(function (r) { return r && r.text; });
    if (!list.length) return;                       // остаётся строка «Здесь появятся отзывы…»
    var esc = function (t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; };
    var suits = [['spade', ''], ['heart', ' is-red'], ['club', ''], ['diamond', ' is-red'], ['spade', '']];
    function rating(n) {
      n = Math.max(0, Math.min(5, Math.round(n || 0)));
      return '<p class="review__rating" role="img" aria-label="Оценка ' + n + ' из 5">' + suits.map(function (s, i) {
        return '<svg class="review__card' + s[1] + (i < n ? '' : ' is-off') + '" viewBox="0 0 20 28" aria-hidden="true">' +
          '<rect x=".5" y=".5" width="19" height="27" rx="2.5"/><use href="#suit-' + s[0] + '" x="5" y="8" width="10" height="12"/></svg>';
      }).join('') + '</p>';
    }
    $('.swiper-wrapper', root).innerHTML = list.map(function (r) {
      return '<figure class="swiper-slide review">' + (r.rating ? rating(r.rating) : '') +
        '<blockquote class="review__text">' + esc(r.text) + '</blockquote>' +
        '<figcaption class="review__who"><p class="review__name">' + esc(r.name) + '</p>' +
        (r.meta ? '<p class="review__meta">' + esc(r.meta) + '</p>' : '') + '</figcaption></figure>';
    }).join('');
    $('.reviews__empty', root).hidden = true;
    $('.reviews__swiper', root).hidden = false;
    $('.reviews__nav', root).hidden = false;

    if (window.Swiper) {
      new window.Swiper($('.reviews__swiper', root), {
        slidesPerView: 1.08, spaceBetween: 16, speed: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600,
        grabCursor: true, keyboard: { enabled: true, onlyInViewport: true },
        navigation: { prevEl: $('.reviews__prev', root), nextEl: $('.reviews__next', root) },
        a11y: { prevSlideMessage: 'Предыдущие отзывы', nextSlideMessage: 'Следующие отзывы', slideLabelMessage: 'Отзыв {{index}} из {{slidesLength}}' },
        breakpoints: { 720: { slidesPerView: 2, spaceBetween: 20 }, 1100: { slidesPerView: 3, spaceBetween: 24 } }
      });
    }
  })();

  /* ---------- Плавающая кнопка связи (как в «Проплощадке») ---------- */
  (function () {
    var wrap = $('[data-fab]'), btn = $('[data-fab-toggle]'), menu = $('[data-fab-menu]');
    if (!wrap || !btn || !menu) return;
    var label = $('[data-fab-label]', btn);
    function setFab(open) {
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Закрыть способы связи' : 'Связаться с нами';
      menu.hidden = !open;
      menu.classList.toggle('is-open', open);
    }
    setFab(false);
    btn.addEventListener('click', function () { setFab(btn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('.fab-item')) setFab(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setFab(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-open-fab]');
      if (opener) { e.stopPropagation(); setFab(true); var first = menu.querySelector('.fab-item'); if (first) first.focus(); return; }
      if (!wrap.contains(e.target)) setFab(false);
    });
  })();

  /* ---------- Год в подвале ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Яндекс Карта (наш обычный вариант: JS API 2.1, загрузка после window.load) ---------- */
  (function () {
    var wrap = $('.map-wrap');
    if (!wrap) return;
    var mapEl = $('#map'), stub = $('#map-stub'), retry = $('#loadMap');
    var center = [Number(wrap.dataset.lat), Number(wrap.dataset.lon)];
    var loading = false;
    function init() {
      var map = new window.ymaps.Map('map', { center: center, zoom: 16 });
      var pin = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="58" viewBox="0 0 44 58"><path d="M22 0C9.85 0 0 9.85 0 22c0 15.6 22 36 22 36s22-20.4 22-36C44 9.85 34.15 0 22 0z" fill="#e02020"/><circle cx="22" cy="22" r="8" fill="#fff"/></svg>');
      var placemark = new window.ymaps.Placemark(center, {
        balloonContent: wrap.dataset.title + '<br>' + wrap.dataset.address,
        hintContent: wrap.dataset.title
      }, { iconLayout: 'default#image', iconImageHref: pin, iconImageSize: [44, 58], iconImageOffset: [-22, -58] });
      ['geolocationControl', 'searchControl', 'trafficControl', 'typeSelector', 'fullscreenControl', 'rulerControl']
        .forEach(function (c) { map.controls.remove(c); });
      map.behaviors.disable('scrollZoom');
      map.geoObjects.add(placemark);
    }
    function load() {
      if (loading) return;
      loading = true;
      retry.disabled = true; retry.textContent = 'Загружаем карту…';
      var sc = document.createElement('script');
      sc.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU';
      sc.onload = function () { stub.hidden = true; stub.style.display = 'none'; mapEl.hidden = false; window.ymaps.ready(init); };
      sc.onerror = function () { loading = false; retry.disabled = false; retry.hidden = false; retry.textContent = 'Повторить загрузку карты'; sc.remove(); };
      document.head.appendChild(sc);
    }
    // карта ставит сторонние cookie: сама грузится только при согласии «Принять все», иначе — по кнопке (как в Политике конфиденциальности, раздел 08)
    retry.addEventListener('click', load);
    window.pacMapLoad = load;
    function decide() {
      if (localStorage.getItem('pac-consent') === 'all') {
        if (document.readyState === 'complete') load(); else window.addEventListener('load', load);
      } else {
        retry.hidden = false;
      }
    }
    try { decide(); } catch (e) { retry.hidden = false; }
  })();

  /* ---------- «Остались вопросы?»: масти меняются, только пока блок на экране ---------- */
  (function () {
    var ask = $('[data-ask]');
    if (!ask || !('IntersectionObserver' in window)) { if (ask) ask.classList.add('is-live'); return; }
    new IntersectionObserver(function (e) { ask.classList.toggle('is-live', e[0].isIntersecting); }).observe(ask);
  })();

  /* ---------- Модалка записи: все ссылки #signup ----------
     Приёма заявок пока нет: если data-endpoint пустой — честное сообщение и мессенджеры. */
  (function () {
    var dlg = $('#signup');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var form = $('[data-signup-form]', dlg), status = $('[data-signup-status]', dlg);
    var wrapForm = $('[data-signup-form-wrap]', dlg), done = $('[data-signup-done]', dlg);
    var opener = null;

    function open(format) {
      if (format) {
        var sel = form.elements.format;
        Array.prototype.forEach.call(sel.options, function (o) { if (o.text.indexOf(format) === 0 || o.text === format) sel.value = o.value; });
      }
      wrapForm.hidden = false; done.hidden = true; status.textContent = '';
      dlg.showModal();
      document.documentElement.style.overflow = 'hidden';
      setTimeout(function () { form.elements.name.focus(); }, 50);
    }
    function close() { if (dlg.open) dlg.close(); }
    dlg.addEventListener('close', function () {
      document.documentElement.style.overflow = '';
      if (opener) opener.focus({ preventScroll: true });
    });

    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href="#signup"]');
      if (!a) return;
      e.preventDefault();
      opener = a;
      open(a.dataset.format);
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('[data-signup-close]')) close();   // клик по фону — закрыть
    });

    // маска телефона +7 (___) ___-__-__
    var phone = form.elements.phone;
    phone.addEventListener('input', function () {
      var d = phone.value.replace(/\D/g, '');
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d && d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      var r = d ? '+7' : '';
      if (d.length > 1) r += ' (' + d.slice(1, 4);
      if (d.length >= 4) r += ') ' + d.slice(4, 7);
      if (d.length >= 7) r += '-' + d.slice(7, 9);
      if (d.length >= 9) r += '-' + d.slice(9, 11);
      phone.value = r;
    });

    function setErr(name, msg) {
      var el = form.elements[name], box = form.querySelector('[data-error-for="' + name + '"]');
      if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (box) box.textContent = msg || '';
      return !msg;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      if (!setErr('name', form.elements.name.value.trim().length < 2 ? 'Укажите имя — так мы будем знать, как к вам обращаться.' : '')) { ok = false; first = first || form.elements.name; }
      if (!setErr('phone', phone.value.replace(/\D/g, '').length !== 11 ? 'Введите телефон полностью: +7 и 10 цифр.' : '')) { ok = false; first = first || phone; }
      if (!setErr('consent', form.elements.consent.checked ? '' : 'Подтвердите согласие и возраст 18+, чтобы отправить заявку.')) { ok = false; first = first || form.elements.consent; }
      if (!ok) { first.focus(); return; }

      var endpoint = dlg.dataset.endpoint;
      if (!endpoint) {
        status.innerHTML = 'Онлайн-заявки скоро заработают — пока форма не подключена, и заявка не отправлена. Напишите нам в мессенджер, ответим быстро: <a href="#" data-open-messengers>открыть мессенджеры</a>.';
        return;
      }
      var btn = form.querySelector('.signup__submit');
      btn.disabled = true; btn.textContent = 'Отправляем…';
      var data = {}; Array.prototype.forEach.call(form.elements, function (el) { if (el.name) data[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
      fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); wrapForm.hidden = true; done.hidden = false; done.focus(); form.reset(); })
        .catch(function () { status.textContent = 'Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз или напишите нам в мессенджер.'; })
        .then(function () { btn.disabled = false; btn.textContent = 'Отправить заявку'; });
    });
    status.addEventListener('click', function (e) {
      if (!e.target.closest('[data-open-messengers]')) return;
      e.preventDefault(); close();
      var fabBtn = $('[data-fab-toggle]');
      if (fabBtn && fabBtn.getAttribute('aria-expanded') !== 'true') setTimeout(function () { fabBtn.click(); }, 60);
    });
  })();

  /* ---------- Куки-баннер: выбор хранится в localStorage (pac-consent = all | necessary) ---------- */
  (function () {
    var box = $('#cookie');
    if (!box) return;
    var stored = null;
    try { stored = localStorage.getItem('pac-consent'); } catch (e) {}
    function syncH() { document.documentElement.style.setProperty('--cookie-h', box.hidden || window.innerWidth > 559 ? '0px' : (box.offsetHeight + 12) + 'px'); }
    if (!stored) { box.hidden = false; syncH(); window.addEventListener('resize', syncH); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cookie]');
      if (!b) return;
      try { localStorage.setItem('pac-consent', b.dataset.cookie); } catch (err) {}
      box.hidden = true; syncH();
      if (b.dataset.cookie === 'all' && window.pacMapLoad) window.pacMapLoad();
    });
  })();

  /* ---------- Подсветка текущего раздела в меню шапки ---------- */
  (function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav__list a'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { var t = document.querySelector(a.getAttribute('href')); if (t) map[t.id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        if (map[en.target.id]) map[en.target.id].setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  })();

})();
