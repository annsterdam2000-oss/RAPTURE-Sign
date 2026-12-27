# RAPTURE Sign

Собственный сервис генерации SVG-бейджей для README, профилей и проектов RAPTURE.

**Без внешних библиотек. Без зависимости от Shields.io.** Генерация SVG выполняется непосредственно в Cloudflare Worker.

## Возможности

- SVG-бейджи по URL.
- Настраиваемые подпись и значение.
- Цвета из палитры или HEX.
- Три варианта формы.
- CORS для встраивания на внешние сайты.
- Короткий cache для быстрой отдачи.
- Endpoint проверки состояния.

## Быстрый старт

После публикации Worker:

```md
![RAPTURE Sign](https://YOUR-WORKER.workers.dev/badge/RAPTURE/Signature?color=rapture)
```

Пример с настройками:

```md
![Build](https://YOUR-WORKER.workers.dev/badge/Build/Passing?color=green&labelColor=292929&style=flat-square)
```

## API

### `GET /badge/{label}/{message}`

Создаёт SVG-бейдж.

| Параметр | Назначение | Значение по умолчанию |
|---|---|---|
| `color` | Цвет правой части | `#b18a36` |
| `labelColor` | Цвет левой части | `#292929` |
| `style` | Форма бейджа | `flat` |

Поддерживаемые стили: `flat`, `flat-square`, `round`.

Именованные цвета: `black`, `gray`, `blue`, `green`, `yellow`, `orange`, `red`, `purple`, `gold`, `white`, `rapture`.

Также поддерживается HEX в формате `#RGB` или `#RRGGBB`.

### Служебные маршруты

- `GET /` — краткая страница сервиса.
- `GET /health` — JSON-статус.

## Локальный запуск

Требуется Node.js и Wrangler:

```bash
npm install --save-dev wrangler
npx wrangler dev
```

Откройте адрес, который покажет Wrangler. Например:

```text
http://localhost:8787/badge/RAPTURE/Signature?color=rapture
```

## Публикация в Cloudflare Workers

```bash
npx wrangler deploy
```

После публикации Wrangler покажет URL Worker. Его можно сразу использовать в Markdown.

## Структура

```text
RAPTURE-Sign/
├── worker/
│   └── src/
│       └── index.js
├── wrangler.toml
├── LICENSE
└── README.md
```

## Лицензия

MIT. См. [LICENSE](LICENSE).
