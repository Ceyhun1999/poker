# Poker Art Club

Одностраничный сайт покерного клуба Poker Art Club при ресторане ART DE VIE (Москва).

Статический HTML/CSS/JS без сборки: `index.html`, стили `css/style.css`, скрипты `js/main.js`,
документы клуба в `docs/`. Локально: `python3 -m http.server` в корне проекта.

Подключено: Swiper и Fancybox (`assets/vendor/`), Яндекс Карты JS API 2.1 (загружается после согласия на cookie).
Форма записи пока не отправляет заявки — адрес приёма указывается в `data-endpoint` у `#signup`.
