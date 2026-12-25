<script setup lang="ts">
import { migrationPrompt, upgradePrompt } from '../.vitepress/theme/data/site-migration-prompts.ts';
</script>

# Переход на Vite+ {#migrate-to-vite}

`vp migrate` помогает перенести существующие проекты на Vite+.

## Обзор {#overview}

Эта команда — отправная точка для объединения отдельных настроек Vite, Vitest, Oxlint, Oxfmt, ESLint, Prettier, tsdown, tsup, tsx, oxnode и ts-node в Vite+.

Используйте её, когда хотите взять существующий проект и перейти на настройки Vite+ по умолчанию, вместо того чтобы вручную настраивать каждый инструмент.

## Чек-лист ручной миграции {#manual-migration-checklist}

Выполните `vp migrate` до добавления `vite-plus` в `package.json` (без глобального `vp` выполните `npx --package=vite-plus vp migrate`; см. [Использование](#usage)). Иначе команда по умолчанию переходит в [режим только обновления](./migrate-rules.md#upgrade-vs-full-setup) (пропускает настройку и перенос отдельных конфигураций Oxlint/Oxfmt) — передайте `--full` для полной настройки.

Если вы переносите проект без `vp migrate`, выполните каждый пункт. [Правила миграции](./migrate-rules.md) описывают каждый шаг подробно.

1. **Зависимости:** добавьте `vite-plus` в `devDependencies`, сохраните `typescript` и удалите заменённые отдельные инструменты (`eslint`, `@eslint/js`, `typescript-eslint`, `eslint-config-prettier`, `prettier`, `oxlint`, `oxfmt`, `tsdown`, `tsup`, `tsx`, `oxnode`, `ts-node`, `husky`, `lint-staged` и `vitest`). Перед удалением `vitest` проверьте импорты из шага 2. Для Husky / lint-staged отложите удаление инструментов и конфигураций хуков до проверки новых хуков — см. [Инструменты для Git-хуков](#git-hook-tools).
2. **Импорты.** Проверьте исходные файлы, а также конфигурацию.
   - **Тесты и файлы setup.** Замените `from 'vitest'` на `from 'vite-plus/test'` во всех тестах и файлах setup, даже на Vitest 5. Поднятая копия `vitest` может позволить `vp test` пройти без объявленной зависимости. Используйте `vite-plus/prefer-vite-plus-imports` (шаг 4), чтобы найти пропущенные импорты.
   - **Конфигурационные и сборочные файлы.** Импортируйте `defineConfig` из `vite-plus` вместо `vite` или `vitest/config`. Замените импорты `tsdown` на `vite-plus/pack`.
   - **Подпути Vitest.** Используйте `vite-plus/test/node` для `vitest/reporters` и `vitest/coverage`, `vite-plus/test/runtime` для `vitest/environments` и `vitest/snapshot` и `vite-plus/test/mocker` для `vitest/mocker`. Полный список см. в разделе [Точки входа и пакеты](./vitest-v5.md#entry-points-and-packages).
   - **Прямые зависимости.** Проверьте [сохраняемые ссылки](./migrate-rules.md#what-is-never-rewritten), такие как `declare module 'vitest'`, `vitest/package.json` и импорты `vitest` в пакетах, объявляющих `@nuxt/test-utils`. Если что-то из них осталось, [сохраните прямую зависимость `vitest`](./migrate-rules.md#when-vitest-is-directly-required) в точной версии, встроенной в Vite+.
   - **Ручные шаги Vitest 4 → 5:** `vp migrate` добавляет настройки совместимости `clearMocks: false` и `perFile: true` и переписывает простые случаи `test.sequential` и `toThrow('')`, но по умолчанию завершается с кодом `0`, оставляя пункты `REVIEW`, которые вы всё равно должны исправить. Читайте сообщения `REVIEW` и локальный файл `docs/guide/vitest-v5.md`, даже если веб-URL недоступны. Обновите объявления пользовательских матчеров с `Assertion<T>` на `Assertion<R, T>` (`R` = тип возвращаемого значения первым, `T` = полученный тип вторым, например `R extends void | Promise<void> = void, T = unknown`) или объявите методы на `Matchers<R, T>` — **значения параметров типов по умолчанию должны совпадать**, иначе TypeScript сообщает `TS2428`. Обновите `@testing-library/jest-dom` до `>=8.0.0` для Vitest 5 (или задайте `skipLibCheck: true`, если `tsc --noEmit` всё ещё сообщает `TS2428`/`TS2320` внутри `.d.ts`-файлов библиотек — тогда проверяйте типы матчеров в `.ts`-файлах с помощью проб `@ts-expect-error`, но не в `.d.ts`). Регистрируйте матчеры jest-dom с помощью `import '@testing-library/jest-dom/vitest'` в файле, указанном в `test.setupFiles`, или в каждом файле тестов, который их использует. Делайте `await` или возвращайте каждое утверждение `resolves`/`rejects` внутри асинхронных функций (недождавшиеся утверждения приводят к сбою тестов в Vitest 5). Также запустите `npm run typecheck` и `npm run test:cov` — успешный `vp test` сам по себе не доказывает, что типы и пороги покрытия сохранились.
   - **Переход с Jest ([руководство по миграции с Jest](./migrate-jest.md)):** `vp migrate` только предупреждает о Jest и оставляет тесты и пакеты Jest без изменений. Перенесите `jest.config.*` в блок `test` файла `vite.config.ts` (объедините `setupFiles` и `setupFilesAfterEnv` в `test.setupFiles`, перенесите записи `moduleNameMapper` с помощью `resolve.alias` для общих путей и `test.alias` для моков только для тестов, например замен SVG, используйте абсолютные пути и привязывайте регулярные выражения расширений с помощью `^.*`, задайте `test.environment: 'jsdom'` и удалите `jest.config.*` и `vitest.config.*`, чтобы ни один из них не перекрывал `vite.config.ts`). Перепишите вызовы `jest.*` на `vi` и импортируйте API тестирования из `vite-plus/test`, заменив `'jest'` в `types` файла `tsconfig.json` на `'vite-plus/test/globals'` (а для глобальных `vi` и `expect`, используемых без импорта, включите `test.globals: true` или явные импорты из `vite-plus/test`). Переключите импорты setup на `@testing-library/jest-dom/vitest` (никогда не корневую точку входа Jest) и заново объявите типы пользовательских матчеров `declare namespace jest` на `interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown>` в `declare module 'vite-plus/test'` с `import 'vite-plus/test'`. Синхронные матчеры возвращают `R`, а асинхронные — `Promise<void>`. Удалите `jest`, `ts-jest`/`babel-jest`, `@types/jest` и `jest-environment-*`, когда `npm test` (`vp test`), `npm run typecheck` и `vp build` пройдут.
3. **Конфигурация:** перенесите `eslint.config.*`, `.prettierrc*`, `.oxlintrc.json`, `.oxfmtrc.json`, `tsdown.config.*`, `tsup.config.*`, `jest.config.*` и `.lintstagedrc*` / `lint-staged.config.*` в блоки `lint`, `fmt`, `pack`, `test` и `staged` файла `vite.config.ts`, затем удалите отдельные конфигурационные файлы. Отложите удаление устаревших конфигураций хуков до проверки — см. [Инструменты для Git-хуков](#git-hook-tools). Vite+ не читает `.oxlintrc.json`, `.oxfmtrc.json`, `jest.config.*` или отдельные конфигурации lint-staged. Храните конфигурацию тестов в `vite.config.ts`: Vitest загружает `vitest.config.*` **раньше** `vite.config.*` и игнорирует настройки `test` в `vite.config.ts`, пока существует `vitest.config.*`.
4. **Проверка импортов:** включите правило линтинга Vite+, чтобы `vp lint` сообщал об оставшихся импортах `vitest`:

   ```ts
   lint: {
     jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
     rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
   },
   ```

5. **Сценарии:** замените `vite` на `vp dev`, `vite build` на `vp build`, `vite preview` на `vp preview`, `vitest` на `vp test`, `eslint` на `vp lint` (уберите флаги только для ESLint, такие как `--cache`), `oxlint` на `vp lint`, `prettier --write` на `vp fmt`, `prettier --check` на `vp fmt --check`, `oxfmt` на `vp fmt`, `tsdown` / `tsup` на `vp pack`, `tsx <file>` на `vpx <file>`, `tsx watch <file>` на `vpx --watch <file>` (никогда не `vpx watch` или `-w`), `node --import tsx` на `node --import vite-plus/register`, `#!/usr/bin/env tsx` на `#!/usr/bin/env vpx`, `lint-staged` на `vp staged` и `prepare: "husky"` на `"vp config"` (никогда не помещайте `--replace-husky` в `prepare`). Совместимые аргументы оставьте без изменений.
6. **Проверка:** найдите в исходных файлах, тестах и сценариях оставшиеся подходящие спецификаторы `'vitest'`, `'tsdown'` (включая подпути и динамический `import()`) или `'vite'` в конфигурации (за исключением [сохраняемых случаев](./migrate-rules.md#what-is-never-rewritten); `vp test` всё равно незаметно разрешает встроенный/поднятый `vitest`, если `vite-plus/prefer-vite-plus-imports` не включён). Затем выполните `vp install`, `vp check` и `vp test`, а также `vp build` для приложений или `vp pack` для библиотек, и при миграции хуков — `vp hooks status`, `vp staged` и `git hook run pre-commit`.

## Использование {#usage}

```bash
vp migrate
vp migrate <path>
vp migrate --no-interactive
vp migrate --no-interactive --strict

# Без установленного глобального `vp` (не запускайте `npx vite-plus migrate`):
npx --package=vite-plus vp migrate --no-interactive
# Пропустить необязательные файлы настройки хуков, агента и редактора:
npx --package=vite-plus vp migrate --no-interactive --no-hooks --no-agent --no-editor
```

## Целевой путь {#target-path}

Позиционный аргумент `PATH` является необязательным.

- Если он опущен, `vp migrate` мигрирует текущую директорию
- Если он указан, то мигрирует указанную целевую директорию вместо этого
- Для монорепозитория целевой директорией должен быть корень workspace. Vite+ не может выполнить миграцию отдельного участника workspace, поскольку миграция изменяет конфигурацию пакетного менеджера, каталоги и lock-файлы, общие для всех участников.

```bash
vp migrate
vp migrate my-app
```

## Параметры {#options}

- `--agent <name>` записывает инструкции агента в проект. Используйте `agents` для `AGENTS.md` либо `claude`, `gemini`, `copilot`, `cursor` или `jetbrains`. Разделяйте несколько имён запятыми.
- `--no-agent` пропускает настройку инструкций агента
- `--editor <name>` записывает конфигурационные файлы в проект для редакторов `vscode`, `zed` или `jetbrains`
- `--no-editor` пропускает настройку конфигурации редактора
- `--hooks` настраивает pre-commit хуки
- `--no-hooks` пропускает настройку хуков
- `--no-interactive` запускает миграцию без запросов подтверждения
- `--strict` меняет успешный код выхода с `0` на `1`, если отчёт миграции содержит предупреждения. Команда сначала выводит отчёт и сохраняет все изменения.
- `--full` — также выполняет полную настройку (ESLint, Prettier, tsup, tsx, oxnode, ts-node, хуки, агент), когда `vite-plus` уже есть в `package.json`; без `--full` существующие проекты Vite+ выполняют только обновление

По умолчанию предупреждения не изменяют код выхода. `--strict` учитывает предупреждения в текущем отчёте миграции, включая неподдерживаемую объектную форму `manualChunks`, пункты `REVIEW` Vitest и ожидающие подтверждения сборки. Предупреждения, записанные для уже обновлённого проекта, тоже учитываются. Существующие ошибки сохраняют свои коды выхода.

Информационные сообщения, подсказки по настройке и шаги только из раздела **Manual follow-up** не учитываются. То же относится к предупреждениям, выводимым только во время настройки. Например, если `--hooks` обнаруживает [Husky](#git-hook-tools), он предупреждает, что сохранит существующие хуки. Одно это предупреждение оставляет код выхода равным `0`.

`--strict` не запускает дополнительные проверки. Уже обновлённый проект может пропустить проверку совместимости Rolldown, поэтому повторный запуск может завершиться с кодом `0`, даже если объектная форма `manualChunks` осталась. Запустите `vp build` отдельно, чтобы проверить результат.

## Процесс миграции {#migration-flow}

Команда `migrate` предназначена для быстрого переноса существующих проектов на Vite+. Вот что делает команда:

- Обновляет зависимости проекта
- Переписывает импорты при необходимости
- Объединяет конфигурации отдельных инструментов в `vite.config.ts`
- Обновляет сценарии на командный интерфейс Vite+
- Может настроить хуки коммитов
- Может записать конфигурационные файлы агента и редактора
- Форматирует мигрированный проект

Точное описание изменений зависимостей, переписывания исходного кода и поведения менеджеров пакетов см. в разделе [Правила миграции](./migrate-rules.md).

Большинству проектов после выполнения `vp migrate` потребуются дополнительные ручные правки.

Для обновления до Vitest v5 ознакомьтесь с [настройками совместимости и контрольным списком проверки](./vitest-v5.md) и [руководством по миграции исходного Vitest](https://vitest.dev/guide/migration/). Предварительная проверка определяет исходную версию раннера и среду выполнения Node.js до обновления зависимостей. Сохраните исходный lock-файл и устраните блокирующие замечания перед повторной попыткой.

### Сохранение upstream-импортов в шаблонах и примерах {#keeping-upstream-imports-in-templates-and-examples}

Если в корневом `vite.config.ts` включён `vite-plus/prefer-vite-plus-imports`, добавьте эту запись в `lint.overrides`, чтобы сохранить импорты `vite` и `vitest` в шаблонах и примерах.

```json
{
  "files": ["templates/**", "examples/**"],
  "rules": { "vite-plus/prefer-vite-plus-imports": "off" }
}
```

`vp migrate`, `vp lint --fix` и `vp check --fix` используют это переопределение при переписывании импортов Vite и Vitest. Oxlint сопоставляет шаблоны файлов относительно каталога корневой конфигурации. Более позднее подходящее переопределение может снова включить правило.

Миграция сохраняет зависимости, которые поставляют сохранённые импорты `vitest`, `@vitest/browser` и `@vitest/browser-preview`. Если шаблон за пределами рабочего пространства импортирует `vitest` из корневого проекта, корень сохраняет свою зависимость. Когда миграция удаляет dev-зависимость `tsdown`, она всё равно переписывает импорты с `tsdown` на `vite-plus/pack`.

## Рекомендуемый рабочий процесс {#recommended-workflow}

Перед запуском миграции:

- Для проектов, которые ещё не используют Vite+, сначала обновите Vite до версии 7+ и Vitest до версии 4+, а также electron-vite до версии 6+, если проект его использует
- Убедитесь, что вы понимаете все существующие настройки линтера, форматирования или тестов, которые нужно сохранить

После выполнения миграции:

- Выполните `vp install`
- Выполните `vp check`
- Выполните `vp test`
- Выполните `vp build` (или `vp pack`, если вы собираете библиотеку)

## Промпт для миграции {#migration-prompt}

Просмотрите и скопируйте этот промпт в свой агент для написания кода, чтобы перенести существующий проект на Vite+:

<CopyPrompt :prompt="migrationPrompt" label="Посмотреть промпт для миграции" />

## Обновление с Vite+ 0.3 до 1.0 {#upgrade-from-vite-0-3-to-1-0}

Vite+ 1.0 включает критические изменения из Vitest 5. Ознакомьтесь с [руководством Vite+ по совместимости](./vitest-v5.md) вместе с [руководством по миграции исходного Vitest](https://vitest.dev/guide/migration/).

Сборки библиотек также используют tsdown 0.23. Ознакомьтесь с [правилами миграции конфигурации pack](./migrate-rules.md#pack-configuration) и [примечаниями к выпуску upstream](https://github.com/rolldown/tsdown/releases/tag/v0.23.0), чтобы проверить изменения параметров и новые значения по умолчанию.

Сохраняйте исходные зависимости и lock-файл проекта до тех пор, пока миграция не определит старую версию раннера. Предварительное обновление зависимостей проекта может помешать миграции сохранить поведение v4. Используйте один из следующих способов из корня workspace.

### С глобальным CLI {#with-the-global-cli}

Обновите [глобальный CLI](./upgrade.md#global-vp) до целевого выпуска 1.0, затем выполните `vp migrate --no-interactive`. Для предварительной версии следуйте [инструкциям по установке preview-версии](./upgrade.md#global-vp-preview).

### Без глобального CLI {#without-the-global-cli}

Используйте существующую среду выполнения Node.js, которая соответствует `^22.18.0 || ^24.11.0 || >=26.0.0`. Запустите целевой мигратор через менеджер пакетов, не добавляя его предварительно в проект. Для выпуска `1.12.0`:

::: code-group

```bash [pnpm]
pnpm dlx --package=vite-plus@1.12.0 vp migrate --no-interactive
```

```bash [npm]
npx --package=vite-plus@1.12.0 vp migrate --no-interactive
```

:::

Замените `1.12.0` на целевой выпуск. Для предварительной версии используйте версию из PR и перед командой `vp` передайте `--registry=https://registry-bridge.viteplus.dev` в `pnpm` или `npx`. Явно укажите версию в `--package`, чтобы запустить целевой мигратор, а не старый локальный CLI.

После миграции завершите установку зависимостей и выполните проверку с обновлённым локальным CLI:

::: code-group

```bash [pnpm]
pnpm install
pnpm exec vp check
pnpm exec vp test
pnpm exec vp build
```

```bash [npm]
npm install
npm exec -- vp check
npm exec -- vp test
npm exec -- vp build
```

:::

Используйте `vp pack` вместо `vp build` для библиотеки, которая использует команду pack. Также запустите настроенные наборы тестов для браузера, проверки покрытия и бенчмарков.

### Проверьте обновление {#review-the-upgrade}

Для существующего проекта Vite+ используйте стандартный процесс обновления. Добавьте `--full`, если хотите также повторить настройку проекта. Устраните блокирующие проблемы и проверьте отчёт с указанием конкретных файлов перед фиксацией изменений. Подробнее об области действия каждого режима см. в разделе [Обновление и полная настройка](./migrate-rules.md#upgrade-vs-full-setup).

После того как мигрированный проект успешно пройдёт проверку, [проверьте, можно ли удалить сгенерированные настройки совместимости с v4](./vitest-v5.md#remove-unneeded-compatibility-settings) без изменений в коде или с небольшими локализованными исправлениями. Пока оставьте настройки совместимости, если их удаление требует значительных изменений тестов или вы не можете проверить результат.

Для библиотек после успешного запуска `vp pack` проверьте сгенерированные [настройки совместимости tsdown](#tsdown). Прежде чем принимать новые значения по умолчанию, ознакомьтесь с соответствующими ссылками на документацию и проверьте сгенерированные импорты и объявления с помощью потребителей вашего пакета.

### Промпт для копирования {#copy-promt}

Откройте и предоставьте этот промпт своему агенту для написания кода, чтобы обновить существующий проект Vite+ 0.3:

<CopyPrompt :prompt="upgradePrompt" label="Посмотреть промпт обновления" />

## Миграции для конкретных инструментов {#tool-specific-migrations}

### Vitest

Vitest автоматически мигрируется через `vp migrate`. `vite-plus` повторно экспортирует upstream `vitest@5.1.2` через `vite-plus/test*`, поэтому для тестов в Node.js достаточно одной установки `vite-plus` — теперь больше не нужно устанавливать `vitest` напрямую.

Для режима браузера можно использовать базовую среду выполнения браузера (`@vitest/browser`) и провайдер Preview (`@vitest/browser-preview`), входящие в `vite-plus`. Для использования Playwright или WebDriverIO также потребуется соответствующий подключаемый провайдер (`@vitest/browser-playwright` или `@vitest/browser-webdriverio`) и его peer-зависимость фреймворка (`playwright` или `webdriverio`).

`vp migrate` добавляет провайдер Playwright с версией, соответствующей входящей в комплект версии Vitest, и обеспечивает наличие его peer-зависимости фреймворка. Импортировать его можно из `vite-plus/test/browser-playwright`.

Для WebDriverIO используйте импорт из поддерживаемого сообществом `@vitest/browser-webdriverio`. Миграция восстанавливает устаревшие импорты провайдера Vite+, обеспечивает версию провайдера не ниже `5.0.0` и добавляет переопределение `@vitest/browser`, соответствующее входящей в комплект версии раннера. Последующие обновления провайдера и peer-зависимостей фреймворка выполняйте самостоятельно. См. [Провайдер WebDriverIO от сообщества](./vitest-v5.md#community-webdriverio-provider).

При ручной миграции обновляйте все импорты на `vite-plus/test*` (сопоставляя `vitest/reporters` и `vitest/coverage` с `vite-plus/test/node`, а `vitest/environments`/`vitest/snapshot` — с `vite-plus/test/runtime`, согласно таблице в разделе [Точки входа и пакеты](./vitest-v5.md#entry-points-and-packages)), вместо того чтобы слепо заменять `vitest/*`:

Также проверьте следующие пункты ручной миграции Vitest 4 → 5, которые `vp migrate` только помечает как `REVIEW` (или обрабатывает через временные настройки совместимости v4), даже если команда завершается с кодом `0`:

- **Дополнения пользовательских матчеров и типы jest-dom:** `interface Assertion<T>` превращается в `interface Assertion<R extends void | Promise<void> = void, T = unknown>`, где синхронные методы возвращают `R`, а асинхронные — `Promise<void>`, либо используйте `interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown>` — `Matchers` позволяет избежать конфликтов значений по умолчанию у дженериков. Сохраняйте одинаковые значения по умолчанию параметров типов в объединённых объявлениях (иначе `TS2428`). Обновите `@testing-library/jest-dom` до `>=8.0.0` (диапазон peer-зависимостей Vitest 5) или задайте `skipLibCheck: true`, если `tsc --noEmit` сообщает `TS2428`/`TS2320` в `.d.ts`-файлах `node_modules/@testing-library/jest-dom` / `node_modules/vitest`. Регистрируйте матчеры jest-dom с помощью `import '@testing-library/jest-dom/vitest'` в файле из `test.setupFiles` или в каждом файле тестов, который их использует. Для проверки типов включите TypeScript-файл setup в `tsconfig.json` или добавьте `@testing-library/jest-dom/vitest` в `compilerOptions.types`. Запись в `types` загружает только объявления. Для глобальных переменных в `types` файла `tsconfig.json` используйте `'vite-plus/test/globals'` вместо `'vitest/globals'`, чтобы `vitest` не требовался как прямая зависимость.
- **Асинхронные утверждения без `await`:** `expect(promise).resolves.toBe(...)` внутри не-`async` колбэка (например, внутри `.then(() => { ... })`) приводит к сбою в Vitest 5. Сделайте охватывающую функцию `async` и дождитесь утверждения через `await`. `vp lint` также отмечает это через `typescript/no-floating-promises`, если включён `lint.options.typeCheck`.
- **История моков (`clearMocks`):** Vitest 5 по умолчанию включает `clearMocks: true`. Тестам, которые проверяют вызовы, сделанные в setup или `beforeAll`, нужен `test.clearMocks: false` (который `vp migrate` добавляет как настройку совместимости) или явная настройка моков.
- **Пороги покрытия и версии:** сохраняйте `@vitest/coverage-v8` в точной версии встроенного Vitest (`5.1.2`) и оставляйте `coverage.thresholds.perFile: true` (в Vitest 5 глобальные пороги больше не наследуют `perFile` верхнего уровня). Убедитесь, что проверка покрытия завершается ошибкой, когда покрытие исходного файла падает ниже порога.
- **Приоритет `vitest.config.*`:** `vp migrate` не удаляет существующий `vitest.config.*`. Vitest загружает `vitest.config.*` раньше `vite.config.*`, поэтому перенесите настройки `test` в `vite.config.ts` и удалите `vitest.config.*`, чтобы конфигурация тестов была одна.

```ts
// до
import { describe, expect, it, vi } from 'vitest';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

const { page } = await import('@vitest/browser/context');

// после
import { defineConfig } from 'vite-plus';
import { describe, expect, it, vi } from 'vite-plus/test';
import { playwright } from 'vite-plus/test/browser-playwright';

const { page } = await import('vite-plus/test/browser/context');
```

`vp migrate` сохраняет `declare module 'vitest'` и `declare module '@vitest/browser*'`. Если вы оставляете `declare module 'vitest'`, сохраните прямую зависимость `vitest` в точной версии, встроенной в Vite+. Чтобы удалить её, измените и импорт с побочным эффектом, и дополнение матчеров на `vite-plus/test`, как показано в [руководстве по Vitest 5](./vitest-v5.md#resolve-migration-findings). Сначала проверьте [другие применения, требующие Vitest](./migrate-rules.md#when-vitest-is-directly-required).

### Jest

`vp migrate` не переносит Jest автоматически: он обнаруживает `jest` и `jest.config.*` и выводит предупреждение со ссылкой на это встроенное руководство по пути `node_modules/vite-plus/docs/guide/migrate-jest.md`.

Следуйте [руководству по миграции с Jest](./migrate-jest.md), чтобы перенести `jest.config.*` в `test` в `vite.config.ts`, преобразовать API `jest.*` в `vi`, импортируемый из `vite-plus/test`, перенести `moduleNameMapper` (с привязкой регулярных выражений расширений через `^.*` и абсолютными заменами) и файлы setup, переключить `@testing-library/jest-dom` на `@testing-library/jest-dom/vitest`, заменить типы глобальных переменных `'jest'` в `tsconfig.json` и удалить `jest`, `ts-jest`/`babel-jest`, `@types/jest` и `jest-environment-*`.

### ESLint

`vp migrate` (или `vp migrate --full` в существующем проекте Vite+) преобразует корневую плоскую конфигурацию ESLint (`eslint.config.*`) в блок `lint` в `vite.config.ts` с помощью `@oxlint/migrate` (с `--with-nursery`, чтобы сохранить nursery-правила вроде `no-undef`, и с `--type-aware`, когда корневые файлы `tsconfig*.json` не используют `baseUrl`), удаляет заменённые зависимости ESLint, которые не импортируются файлами проекта, и конфигурационные файлы ESLint во всём рабочем пространстве, а также переписывает сценарии `eslint` на `vp lint`. В монорепозиториях с конфигурациями ESLint уровня пакетов, которые не импортируются корневой конфигурацией, сохраните эти правила для конкретных пакетов перед миграцией и затем добавьте их в корневой `lint.overrides` (если добавить пользовательский блок `lint` перед запуском `vp migrate`, команда оставит преобразованную корневую конфигурацию в `.oxlintrc.json` для ручного объединения).

При ручной миграции плоской конфигурации ESLint:

- **Плагины и пресеты:** Объявляйте встроенные плагины Oxlint в `lint.plugins` (например, `['typescript']`). Категория `correctness` в Oxlint по умолчанию сообщает о предупреждениях (код выхода `0`). Настройка `categories: { correctness: 'error' }` повышает эту категорию до ошибок, но некоторые рекомендованные правила ESLint и TypeScript-ESLint находятся за пределами `correctness` — включая правила `pedantic`/`restriction` (например, `no-fallthrough`, `no-prototype-builtins` и `typescript/no-empty-object-type`) и JS-правила `nursery`, такие как `no-undef` (по умолчанию выключено в Oxlint). Чтобы повторить набор правил ESLint, выполните `vp migrate` (или `vp migrate --full` в существующем проекте Vite+) и просмотрите предупреждения о пропущенных правилах; при ручном переходе изучите действующие правила ESLint для **файлов `.js` и `.ts`** (например, с помощью `eslint --print-config`) и явно настройте поддерживаемые аналоги, сохранив действующую важность и область каждого правила перед отказом от ESLint.
- **Переопределения для JS и TypeScript:** `tseslint.configs.recommended` отключает `no-undef` и другие проверяемые TypeScript JS-правила только для файлов `**/*.{ts,tsx,mts,cts}`. При ручной миграции с неизменёнными пресетами `js.configs.recommended` и `tseslint.configs.recommended` оставьте `'no-undef': 'error'` на верхнем уровне для JS-файлов и отключайте избыточные для TypeScript JS-правила только внутри переопределения `['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts']` в `lint.overrides` (с учётом действующей важности и области в вашем проекте, если вы настраивали эти правила).
- **Линтинг с учётом типов:** Задайте `options: { typeAware: true }` для правил с учётом типов, таких как `typescript/no-floating-promises`. Добавьте `typeCheck: true`, чтобы также запускать проверку типов TypeScript во время `vp lint`.
- **Исключения:** Переносите в верхнеуровневый `lint.ignorePatterns` только глобальные объекты `ignores` из плоской конфигурации ESLint (объекты, содержащие только `ignores` и, необязательно, `name`). Оставляйте ограниченные объекты `ignores` (объекты с другими ключами, такими как `files`, `rules`, `languageOptions`, `plugins` или `settings`) в области действия с помощью `lint.overrides[].excludeFiles`, чтобы они не отключали линтинг для этих файлов во всех остальных правилах. `lint.ignorePatterns` использует сопоставление в стиле gitignore, поэтому шаблоны ESLint, рассчитанные только на корень, например `'config.js'`, совпадают во всех подкаталогах, если не привязать их ведущей косой чертой (`'/config.js'`).
- **Псевдонимы правил TypeScript:** Oxlint создаёт псевдонимы для `typescript/no-unused-vars`, `typescript/no-array-constructor` и `typescript/no-unused-expressions`, сопоставляя их с соответствующими базовыми правилами. Не отключайте базовое правило в переопределении для TypeScript, иначе выключены будут оба правила.
- **Зависимости и сценарии:** Удалите пакеты ESLint (`eslint`, `@eslint/js`, `typescript-eslint`, `eslint-config-prettier` и заменённые плагины ESLint) из `devDependencies`, сохраните `typescript`, удалите `eslint.config.*` и перепишите сценарии `eslint` на `vp lint`, убрав флаги только для ESLint, такие как `--cache`.

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    plugins: ['typescript'],
    categories: {
      correctness: 'error',
    },
    ignorePatterns: ['dist/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
```

Подробности конфигурации и поддержку JS-плагинов см. в [руководстве по `vp lint`](/guide/lint).

### Prettier

`vp migrate` (или `vp migrate --full` в существующем проекте Vite+) выполняет полную миграцию с Prettier: запускает `vp fmt --migrate=prettier`, удаляет старые конфигурационные файлы Prettier (`.prettierrc*`, `prettier.config.*`), убирает `prettier` и `prettier-plugin-*` из `devDependencies`, если их не импортируют файлы проекта, и переписывает сценарии `prettier` в `package.json` на `vp fmt`. Prettier сохраняется, если формат конфигурации не поддерживается или уже существует пользовательский блок `fmt`. Команда также удаляет `eslint-plugin-prettier` и его правило `prettier/prettier` из преобразованной конфигурации линтера. Если ESLint остаётся в проекте и этот плагин установлен, `prettier` и его конфигурационные файлы тоже сохраняются.

Отдельная команда `vp fmt --migrate=prettier` только преобразует конфигурацию Prettier и объединяет её с блоком `fmt` в `vite.config.ts` (и пропускает преобразование, если блок `fmt` уже существует). Убедитесь, что ваши настройки объединены с `fmt` (при пропуске объедините их вручную), прежде чем удалять старые конфигурационные файлы Prettier, зависимости `prettier` и переписывать сценарии в `package.json`.

При ручном переходе:

- **Параметры и значения по умолчанию:** Переместите параметры Prettier в `fmt` в `vite.config.ts` и удалите отдельный конфигурационный файл. Oxfmt по умолчанию использует `printWidth: 100` (в Prettier — `80`) и `sortPackageJson: true` (в Prettier — `false`), поэтому задайте их явно, если хотите сохранить значения по умолчанию Prettier.
- **Шаблоны игнорирования:** Oxfmt по умолчанию загружает `.prettierignore` из текущего рабочего каталога (если не передан `--ignore-path`), поэтому при запуске `vp fmt` из подкаталогов рекомендуется скопировать его записи в `fmt.ignorePatterns` в корневом `vite.config.ts` и удалить `.prettierignore`.
- **Зависимости и сценарии:** Удалите `prettier` и `prettier-plugin-*` из `devDependencies`. Если `lint.jsPlugins` содержит `eslint-plugin-prettier`, удалите эту запись, правило `prettier/prettier` и сам пакет. Перепишите `prettier --write` на `vp fmt`, а `prettier --check` на `vp fmt --check`.

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {
    printWidth: 80,
    singleQuote: true,
    sortPackageJson: false,
    ignorePatterns: ['dist/**'],
  },
});
```

Подробности конфигурации см. в [руководстве по `vp fmt`](/guide/fmt).

### tsup

Переместите параметры `tsup.config.*` в блок `pack` в `vite.config.ts`, удалите `tsup.config.*`, уберите `tsup` из `devDependencies` и перепишите сценарии `tsup` на `vp pack`. Обновите `include` в `tsconfig.json`, если там был указан `tsup.config.ts` (замените его на `vite.config.ts`).

| Параметр `tsup` | Параметр `vp pack` (`tsdown`)                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------- |
| `noExternal`    | `deps.alwaysBundle`                                                                               |
| `external`      | `deps.neverBundle`                                                                                |
| `publicDir`     | `copy`                                                                                            |
| `bundle: false` | `unbundle: true`                                                                                  |
| `outExtension`  | `outExtensions` (получает нормализованный `format`, например `format === 'es'` вместо `'esm'`)  |

Общие параметры, такие как `entry`, `format`, `dts`, `sourcemap`, `clean` и `banner`, переносятся напрямую.

- **Расширения вывода (`fixedExtension: false`):** `vp pack` (tsdown) по умолчанию использует `fixedExtension: true` в Node, выводя `.mjs`/`.d.mts` и `.cjs`/`.d.cts`. Для библиотек с `"type": "module"`, чьи `exports`, `module` или `types` в `package.json` указывают на `./dist/*.js` и `./dist/*.d.ts`, задайте `fixedExtension: false` в `pack` (или обновите `package.json` до `.mjs`/`.d.mts`).
- **Подсказки о сборке (`deps.onlyBundle: false`):** При сборке runtime-зависимости с `deps.alwaysBundle` и `dts: true` задайте `deps.onlyBundle: false`, чтобы отключить подсказки о сборке без появления уведомлений о неиспользуемой точке входа на этапе деклараций.

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    dts: true,
    fixedExtension: false,
    deps: {
      alwaysBundle: ['bundled-pkg'],
      onlyBundle: false,
    },
  },
});
```

Подробности см. в [руководстве по `vp pack`](/guide/pack) и [конфигурации Pack](/config/pack).

### tsdown

`vp migrate` обновляет поддерживаемые статические параметры в блоках `pack` и файлах `tsdown.config.*` для tsdown 0.23. Это также выполняется для существующих проектов Vite+ и пакетов workspace без `--full`. См. [конфигурацию Pack](./migrate-rules.md#pack-configuration), чтобы ознакомиться с соответствиями параметров и случаями, требующими ручной проверки.

Если установленная в проекте версия tsdown старее 0.23 или её не удаётся определить, преобразование сохраняет прежние значения по умолчанию, добавляя `deps.resolveDepSubpath: true` и, если включены проверки ATTW, `attw.profile: 'strict'`, когда эти настройки отсутствуют. Для конфигураций Pack в Vite+ оно читает установленный `vite-plus/dist/toolchain.json`. Это включает файлы `tsdown.config.*`, которые уже импортируют `vite-plus/pack` до того, как миграция перепишет импорты. Автономные конфигурации tsdown используют установленную версию tsdown. Более старые установки Vite+ без этого манифеста сохраняют прежние значения по умолчанию. Проекты, уже использующие tsdown 0.23 или новее, не получают эти значения по умолчанию. Каждая добавленная настройка содержит комментарий `tsdown <0.23 compatibility` со ссылкой на документацию и рекомендациями по удалению. Явно заданные настройки остаются без изменений.

Сохраните эти настройки для первого запуска `vp pack`. После проверки определите, может ли ваш пакет перейти на новые значения по умолчанию:

- Удаление `deps.resolveDepSubpath: true` [сохраняет внешние импорты подмодулей в исходном виде](https://tsdown.ru/options/dependencies#deps-resolvedepsubpath). Проверьте, что потребители могут разрешить сгенерированные импорты.
- Удаление добавленного `attw.profile: 'strict'` выбирает профиль разрешения `esm-only` [профили](https://tsdown.ru/options/lint#profiles). Это отключает проверки разрешения `node10` и CommonJS. Сохраняйте `strict`, если вашему пакету необходимы эти проверки.

Также удаляйте сгенерированный комментарий для каждой принятой настройки. После каждого изменения запускайте `vp pack` и проверки потребителей вашего пакета. Сохраняйте настройку, если вы не можете проверить результат.

Если ваш проект использует `tsdown.config.ts`, переместите его параметры в блок `pack` в `vite.config.ts`:

```ts [tsdown.config.ts] {4-6}
import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts'],
  dts: true,
  format: ['esm', 'cjs'],
});
```

```ts [vite.config.ts] {4-8}
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    entry: ['src/index.ts'],
    dts: true,
    format: ['esm', 'cjs'],
  },
});
```

После слияния удалите `tsdown.config.ts`. Подробную справочную информацию по конфигурации см. в [руководстве по `vp pack`](/guide/pack).

### tsx

Замените команды `tsx` на `vpx` и удалите `tsx` из `devDependencies`, когда он больше нигде не используется:

| Использование `tsx`  | Эквивалент в Vite+                                      |
| -------------------- | ------------------------------------------------------- |
| `tsx <file>`         | `vpx <file>`                                            |
| `tsx watch <file>`   | `vpx --watch <file>` (не `vpx watch` и не `vpx -w`)     |
| `node --import tsx`  | `node --import vite-plus/register`                      |
| `#!/usr/bin/env tsx` | `#!/usr/bin/env vpx`                                    |

- **Shebang-сценарии без глобального `vp`:** Оставляйте `#!/usr/bin/env vpx` — не заменяйте её на `#!/usr/bin/env -S node --import vite-plus/register`. Если `vite-plus` установлен только локально и глобального `vp` нет, запускайте shebang-сценарии через `npm run <script>`, `vp run` или `PATH="$PWD/node_modules/.bin:$PATH" ./scripts/foo.ts` — так же, как работает `#!/usr/bin/env tsx`.

О различиях в компиляторе и режиме наблюдения см. в разделах [Переход с tsx](/guide/vpx#coming-from-tsx) и [Переход с tsx на `vpx`](./migrate-rules.md#tsx-to-vpx).

### lint-staged

Vite+ заменяет lint-staged собственным блоком `staged` в `vite.config.ts`. Команда `vp staged` читает свою конфигурацию из блока `staged` в `vite.config.ts`, а не из отдельных файлов конфигурации lint-staged. Отдельный файл `.lintstagedrc` в формате, отличном от JSON, и файлы `lint-staged.config.*` автоматически не переносятся.

Переместите ваши правила lint-staged в блок `staged`:

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  staged: {
    '*': 'vp check --fix',
  },
});
```

Если существующая политика хуков не управляет этим процессом, `vp migrate` может перенести поддерживаемые правила `lint-staged`, а также удалить старую конфигурацию и зависимость.

Если существующий инструмент для хуков сохраняется, оставьте `lint-staged` на месте до тех пор, пока вручную не перенесёте эту политику хуков.

Подробнее см. в разделе [Хуки коммитов](/guide/commit-hooks) и в справочнике [Конфигурация Staged](/config/staged).

### Инструменты для Git-хуков {#git-hook-tools}

Команда `vp migrate` не выполняет автоматическую конвертацию настроек Husky. Если обнаружен Husky, Vite+ оставляет его хуки, скрипты жизненного цикла, конфигурацию и зависимости без изменений и выводит предупреждение. Вы можете выполнить миграцию проекта вручную, используя [руководство по хукам коммитов](/guide/commit-hooks).

Существующие принадлежащие проекту хуки Vite+ также сохраняются. Рабочий процесс `staged` по умолчанию добавляется только в том случае, если не обнаружено существующей политики хуков. Если проект всё ещё форматирует код с помощью Prettier, используется команда `vp check --fix --no-fmt`, чтобы коммиты не переформатировали файлы через Oxfmt. Команда остаётся `vp check --fix`, если сценарий или задача в `vite.config.ts` запускает `vp fmt` или `vp check` без `--no-fmt`. Она также остаётся, если в `vite.config.ts` есть собственные настройки `fmt` или `check`, либо если миграция не может определить это без выполнения файла, например потому, что он импортирует свои настройки.

Если ваш проект использует `lefthook`, `simple-git-hooks` или `yorkie`, `vp migrate` оставит существующую конфигурацию без изменений и выведет предупреждение. Это произойдёт даже в том случае, если вы согласитесь настроить хуки в интерактивном режиме или передадите флаг `--hooks`.

Чтобы вручную перейти с Husky (или другого инструмента для хуков), выполните следующие шаги по порядку:

1. Скопируйте команды для проиндексированных файлов в `staged` в `vite.config.ts` (заменив команды `oxlint`, `oxfmt`, `eslint` или `prettier` на `vp lint --fix`, `vp fmt` или `vp check --fix`). Сохраняйте без изменений `.lintstagedrc*`, `lint-staged.config.*`, `package.json#lint-staged`, зависимость `lint-staged` и все отдельные инструменты и конфигурации, которые всё ещё вызывает активный хук (например, `oxlint`, `oxfmt`, `eslint` или `prettier`), пока `vp hooks status` не покажет `.vite-hooks/_`, а `git hook run pre-commit` не завершится успешно.
2. Скопируйте скрипты хуков из `.husky/` в `.vite-hooks/`, заменив `lint-staged` на `vp staged` и удалив любую bootstrap-строку Husky v8 (`. "$(dirname -- "$0")/_/husky.sh"`), потому что в `.vite-hooks/` не поставляется `_/husky.sh`. Без изменений переносятся только автономные POSIX `sh`-хуки (например, хуки Husky v9, включая `commit-msg`) с передачей аргументов Git вроде `$1`. Оставляйте `.husky/` как запасной вариант, пока переключение не будет проверено.
3. Удалите `husky` из `package.json` и обновите `"prepare": "vp config"` (никогда не помещайте `--replace-husky` в `prepare`). Удаление `husky` из `package.json` обязательно перед запуском `--replace-husky`.
4. Выполните `vp hooks enable --replace-husky`, чтобы переключить `core.hooksPath` на `.vite-hooks/_`. Учтите, что `--replace-husky` пропускает переключение — при этом всё равно завершаясь с кодом `0` — если действуют защитные механизмы, например связанные worktree; если команда пропущена, восстановите `husky` и `"prepare"` в `package.json` или устраните указанную в сообщении причину перед повторной попыткой.
5. Убедитесь, что `vp hooks status` показывает `.vite-hooks/_`, затем протестируйте хуки с помощью `vp staged` и `git hook run pre-commit` (а также `git hook run commit-msg -- <file>`, если применимо), не создавая тестовых коммитов.
6. Удалите `.husky/`, устаревшие конфигурационные файлы lint-staged (`.lintstagedrc*`, `lint-staged.config.*` или `package.json#lint-staged`), зависимость `lint-staged` и любые отдельные инструменты и конфигурации, которые ранее сохранялись для старого хука (например, `oxlint`, `oxfmt`, `eslint` или `prettier`), только после того, как `vp hooks status` покажет `.vite-hooks/_`, а `git hook run pre-commit` (и другие перенесённые хуки) завершится успешно.

Используйте `vp hooks disable`, если нужно снова отключить хуки в этом клоне. Подробнее о полной настройке хуков Vite+ см. в разделе [Хуки коммитов](/guide/commit-hooks).

## Примеры {#examples}

```bash
# Мигрируем текущий проект
vp migrate

# Мигрируем конкретную директорию
vp migrate my-app

# Запускаем без запросов
vp migrate --no-interactive

# Создаём настройки агента и редактора во время миграции
vp migrate --agent claude --editor zed
```
