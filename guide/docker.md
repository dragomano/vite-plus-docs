# Docker

Vite+ публикует официальный Docker-образ с предустановленным CLI `vp`:

```bash
ghcr.io/voidzero-dev/vite-plus
```

Используйте его для сборки, CI и devcontainer-окружений. Он не предназначен для использования в качестве runtime-образа на продакшене.

`vp` определяет версию Node.js из вашего проекта (`.node-version`, `devEngines.runtime` или `engines.node`) и загружает именно эту версию во время установки/сборки. Поэтому образ не требует тегов под конкретные версии Node.js.

Для продакшена используйте многоэтапную сборку: собирайте приложение с помощью образа Vite+, затем копируйте только загруженный бинарник Node.js, результат сборки и продакшен-зависимости в более лёгкий runtime-образ.

## Теги образа {#image-tags}

Теги соответствуют версиям `vp`:

| Тег                                                      | Значение           |
| -------------------------------------------------------- | ------------------ |
| `ghcr.io/voidzero-dev/vite-plus:latest`                  | Последний релиз    |
| `ghcr.io/voidzero-dev/vite-plus:<major>`                 | Последняя мажорная |
| `ghcr.io/voidzero-dev/vite-plus:<major>.<minor>`         | Последняя минорная |
| `ghcr.io/voidzero-dev/vite-plus:<major>.<minor>.<patch>` | Точная версия      |

В примерах используется `:latest` для отслеживания самого свежего релиза; при необходимости воспроизводимых сборок фиксируйте конкретный тег или digest. Образ публикуется для платформ `linux/amd64` и `linux/arm64` и по умолчанию запускается от непривилегированного пользователя. Этот пользователь может выполнять `sudo` без ввода пароля, поэтому этапы сборки или CI, требующие прав root (например, установка дополнительных пакетов через `apt` или выполнение `playwright install --with-deps`), работают без смены пользователя образа.

