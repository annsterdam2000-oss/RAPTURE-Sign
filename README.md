# RAPTURE Sign

Собственный сервис генерации SVG-бейджей для README, профилей и проектов RAPTURE.

**Без внешних библиотек в Worker и без зависимости от Shields.io.** SVG формируется непосредственно в Cloudflare Worker.

## Возможности

- SVG-бейджи по URL с настраиваемой подписью, значением и цветами.
- Стили `flat`, `flat-square`, `round`.
- Динамические бейджи для публичных GitHub-репозиториев.
- Статус последнего GitHub Actions workflow и дата последнего push.
- Автоматический CI: тесты запускаются при push и pull request в `main`.
- Кэширование ответов GitHub на стороне Cloudflare.
- CORS и endpoint проверки состояния.

## Быстрый старт

Обычный бейдж:

```md
![RAPTURE Sign](https://rapture-sign.annsterdam2000.workers.dev/badge/RAPTURE/Signature?color=rapture)
```

Динамический GitHub-бейдж:

```md
![Stars](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/RAPTURE-Sign/stars)
![Build](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/RAPTURE-Sign/build)
![Last update](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/RAPTURE-Sign/updated)
```

## API

### Обычный бейдж

`GET /badge/{label}/{message}`

Параметры:

| Параметр | Назначение | По умолчанию |
|---|---|---|
| `color` | Цвет правой части | `#b18a36` |
| `labelColor` | Цвет левой части | `#292929` |
| `style` | Форма бейджа | `flat` |

Именованные цвета: `black`, `gray`, `blue`, `green`, `yellow`, `orange`, `red`, `purple`, `gold`, `white`, `rapture`. Также поддерживается HEX: `#RGB` и `#RRGGBB`.

### Динамические GitHub-бейджи

`GET /github/{owner}/{repo}/{metric}`

| Метрика | Значение |
|---|---|
| `stars` | Количество звёзд |
| `forks` | Количество форков |
| `issues` | Открытые issues и pull requests (значение GitHub API) |
| `license` | SPDX-лицензия или `none` |
| `release` | Тег последнего опубликованного релиза |
| `build` | Последний запуск GitHub Actions workflow в репозитории: passing, failing, running и другие состояния |
| `updated` | Дата последнего push в репозиторий (UTC) |

Примеры для Geryon Recon:

```md
![Stars](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/geryon-recon/stars)
![License](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/geryon-recon/license)
![Latest release](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/geryon-recon/release)
![Last update](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/geryon-recon/updated)
```

Для бейджа `build` в репозитории должен быть настроен хотя бы один GitHub Actions workflow и должен состояться его запуск. Бейдж отображает состояние последнего запуска среди workflow репозитория.

Можно переопределить цвет и стиль:

```md
![Stars](https://rapture-sign.annsterdam2000.workers.dev/github/annsterdam2000-oss/geryon-recon/stars?color=gold&style=flat-square)
```

GitHub API используется без токена для публичных репозиториев. Поэтому действуют его ограничения на анонимные запросы; Cloudflare кэширует ответы, чтобы сократить число обращений. Если GitHub вернёт ограничение частоты запросов, сервис ответит ошибкой 503 — это не означает, что репозиторий недоступен.

### Служебные маршруты

- `GET /` — страница сервиса.
- `GET /health` — JSON-статус.

## Локальный запуск

Требуется Node.js:

```bash
npm install
npm test
npm run dev
```

## Публикация

```bash
npm run deploy
```

## Лицензия

MIT. См. [LICENSE](LICENSE).


## Member recognition badges

RAPTURE Sign can issue project-specific recognition badges to approved GitHub users.

```markdown
![Geryon Recon Tester](https://rapture-sign.annsterdam2000.workers.dev/member/geryon-recon/GITHUB_USERNAME/tester)
```

Supported projects: `geryon-recon`, `iris`, `rapture-sign`.

Supported roles: `contributor`, `tester`, `maintainer`, `special-thanks`.

Badges are issued manually by adding an approved entry to `worker/src/awards.js`. An unlisted username receives HTTP 404; users cannot grant themselves a role by changing the URL.
