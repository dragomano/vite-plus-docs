# Удалённое кэширование {#remote-caching}

::: warning Экспериментальная функция
Удалённое кэширование — экспериментальная функция, которая сейчас предназначена для обмена результатами задач **между запусками CI** (обмен с машинами разработчиков находится в разработке). Опции, флаги CLI, переменные окружения и HTTP API могут измениться.
:::

[Локальный кэш](/guide/cache) Vite Task экономит время, потому что одна и та же работа никогда не выполняется дважды. Его ограничение в том, что он существует только на одной машине (`node_modules/.vite/task-cache`), поэтому каждый новый job в CI повторяет одни и те же линтеры, сборки и тесты, даже если все входные данные задач совпадают.

Удалённое кэширование позволяет обмениваться результатами задач и логами между запусками CI, поэтому работа, уже выполненная в предыдущем job CI, может быть воспроизведена, а не повторена.

## Как это работает {#how-it-works}

- При промахе локального кэша `vp run` обращается к удалённому серверу, используя отпечаток задачи, ОС и архитектуру процессора. При совпадении он скачивает сохранённые выходные файлы и логи терминала в локальный кэш и воспроизводит их (`◉ remote cache hit, replaying`).
- Доверенные job CI (например, push в `main`) работают в режиме `read-write` и отправляют новые записи при промахах кэша. Pull request'ы по умолчанию остаются в режиме `read`, чтобы недоверенные ветки могли повторно использовать кэшированные результаты, не записывая их в общий кэш.
- Ошибки удалённого кэша не являются фатальными. Если сервер недоступен или отклоняет запрос, `vp run` возвращается к локальному выполнению задачи и записывает подробности в `vp run --last-details`.