Все опубликованные версии и digest-значения доступны на [странице GitHub Packages](https://github.com/voidzero-dev/vite-plus/pkgs/container/vite-plus).

## Продакшен: серверное приложение SSR / Node.js {#production-ssr-node-js-server-app}

Для приложений, которые запускаются в Node.js в продакшене (SvelteKit, Nuxt, собственный Vite SSR-сервер и т. д.), выполняйте сборку с помощью образа цепочки инструментов, а затем копируйте полученный Node.js и собранное приложение в облегчённый runtime-этап:

```dockerfile [Dockerfile]
# syntax=docker/dockerfile:1

# --- build stage: the official Vite+ toolchain image ---
FROM ghcr.io/voidzero-dev/vite-plus:latest AS build
WORKDIR /app

# Install dependencies first so this layer is cached across source changes.
COPY --chown=vp:vp package.json pnpm-lock.yaml pnpm-workspace.yaml .node-version* ./
RUN vp install --frozen-lockfile

# Build. vp reads .node-version and provisions that exact Node.js automatically.
COPY --chown=vp:vp . .
RUN vp build

# Export the exact resolved Node.js binary for the runtime stage.
RUN cp "$(vp env which node | head -1)" /tmp/node

# --- deps stage: production-only dependencies ---
# A separate, fresh `--prod` install so devDependencies (including the vite-plus
# toolchain) are excluded. Running `--prod` over the full install above would not
# prune the already-installed devDependencies.
FROM ghcr.io/voidzero-dev/vite-plus:latest AS deps
WORKDIR /app
COPY --chown=vp:vp package.json pnpm-lock.yaml pnpm-workspace.yaml .node-version* ./
RUN vp install --frozen-lockfile --prod

# --- runtime stage: small, glibc, no vp ---
FROM debian:bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Official Node.js Linux builds started loading libatomic.so.1 in 25.0.0
# (nodejs/node#60790), and Debian slim images do not include it. The step is
# harmless for Node.js 24 and older.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libatomic1 \
  && rm -rf /var/lib/apt/lists/*

# The exact Node.js from .node-version (official, signature-verified build).
COPY --from=build /tmp/node /usr/local/bin/node
# Fail the build if this image cannot start Node.js (a missing shared library).
RUN node --version

COPY --from=build /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./

USER nobody
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Собранный образ содержит только Node.js, ваше приложение и продакшен-зависимости и полностью соответствует `.node-version`. Он значительно меньше стандартного образа `node:*`; см. совет по distroless ниже для получения минимального размера.

::: warning Удаление продакшен-зависимостей в отдельном этапе
Устанавливайте продакшен-зависимости в отдельном этапе `deps`, как показано ниже. Запуск `vp install --prod` после полного `vp install` в том же этапе не удаляет уже установленные devDependencies, поэтому цепочка инструментов vite-plus будет скопирована в runtime-образ. Если серверный бандл полностью самодостаточный (без неупакованных зависимостей во время выполнения), можно не копировать `node_modules` вообще.
:::

::: tip Ещё меньше размер
Для runtime без оболочки и с минимальным числом CVE используйте distroless (`gcr.io/distroless/cc-debian13`) как базовый образ runtime. Он основан на glibc, поэтому скопированный бинарник Node.js остаётся совместимым. В нём нет ни оболочки, ни менеджера пакетов, поэтому шаг `apt-get` там выполнить нельзя. Замените начало runtime-этапа — от строки `FROM` до проверки `node --version` — строками ниже, а остальную часть этапа оставьте без изменений:

```dockerfile [Dockerfile]
FROM gcr.io/distroless/cc-debian13 AS runtime
WORKDIR /app
ENV NODE_ENV=production

# distroless has no apt-get, so take libatomic.so.1 from the build stage.
# The wildcard matches the x86_64 or aarch64 library directory.
COPY --from=build /usr/lib/*-linux-gnu/libatomic.so.1 /usr/lib/

# The exact Node.js from .node-version (official, signature-verified build).
COPY --from=build /tmp/node /usr/local/bin/node
# Exec form, because the image has no shell.
RUN ["/usr/local/bin/node", "--version"]
```

Образ цепочки инструментов содержит `libatomic.so.1`, поэтому его может предоставить этап сборки. В `CMD` уже используется exec-форма, которая необходима для образа без оболочки.

:::

## Продакшен: статический SPA / SSG {#production-static-spa-ssg}

Статическому сайту Node.js во время выполнения не требуется; просто раздавайте собранный результат любым статическим сервером:

```dockerfile [Dockerfile]
FROM ghcr.io/voidzero-dev/vite-plus:latest AS build
WORKDIR /app
COPY --chown=vp:vp package.json pnpm-lock.yaml pnpm-workspace.yaml .node-version* ./
RUN vp install --frozen-lockfile
COPY --chown=vp:vp . .
RUN vp build

FROM nginx:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
```

## Непрерывная интеграция {#continuous-integration}

Используйте образ напрямую в контейнерных CI-системах (GitLab CI, Buildkite, CircleCI, Jenkins и других):

```yaml [.gitlab-ci.yml]
build:
  image: ghcr.io/voidzero-dev/vite-plus:latest
  script:
    - vp install --frozen-lockfile
    - vp check
    - vp test
    - vp build
```

На GitHub Actions предпочтительно использовать [`setup-vp`](./ci) вместо образа.

## Тесты в режиме браузера (Vitest / Playwright) {#browser-mode-tests-vitest-playwright}

Запуск от имени непривилегированного пользователя `vp` — именно то, что нужно для браузеров: Chromium сохраняет свою песочницу (при запуске браузера от имени root она отключается). Установите браузер и его системные библиотеки в рамках задания. Команде `playwright install --with-deps` требуются права root для установки этих библиотек через `apt-get install`. Пользователь `vp` может выполнять `sudo` без ввода пароля, поэтому Playwright использует его для установки библиотек без смены пользователя образа:

```yaml [.gitlab-ci.yml]
test:
  image: ghcr.io/voidzero-dev/vite-plus:latest
  script:
    - vp install --frozen-lockfile
    - vp exec playwright install --with-deps chromium
    - vp test
```

`vp exec` запускает Playwright, установленный в самом проекте (согласно вашему lock-файлу), поэтому устанавливается именно та версия браузера, которую ожидают ваши тесты. Предпочитайте его вместо `vpx playwright install`, так как эта команда загрузит последнюю доступную версию Playwright, которая может установить другую версию браузера.

Чтобы встроить браузер и его системные библиотеки в производный образ вместо их установки при каждом запуске, сначала установите зависимости проекта, чтобы встроенная версия браузера соответствовала вашему lock-файлу, а затем выполните установку с помощью Playwright из проекта (права root доступны через `sudo`):

```dockerfile [Dockerfile]
FROM ghcr.io/voidzero-dev/vite-plus:latest
WORKDIR /app
COPY --chown=vp:vp package.json pnpm-lock.yaml pnpm-workspace.yaml .node-version* ./
RUN vp install --frozen-lockfile
RUN vp exec playwright install --with-deps chromium
```

Если Chromium аварийно завершается под высокой нагрузкой в CI, выделите контейнеру больше общей памяти с помощью `--ipc=host`; см. [документацию Playwright по Docker](https://playwright.dev/docs/docker).

## Devcontainers

Используйте образ как готовый контейнер для разработки с предустановленной цепочкой инструментов:

```jsonc [.devcontainer/devcontainer.json]
{
  "image": "ghcr.io/voidzero-dev/vite-plus:latest",
}
```

## Разовое использование {#ad-hoc-usage}

Запускайте любую команду `vp` для проекта без установки vp на локальную машину:

```bash
docker run --rm -it -v "$PWD:/app" -w /app ghcr.io/voidzero-dev/vite-plus vp build
```

## Примечания {#notes}

- **Версия Node.js**: определяется во время сборки из `.node-version`, `engines.node` или `devEngines.runtime`, поэтому отдельные теги образа под Node.js не нужны. Копирование зависимостей использует glob `.node-version*`, поэтому файл необязателен: проекты, которые фиксируют версию через `engines.node` или `devEngines.runtime`, могут не иметь `.node-version`, а при его наличии он доступен на всех этапах.
- **Непривилегированный пользователь**: образ запускается от пользователя `vp` без root-прав, поэтому исходники нужно копировать с `COPY --chown=vp:vp ...`, как показано выше. Без этого файлы будут принадлежать root, и `vp install` не сможет их изменять (ошибка доступа). Пользователь `vp` имеет право выполнять `sudo` без ввода пароля для редких действий, требующих прав суперпользователя (например, установки дополнительных пакетов через `apt` или выполнения `playwright install --with-deps`), поэтому вам редко потребуется переключаться на другого пользователя в образе. Этап выполнения в продакшене использует отдельный базовый образ без пользователя `vp`, поэтому это удобство не распространяется на ваш развёрнутый образ.
- **Нативные модули**: образ содержит инструменты C/C++ (`build-essential`, `python3`), поэтому нативные зависимости, такие как `better-sqlite3`, собираются во время `vp install`.
- **glibc**: образ основан на glibc, поэтому используется официальный, подписанный Node.js.
- **libatomic**: официальные сборки Node.js для Linux начали загружать `libatomic.so.1` в версии 25.0.0 ([BUILDING.md](https://github.com/nodejs/node/blob/v26.14.0/BUILDING.md#official-binary-platforms-and-toolchains), [nodejs/node#60790](https://github.com/nodejs/node/issues/60790)). На базовом образе без этой библиотеки `node` завершается с ошибкой `error while loading shared libraries: libatomic.so.1`. Образ цепочки инструментов содержит библиотеку, а runtime-этап устанавливает её. Node.js 24 и более старые версии её не загружают. Чтобы проверить, нужна ли библиотека вашей версии Node.js, удалите шаг: проверка `node --version` прервёт сборку, когда библиотека отсутствует.
- **CA-сертификаты**: на базовом образе без пакета `ca-certificates`, например `debian:bookworm-slim`, `vp` проверяет HTTPS по встроенным в него корневым сертификатам Mozilla. См. раздел [TLS и CA-сертификаты](/guide/tls#images-without-ca-certificates).
- **Пользовательский базовый образ**: чтобы добавить `vp` в собственный базовый образ, используйте установщик: `curl -fsSL https://vite.plus | bash` (зафиксируйте версию через `VP_VERSION` для воспроизводимости). Если в базовом образе нет `libatomic`, установите и её (`libatomic1` в Debian и Ubuntu, `libatomic` в Fedora и RHEL): установщик завершится и без неё, но Node.js 25 и более поздние версии не смогут запуститься.
