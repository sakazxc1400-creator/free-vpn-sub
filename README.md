# Free VPN Sub

Собираю бесплатные VPN-конфиги из открытых источников и проверяю каждый живьём: отвечает ли порт,
идёт ли через сервер настоящий трафик, живой ли сертификат и сколько он даёт скорости. Что не прошло,
в подписку не попадает. Делал для себя, выложил, пользуйтесь.

[![Обновление подписки](https://github.com/sakazxc1400-creator/free-vpn-sub/actions/workflows/update.yml/badge.svg)](https://github.com/sakazxc1400-creator/free-vpn-sub/actions/workflows/update.yml)

[Открыть сайт](https://sakazxc1400-creator.github.io/free-vpn-sub/) · [Выбрать серверы](https://sakazxc1400-creator.github.io/free-vpn-sub/#network)

## Как собрать свой список

1. Выберите страну на глобусе и нажмите её название. На телефоне страну можно сменить свайпом. На компьютере откройте поиск стран через `Ctrl+K` или `⌘K`.
2. В таблице основной подписки нажмите `/` для поиска. Кнопка с ползунками открывает фильтр задержки и сортировку. Чтобы оставить одну конфигурацию на адрес и протокол, включите соответствующий фильтр. Останется первая строка по выбранной сортировке.
3. Откройте «Экспорт». TXT и Base64 содержат все подходящие строки, включая скрытые за кнопкой «Показать ещё». Это разовая выгрузка. Для автообновления используйте ссылки на подписки ниже.

Ссылкой на фильтры можно поделиться. Она открывает свежую выборку с теми же условиями. Текст поиска и избранное остаются в вашем браузере.

В «Отчёте о сети» показана полная сеть. Нажмите на страну или протокол, чтобы открыть соответствующий файл TXT. Задержка и скорость измерены на стороне проверки, у вас они могут отличаться.

## Подписки

Основная подписка включает до 200 серверов с проверкой HTTPS и ограничением по странам.

```
https://raw.githubusercontent.com/sakazxc1400-creator/free-vpn-sub/data/output/sub.txt
```

В стабильную подписку попадают серверы, прошедшие 6 проверок HTTPS подряд. Список может быть пустым.

```
https://raw.githubusercontent.com/sakazxc1400-creator/free-vpn-sub/data/output/sub-stable.txt
```

Полная, все живые серверы, если в основной ничего не подключилось:

```
https://raw.githubusercontent.com/sakazxc1400-creator/free-vpn-sub/data/output/sub-full.txt
```

Для Clash и Mihomo:

```
https://raw.githubusercontent.com/sakazxc1400-creator/free-vpn-sub/data/output/clash.yaml
```

Если `raw.githubusercontent.com` не открывается, те же файлы есть на зеркалах. Меняй только начало
ссылки, хвост оставляй как есть:

```
https://cdn.jsdelivr.net/gh/sakazxc1400-creator/free-vpn-sub@data/output/sub.txt
https://gh-proxy.com/https://raw.githubusercontent.com/sakazxc1400-creator/free-vpn-sub/data/output/sub.txt
https://ghproxy.net/https://raw.githubusercontent.com/sakazxc1400-creator/free-vpn-sub/data/output/sub.txt
https://raw.githack.com/sakazxc1400-creator/free-vpn-sub/data/output/sub.txt
```

jsdelivr иногда отдаёт версию, которой уже пара часов. Остальные зеркала показывают свежую сразу.

## Клиенты

Windows: Hiddify (проще всего) или Nekoray (переключи ядро на sing-box, иначе hysteria2 и tuic не заведутся).
Android: Hiddify или v2rayNG.
iPhone: Hiddify, Streisand или v2Box.
Linux: Hiddify в AppImage или Nekoray.

Везде одно и то же: добавить подписку по ссылке, обновить профиль, выбрать сервер, подключиться. Hiddify
лучше работает с hysteria2 и tuic, там подписка добавляется через «+» и пункт «добавить из ссылки».

## Что в списке

Серверы идут от самых быстрых к самым медленным, в названии страна, протокол и задержка:

```
01. 🇭🇰 Гонконг · vmess · 211ms · 12ч
02. 🇵🇱 Польша · ss · 288ms
03. 🇬🇧 Британия · ss · 301ms · 8ч
04. 🇳🇱 Нидерланды · ss · 311ms
```

Число вроде `12ч` значит, что сервер отвечает столько часов подряд. У новых отметки ещё нет.

`⚠` стоит у узлов, которые трафик пропускают, но не прошли проверку сертификата: владелец может читать
соединения. Такие попадают только в полную подписку.

В основной подписке от одной страны не больше 12 серверов, чтобы список не получился целиком из одного
датацентра. В полной ограничения нет.

## Как всё работает

```
sources.txt     список источников
collect.py      скачать, разобрать, проверить и сохранить конфиги
outbound.py     превратить ссылку в конфиг sing-box
probe.py        трафик, сертификат, скорость
clashout.py     сборка конфига Clash и Mihomo
notify.py       итог прогона в Telegram
geo.py          страна сервера по IP
mirror/         зеркало подписки на Cloudflare Workers
docs/           сайт для GitHub Pages
```

Дважды в час это запускает GitHub Actions (иногда GitHub задерживает, тогда реже). Скрипт качает источники,
объединяет одинаковые серверы и отбрасывает мусор: localhost, приватные подсети, битые порты. Потом быстрая
проверка портов, а после неё sing-box поднимает по очереди каждый узел и пробует через него пройти в интернет.
Живые узлы получают страну, задержку и проверку сертификата, лучшие попадают в основную подписку.

В `history.json` отдельно хранятся серии успешных проверок трафика и HTTPS. Если узел пропустил
проверку или между запусками прошло больше 8 часов, обе серии начинаются заново. При сбое HTTPS
обнуляется только серия HTTPS. Время в названии узла относится к проверкам трафика.

Если новый прогон вышел сильно хуже прошлого (меньше 60% серверов и меньше 400 штук), старые файлы
остаются на месте, а сборка падает с ошибкой. Так сбой у источников не оставит подписчиков с пустым списком.
Обойти это можно переменной `ALLOW_SHRINK=1`, если просадка честная.

Готовые файлы лежат в ветке `data`, в `main` их нет: ветка плоская, там всегда один коммит со свежим снимком,
поэтому репозиторий не растёт на полтора мегабайта за прогон.

## Запуск у себя

```bash
python3 selftest.py     # офлайн-проверки
python3 testconv.py     # конвертер ссылок и определение страны
python3 testclash.py    # сборка конфига Clash
python3 testsingbox.py  # конфиги, нужен sing-box рядом
python3 e2etest.py      # весь сценарий на выдуманных конфигах
python3 collect.py      # полный прогон
```

Python 3.9+ is required. Publication also requires the tested sing-box binary:

```sh
python install_singbox.py
python runtests.py --require-singbox
python collect.py
```

If traffic or HTTPS verification cannot produce a usable selection, the previous
subscription is preserved. TCP-only results are never published.

### Website development

The website is implemented in React under `site/`: screen components in
`site/components/`, network and theme hooks in `site/hooks/`, snapshot handling in
`site/data.js`, shared links in `site/config.js`, and design tokens in
`site/styles.css`. Node.js 22.12+ is required to build it.

```sh
npm ci
npm run dev
npm run build
```

The production build is written to `docs/` for GitHub Pages. See
[MAINTENANCE.md](MAINTENANCE.md) for browser tests, architecture, and publication rules.

Свой источник добавляется строкой в `sources.txt`. Строки с `#` это комментарии.

Итог прогона может уходить в Telegram, для этого нужны секреты `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`
в настройках репозитория.

## Про безопасность

Серверы чужие, их владельцы видят, куда ты ходишь, а если подменяют сертификат, то и содержимое соединений.
Такие узлы в основную подписку не попадают, но домены видит всё равно любой владелец. Поэтому не заходи
через эти серверы в банки, госуслуги и важные аккаунты, не передавай пароли и документы. Это штука для
обхода блокировок, а не анонимность. Нужна приватность, поднимай свой сервер, vless+reality на дешёвом VPS
обычно быстрее всей этой бесплатной братии.

## Поддержать

Подписка бесплатная и такой останется. Пригодилось, можно https://www.donationalerts.com/r/saka12312312
или перевести TON:

![QR-код для TON](assets/ton-qr.png)

```
UQDj7y9AG8P_4oZ4KAnpRDfCulC-FsgnqSI_8xABobHvc1F3
```

Или просто поставь звезду. Нашёл битый источник или знаешь хороший, кидай issue.

## Лицензия

MIT. Тут публичные конфиги в одном списке, VPN-услуг я не оказываю, серверы принадлежат их владельцам.