Если вам нужна схема без внешнего сервера только для GitHub Actions, посмотрите раздел [Кэширование между запусками CI](/guide/cache#caching-across-ci-runs) — там описано, как удалённое кэширование соотносится с [кэшем GitHub Actions](/guide/github-actions-cache).

::: tip Перед тем как открыть доступ к кэшу
- **Сначала проверьте локальное кэширование:** удалённое кэширование использует те же отпечатки, что и локальное. Убедитесь, что каждая задача попадает в кэш при немедленном повторном запуске, и только потом включайте удалённое кэширование (см. [Автоматическое отслеживание данных](/guide/automatic-data-tracking)).
- **Следите за тем, что задачи выводят и записывают:** логи терминала кэшируются вместе с выходными файлами, а стандартные развёртывания в Cloudflare разрешают публичное чтение кэша. Ограничивайте `read-write` доверенными ветками и исключайте чувствительные задачи с помощью `cache: { remote: false }`.
:::

## Быстрый старт {#quick-start}

Перед развёртыванием эталонного бэкенда в Cloudflare убедитесь, что у вас есть:

- **Публичный репозиторий на GitHub.com**, который уже создан (при настройке читается его ветка по умолчанию, чтобы авторизовать отправку через GitHub Actions OIDC; чтение кэша публично, а частные репозитории эталонным бэкендом не поддерживаются).
- **Аккаунт Cloudflare** с включённым [R2](https://developers.cloudflare.com/r2/) и настроенным поддоменом [`workers.dev`](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).
- **Токен Cloudflare API** с областью действия, ограниченной вашим аккаунтом, и правами **Workers** (Admin или устаревшие Workers Scripts: Edit), **D1: Edit** и **Workers R2 Storage: Edit** (при развёртывании из CLI `pnpm operator` читает `CLOUDFLARE_ACCOUNT_ID` и `CLOUDFLARE_API_TOKEN` напрямую).

### 1. Разверните сервер удалённого кэша {#deploy-a-remote-cache-server}

Разверните эталонный бэкенд для собственного сервера — [`voidzero-dev/vite-plus-remote-cache-cloudflare`](https://github.com/voidzero-dev/vite-plus-remote-cache-cloudflare) — на Cloudflare Workers, D1 и R2:

- **Развёртывание в один клик:** используйте кнопку **Deploy to Cloudflare** в [руководстве по самостоятельному размещению](https://github.com/voidzero-dev/vite-plus-remote-cache-cloudflare/blob/main/docs/self-hosting.md#quick-start-deploy-to-cloudflare) и укажите `CACHE_REPOSITORY` равным вашему публичному репозиторию GitHub (например, `your-org/my-app`).
- **Развёртывание из CLI:** клонируйте репозиторий и выполните `pnpm operator setup`, как описано в разделе [Развёртывание из CLI](https://github.com/voidzero-dev/vite-plus-remote-cache-cloudflare/blob/main/docs/self-hosting.md#cli-deployment).

Когда развёртывание завершится, скопируйте напечатанный URL конечной точки пространства имён (без завершающего слэша):

```text
https://my-cache.<your-subdomain>.workers.dev/projects/my-app
```

Сервис также можно разместить за собственным доменом или поднять свой сервер, реализовав [протокол HTTP API удалённого кэша](https://github.com/voidzero-dev/vite-plus-remote-cache-cloudflare/blob/main/docs/README.md#protocol) (`POST /fetch`, `GET /blob/{blob_id}` и `POST /store`).

### 2. Настройте конечную точку {#configure-the-endpoint}

Добавьте `run.cache.remote.url` в **`vite.config.ts` в корне рабочего пространства**:

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  run: {
    cache: {
      remote: {
        url: 'https://cache.example.com/projects/my-app',
      },
    },
    tasks: {
      lint: 'vp lint',
      build: 'vp build',
      test: 'vp test run',
    },
  },
});
```

С заданным `url` режим `vp run` по умолчанию — `read`. Если вы предпочитаете полностью офлайновые локальные запуски, не указывайте `url` в `vite.config.ts`, а задайте `VP_REMOTE_CACHE_URL` в CI.

### 3. Включите отправку в доверенном CI {#enable-uploads-in-trusted-ci}

В GitHub Actions выдайте `id-token: write` и задайте `VP_REMOTE_CACHE: read-write` для доверенных сборок (например, push в `main`). Pull request'ы остаются в режиме `read`:

Укажите ниже в `<setup-vp-version>` точную версию со [страницы релизов `setup-vp`](https://github.com/voidzero-dev/setup-vp/releases) (или SHA коммита).

```yaml [.github/workflows/ci.yml]
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      # Включает автоматическую аутентификацию GitHub Actions OIDC для отправки
      id-token: write
    env:
      VP_REMOTE_CACHE: ${{ github.event_name == 'push' && github.ref == 'refs/heads/main' && 'read-write' || 'read' }}
    steps:
      - uses: actions/checkout@v4

      - uses: voidzero-dev/setup-vp@<setup-vp-version>
        with:
          node-version: '24'
          cache: true

      - run: vp run lint
      - run: vp run build
      - run: vp run test
```

Статический секрет для отправки не нужен: `vp run` автоматически выпускает короткоживущий токен GitHub OIDC, аудитория которого совпадает с URL вашей конечной точки. Если вы не хотите выдавать `id-token: write` для запусков pull request вообще, разделите `push` и `pull_request` на отдельные job или workflow.

### 4. Проверьте {#verify}

Посмотрите, что собирается сделать `vp run`, и проверьте активность удалённого кэша или диагностику:

```bash
# Показать задачи и состояние кэша без выполнения команд и отправки
vp run --dry-run build

# Показать подробности попаданий и промахов во время запуска
vp run -v build

# Показать сводку последнего запуска и все некритичные предупреждения удалённого кэша
vp run --last-details
```

## Режимы и переопределения {#modes-and-overrides}

Когда настроена конечная точка удалённого кэша, `vp run` по умолчанию работает в режиме `read` (а в режиме `off`, если конечная точка не задана). Режим и настройки переопределения можно задать из CLI или через окружение:

- **`--remote-cache <mode>`** (до имени задачи): переопределяет `VP_REMOTE_CACHE` для одного запуска (например, `vp run --remote-cache off build`).
- **`VP_REMOTE_CACHE`**: задаёт режим `off`, `read` или `read-write`.
- **`VP_REMOTE_CACHE_URL`**: задаёт или переопределяет `run.cache.remote.url`.
- **`VP_REMOTE_CACHE_HEADER_<NAME>`**: отправляет дополнительный HTTP-заголовок (`_` заменяется на `-`) и переопределяет совпадающие записи в `run.cache.remote.headers`.

| Режим        | Поведение                                                            | Типичное применение                                               |
| ------------ | -------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `off`        | Отключает чтение и запись удалённого кэша (локальный остаётся)       | По умолчанию без конечной точки; локальная разработка или отладка |
| `read`       | Скачивает удалённые попадания в кэш; ничего не отправляет            | По умолчанию с конечной точкой; pull request'ы / недоверенный CI  |
| `read-write` | Скачивает удалённые попадания в кэш и отправляет записи при промахах | Доверенные сборки CI (например, push в `main`)                    |

Полный справочник по настройке см. в разделе [`run.cache.remote`](/config/run#run-cache-remote) документации по конфигурации Run.

## Аутентификация и пользовательские заголовки {#authentication-and-custom-headers}

В GitHub Actions с `id-token: write` отправка аутентифицируется автоматически через GitHub OIDC.

Для серверов за прокси доступа (например, Cloudflare Access) или при использовании токеновой аутентификации в другом CI-провайдере передавайте пользовательские заголовки через переменные окружения `VP_REMOTE_CACHE_HEADER_<NAME>` (например, `VP_REMOTE_CACHE_HEADER_CF_ACCESS_CLIENT_ID` или `VP_REMOTE_CACHE_HEADER_AUTHORIZATION`) либо читайте их из `process.env` в `run.cache.remote.headers`:

```ts [vite.config.ts]
export default defineConfig({
  run: {
    cache: {
      remote: {
        url: 'https://cache.example.com/projects/my-app',
        headers: {
          // Незаданные переменные окружения равны undefined и опускаются автоматически
          'CF-Access-Client-Id': process.env.CF_ACCESS_CLIENT_ID,
          'CF-Access-Client-Secret': process.env.CF_ACCESS_CLIENT_SECRET,
          Authorization: process.env.REMOTE_CACHE_TOKEN
            ? `Bearer ${process.env.REMOTE_CACHE_TOKEN}`
            : undefined,
        },
      },
    },
  },
});
```

Никогда не вставляйте секреты в `vite.config.ts` в открытом виде.

Пользовательские заголовки (например, учётные данные Cloudflare Access) отправляются при каждом запросе удалённого кэша, включая и чтение, и отправку. Автоматическая GitHub OIDC добавляется только при отправке (в режиме `read-write`). Если вы задали собственный заголовок `Authorization` (через `headers` или `VP_REMOTE_CACHE_HEADER_AUTHORIZATION`), он отправляется при всех запросах и отключает автоматическую GitHub OIDC.

## Исключение отдельных задач {#opting-out-specific-tasks}

Чтобы задача оставалась кэшируемой локально, но не читала и не записывала удалённый кэш, задайте [`cache.remote: false`](/config/run#cache-remote):

```ts [vite.config.ts]
export default defineConfig({
  run: {
    tasks: {
      'local-setup': {
        command: 'node scripts/local-setup.mjs',
        cache: {
          remote: false,
        },
      },
    },
  },
});
```
