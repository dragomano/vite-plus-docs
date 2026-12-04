# Непрерывная интеграция {#continuous-integration}

Вы можете использовать `voidzero-dev/setup-vp` для работы с Vite+ в средах CI.

## Обзор {#overview}

[`voidzero-dev/setup-vp`](https://github.com/voidzero-dev/setup-vp) предоставляет интеграции для GitHub Actions, GitLab CI/CD и Azure Pipelines. Все три варианта устанавливают Vite+, могут выбирать версию Node.js проекта и устанавливать зависимости проекта. GitHub Action и шаблон для Azure Pipelines также могут автоматически кэшировать данные менеджера пакетов. GitLab CI/CD использует собственную конфигурацию кэша задания и требует Node.js для запуска setup-vp.

## Версионирование setup-vp {#setup-vp-versioning}

В каждом примере укажите в `<setup-vp-version>` точную версию со [страницы релизов `setup-vp`](https://github.com/voidzero-dev/setup-vp/releases). Вместо неё можно указать SHA коммита. Не используйте тег `v1`. Тег `v1` больше не обновляется.

Запустите `vp migrate`, чтобы заменить точные ссылки на `voidzero-dev/setup-vp@v1` в рабочих процессах GitHub Actions и составных действиях в `.github` на последнюю точную версию, известную вашей версии Vite+. Существующие точные версии и SHA коммитов остаются без изменений.

## Node.js при установке {#node-js-during-installation}

По умолчанию установщик Vite+ использует версию Node.js, закреплённую в файле [`.node-version`](https://github.com/voidzero-dev/vite-plus/blob/main/.node-version) репозитория. Каждый выпуск Vite+ встраивает эту версию на этапе сборки. Рабочий процесс обновления зависимостей следит за актуальностью этого закрепления. С версиями, поддерживающими [`VP_SETUP_NODE_VERSION`](/guide/global-cli#vp-setup-node-version), `setup-vp` может использовать для установки и версию проекта. Это позволяет избежать повторной загрузки Node.js, если выбранная версия подходит и глобальному CLI, и закреплённому для него `pnpm`.

`setup-vp` выбирает версию до запуска установщика. Явно указанная версия Node.js имеет приоритет над входным параметром с файлом версии. Если не задан ни один из них, он проверяет рабочий каталог и его родительские каталоги в соответствии с [порядком объявлений проекта](/guide/env#node-js-selection). Интеграция передаёт выбранную версию через `VP_SETUP_NODE_VERSION`; сам установщик объявления проекта не читает.

Если версия не выбрана, управление Node.js отключено или выбранная версия несовместима, установка использует встроенную версию по умолчанию. Более старые установщики сохраняют прежнее поведение. Автоматический поиск проекта не создаёт переопределение сессии, поэтому последующие команды сохраняют обычный выбор версии по каталогу.

Интеграция автоматически обрабатывает эти переменные установщика. Укажите `node-version` или `node-version-file` в GitHub Actions и GitLab CI/CD, либо `nodeVersion` или `nodeVersionFile` в Azure Pipelines. Полный справочник входных параметров см. в [документации `setup-vp`](https://github.com/voidzero-dev/setup-vp#inputs).

## GitHub Actions {#github-actions}

GitHub Action автоматически устанавливает Vite+, необходимую версию Node.js и пакетный менеджер. Благодаря этому в большинстве случаев вам не понадобятся отдельные шаги `setup-node`, настройка пакетного менеджера, установка зависимостей или ручное кэширование зависимостей в рабочем процессе.

```yaml [.github/workflows/ci.yml]
- uses: voidzero-dev/setup-vp@<setup-vp-version>
  with:
    node-version: '24'
    cache: true
- run: vp install
- run: vp check
- run: vp test
- run: vp build
```

По умолчанию `setup-vp` выполняет `vp install`. Если вы задали `run-install: false`, обязательно добавьте шаг `vp install` перед запуском других команд. При `cache: true` `setup-vp` автоматически берёт кэширование зависимостей на себя.

::: tip
`setup-vp` кэширует данные менеджера пакетов. Чтобы повторно использовать результаты Vite Task между запусками CI, посмотрите раздел [Кэш GitHub Actions](/guide/github-actions-cache) или [Удалённое кэширование](/guide/remote-caching).
:::

## GitLab CI/CD {#gitlab-ci-cd}

Используйте повторно используемый удалённый шаблон `setup-vp` в конфигурации GitLab CI/CD. Укажите в URL удалённого шаблона и `setup-ref` один и тот же тег релиза или SHA коммита:

```yaml [.gitlab-ci.yml]
include:
  - remote: 'https://raw.githubusercontent.com/voidzero-dev/setup-vp/<setup-vp-version>/gitlab/setup-vp.yml'
    inputs:
      setup-ref: '<setup-vp-version>'

test:
  extends: .setup-vp
  image: node:24
  script:
    - vp check
    - vp test
    - vp build
```

Интеграция с GitLab CI/CD отличается от GitHub Action несколькими особенностями:

- Шаблону требуется Node.js для запуска setup-vp. Используйте образ с Node.js, как показано выше, либо другим способом обеспечьте наличие Node.js в задании. С помощью `node-version` или `node-version-file` выберите управляемую среду выполнения проекта с `vp env use`.
- Настройте кэширование зависимостей с помощью ключевого слова GitLab [`cache`](https://docs.gitlab.com/ci/yaml/#cache) в конфигурации задания.
- Используйте среду выполнения на базе Unix с Bash и установленным `curl` или `wget`.

Дополнительные параметры настройки и полное описание всех входных параметров см. в [документации `setup-vp` для GitLab CI/CD](https://github.com/voidzero-dev/setup-vp#gitlab-cicd).

## Azure Pipelines {#azure-pipelines}

Используйте переиспользуемый шаблон шага `setup-vp` в конфигурации Azure Pipelines. Создайте подключение к GitHub с именем `github`, а затем подключите шаблон из репозитория `setup-vp`:

```yaml [azure-pipelines.yml]
resources:
  repositories:
    - repository: setupVp
      type: github
      endpoint: github
      name: voidzero-dev/setup-vp
      ref: refs/tags/<setup-vp-version>

pool:
  vmImage: ubuntu-latest

steps:
  - checkout: self
  - template: azure/setup-vp.yml@setupVp
    parameters:
      setupRef: '<setup-vp-version>'
      nodeVersion: 24.x
      cache: true
      runInstall: true
  - script: vp check
  - script: vp test
  - script: vp build
```

Зафиксируйте `ref` и `setupRef` на одном и том же теге или SHA коммита для строгой воспроизводимости.

Шаблон для Azure Pipelines поддерживает агенты Microsoft-hosted на Linux, macOS и Windows. `UseNode@1` предоставляет Node.js для запуска setup-vp через `bootstrapNodeVersion`. Параметры `nodeVersion` и `nodeVersionFile` выбирают управляемую среду выполнения проекта с `vp env use`. `Cache@2` кэширует данные менеджера пакетов.

Для расширенной конфигурации и полного описания параметров см. [документацию `setup-vp` по Azure Pipelines](https://github.com/voidzero-dev/setup-vp#azure-pipelines).

## Автоматическое обновление версий {#automatic-version-updates}

Dependabot и Renovate могут обновлять точные версии в рабочих процессах GitHub Actions.

Чтобы использовать [обновление версий Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates), добавьте запись `github-actions` в `.github/dependabot.yml`:

```yaml [.github/dependabot.yml]
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

Dependabot проверяет записи `uses:` в `.github/workflows` каждую неделю.

[Менеджер GitHub Actions в Renovate](https://docs.renovatebot.com/modules/manager/github-actions/) по умолчанию обнаруживает записи `uses:`. Для `setup-vp` не нужно создавать отдельное правило для пакета.

Если вы используете SHA коммита, добавьте точный тег релиза в комментарии. Renovate использует этот комментарий для поиска обновлений:

```yaml
- uses: voidzero-dev/setup-vp@<commit-sha> # <setup-vp-version>
```

Эти настройки применяются только к рабочим процессам GitHub Actions. Для GitLab CI/CD и Azure Pipelines обновляйте оба значения версии одновременно.

## Упрощение существующих сценариев {#simplifying-existing-workflows}

Если вы переносите существующий сценарий GitHub Actions, то зачастую можете заменить большие блоки настройки Node.js, менеджера пакетов и кэширования одним шагом `setup-vp`.

::: tip
`setup-vp` кэширует данные менеджера пакетов. Чтобы повторно использовать результаты Vite Task между запусками CI, дополнительно настройте отдельный [кэш GitHub Actions для Vite Task](/guide/github-actions-cache).
:::

#### До: {#before}

```yaml [.github/workflows/ci.yml]
- uses: pnpm/action-setup@v6
  with:
    version: 11

- uses: actions/setup-node@v6
  with:
    node-version: '24'
    cache: pnpm

- run: pnpm ci && pnpm dev:setup
- run: pnpm check
- run: pnpm test
```

#### После: {#after}

```yaml [.github/workflows/ci.yml]
- uses: voidzero-dev/setup-vp@<setup-vp-version>
  with:
    node-version: '24'
    cache: true

- run: vp run dev:setup
- run: vp check
- run: vp test
```

## CI без доступа в Интернет с приватным реестром {#offline-ci-with-a-private-registry}

Вы можете установить [локальный CLI проекта](/guide/local-cli) из приватного npm-реестра, например Verdaccio, без доступа к публичному интернету. Если Node.js уже установлен, зеркало для загрузки Node.js не требуется. Если вам также нужен `vp env`, см. [Установка из приватных зеркал](/guide/global-cli#install-from-private-mirrors).

Укажите реестр в файле `.npmrc` проекта. Замените примерный URL на свой.

```ini [.npmrc]
registry=https://npm.corp.example/
```

Если вы зеркалируете пакеты вручную, выполните `pnpm list --lockfile-only --depth Infinity --json`, чтобы получить список зафиксированных зависимостей проекта. Учитывайте dev-зависимости и используйте поля `os`, `cpu` и `libc` в `pnpm-lock.yaml`, чтобы выбрать опциональные нативные пакеты для вашей платформы.

::: tip Запретите загрузку менеджера пакетов
С версиями `vite-plus` `1.6.x` и `1.7.x` задайте `VP_ENV_FORBIDDEN=1` перед запуском `vp`, чтобы он не загружал закреплённый менеджер пакетов проекта. В PowerShell задайте переменную в той же сессии, что и приведённые ниже команды.

```powershell
$env:VP_ENV_FORBIDDEN = '1'
```

Эта настройка отключает управление Node.js и менеджерами пакетов со стороны Vite+. Запускайте `pnpm install` напрямую, потому что `vp install` требует управляемый менеджер пакетов в этих выпусках.

Начиная с `1.8.0` переменную можно не задавать, если вы используете только локальный CLI проекта. Он берёт менеджер пакетов из `PATH`.
:::

В Windows выполняйте эти команды в пакете, который объявляет `vite-plus`, с закреплённым pnpm проекта в `PATH` и зафиксированным в репозитории `pnpm-lock.yaml`.

```powershell
pnpm install --frozen-lockfile
.\node_modules\.bin\vp.cmd check
.\node_modules\.bin\vp.cmd test
```

### Какие команды могут использовать сеть? {#which-commands-can-use-the-network}

- `vp lint`, `vp fmt --check`, `vp check` и `vp test` используют уже установленные инструменты. Заранее установите всё, что требуется вашему набору тестов: окружение тестирования, провайдер покрытия или браузерный бинарный файл. Конфигурация проекта, плагины и сами тесты могут выполнять собственные запросы.
- `vp run` может воспроизвести задачу из локального кэша. При промахе кэша задача выполняет свою команду, которая может обращаться к сети. Настроенный удалённый кэш тоже требует доступа к сети.
- `vp install`, `vp add` и `vp dlx` могут загружать пакеты. `vp migrate` может устанавливать зависимости. В `vp create` источник определяется шаблоном. Например, `vite:application` использует `create-vite@latest` из реестра, а `vite:library` загружает свой шаблон с GitHub.
