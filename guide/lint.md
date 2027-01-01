# Команда `vp lint` {#lint}

`vp lint` и `vp check` используют ту версию Oxlint, которая поставляется с Vite+. Отдельная установка `oxlint` в вашем проекте эту версию не меняет.

## Обзор {#overview}

`vp lint` основан на [Oxlint](https://oxc.rs/docs/guide/usage/linter.html) — линтере из экосистемы Oxc. Oxlint разработан как быстрая замена ESLint для большинства фронтенд-проектов и включает встроенную поддержку основных правил ESLint, а также множества популярных правил сообщества.

Используйте `vp lint` для линтинга проекта, а `vp check` — для одновременного форматирования, линтинга и проверки типов.

## Использование {#usage}

```bash
vp lint
vp lint --fix
vp lint --type-aware
```

## Конфигурация {#configuration}

Размещайте конфигурацию линтинга непосредственно в блоке `lint` корневого `vite.config.ts`, чтобы вся конфигурация оставалась в одном месте. Мы не рекомендуем использовать `oxlint.config.ts` или `.oxlintrc.json` с Vite+.

`vp lint` находит конфигурацию, начиная с рабочего каталога, поэтому каталоги пакетов без собственного блока `lint` используют корневую конфигурацию. Относительные аргументы с путями к файлам сохраняют своё значение. Используйте [`lint.overrides`](/guide/monorepo#root-config-with-overrides) для правил, специфичных для файла или пакета, вместо добавления блоков `lint` в конфигурации пакетов.

`vp check` использует блок `lint` из корневой конфигурации workspace, если он существует, в том числе при запуске из каталога пакета. Конфигурации пакетов не могут заменять эти настройки `lint` в `vp check`.

Явный вызов `vp lint -c <path>` или `vp lint --config <path>` выбирает другую конфигурацию. В противном случае Oxlint находит ближайший файл `vite.config.*` с блоком `lint`. Поддерживаются расширения `.js`, `.mjs`, `.ts`, `.cjs`, `.mts` и `.cts`. Вложенные конфигурации не переопределяют настройки для отдельных файлов.

Подробную информацию о наборе правил, параметрах настройки и совместимости см. в [документации Oxlint](https://oxc.rs/docs/guide/usage/linter.html).

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    ignorePatterns: ['dist/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
```

По умолчанию категория `correctness` в Oxlint сообщает о **предупреждениях** (`'warn'`, код выхода `0`). Настройка `categories: { correctness: 'error' }` повышает эту категорию до ошибок, но некоторые рекомендованные правила ESLint и TypeScript-ESLint находятся за пределами `correctness` — включая правила `pedantic`/`restriction` (например, `no-fallthrough`, `no-prototype-builtins` и `typescript/no-empty-object-type`) и JS-правила `nursery`, такие как `no-undef` (по умолчанию выключено в Oxlint). Чтобы повторить набор правил ESLint, выполните `vp migrate` (или `vp migrate --full` в существующем проекте Vite+) и просмотрите предупреждения о пропущенных правилах; при ручном переходе изучите действующие правила ESLint для **файлов `.js` и `.ts`** (например, с помощью `eslint --print-config`) и явно настройте поддерживаемые аналоги, сохранив действующую важность и область каждого правила перед отказом от ESLint. Например, с неизменёнными пресетами `js.configs.recommended` и `tseslint.configs.recommended` (где `tseslint.configs.recommended` отключает `no-undef` и другие проверяемые TypeScript JS-правила только для файлов `**/*.{ts,tsx,mts,cts}`) оставьте `'no-undef': 'error'` на верхнем уровне для JS-файлов и отключайте избыточные для TypeScript JS-правила только внутри переопределения `['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts']`.

Oxlint создаёт псевдонимы для `typescript/no-unused-vars`, `typescript/no-array-constructor` и `typescript/no-unused-expressions`, сопоставляя их с соответствующими базовыми правилами. Не отключайте базовое правило в переопределении для TypeScript, поскольку отключение базового правила отключает оба.

### Пользовательские типы матчеров Vitest {#vitest-custom-matcher-types}

Когда в `vite.config.*` есть блок `lint`, Vite+ по умолчанию включает `vite-plus/vitest-matcher-types`. Он сообщает об объявлениях пользовательских матчеров Jest и несовместимых дополнениях `Assertion`/`Matchers` из Vitest 5, включая устаревшую форму `Assertion<T> extends CustomMatchers<T>`. Для синхронных матчеров объявляйте `Matchers<R>` и возвращайте `R`. Используйте `Matchers<R, T>`, если объявлению нужен полученный тип `T`. Интерфейс только с асинхронными матчерами может опустить оба параметра и возвращать `Promise<void>` из каждого метода. См. разделы [Переход с Jest](/guide/migrate-jest#custom-matchers-and-testing-library-jest-dom) и [Типы матчеров Vitest 5](/guide/vitest-v5).

Во время поэтапной миграции правило разрешает объявления матчеров Jest, пока сценарий в ближайшем `package.json` запускает Jest, например через `jest --ci` или `vp exec jest --ci`. Корень рабочего пространства может выбрать пакет с помощью `jest --projects` или буквальной записи `projects` в корневом `package.json` либо конфигурации Jest. Путь к каталогу или объект проекта с `rootDir` может выбрать пакет, у которого нет собственной конфигурации Jest. Правило также распознаёт пути к конфигурационным файлам пакетов и префикс `<rootDir>`. Оно никогда не выполняет конфигурацию. Если корень запускает Jest, а выбор пакетов неясен, правило разрешает объявления Jest только в пакетах, у которых есть собственная конфигурация Jest и нет сценария `vp test`. В таком пакете правило всё равно проверяет объявления Vitest, а в других пакетах, перешедших на `vp test`, — объявления Jest. Оставшиеся зависимости `jest` или `@types/jest` сами по себе не отключают проверку.

Правило проверяет объявления синтаксически, поэтому также выявляет неверный тип результата матчера, когда обычная команда `tsc --noEmit` проходит, потому что вызывающий код отбрасывает результат. Оно не включает линтинг с учётом типов и не выполняет переписывание несвязанных импортов. Переиспользуемые пакеты, поддерживающие несколько версий Vitest, сохраняют свои объявления совместимости. Установите `'vite-plus/vitest-matcher-types': 'off'`, чтобы явно отключить правило. Запись в `extends` управляет унаследованной конфигурацией; запись в `overrides` управляет соответствующими ей файлами.

## Линтинг с учётом типов {#type-aware-linting}

Мы рекомендуем включать одновременно `options.typeAware` и `options.typeCheck` в блоке `lint`:

- `options.typeAware: true` включает правила линтинга с учётом типов, которым нужна информация о типах TypeScript (например, `typescript/no-floating-promises`)
- `options.typeCheck: true` также сообщает об ошибках типов компилятора TypeScript во время `vp lint` и `vp check`

Vite+ использует [tsrs](https://github.com/oxc-project/tsrs) — порт компилятора TypeScript 7, написанный на Rust. Его исполняемый файл `tsrs-lint` даёт Oxlint доступ к информации о типах и позволяет выполнять проверку типов непосредственно через `vp lint` и `vp check`.

## JS-плагины {#js-plugins}

Если вы переходите с ESLint и всё ещё зависите от нескольких важных ESLint-плагинов на JavaScript, Oxlint предоставляет [поддержку JS-плагинов](https://oxc.rs/docs/guide/usage/linter/js-plugins), которая поможет сохранить их работоспособность на время завершения миграции.

JS-плагины также позволяют [писать собственные правила](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html) для Oxlint.

### Написание собственных правил {#writing-your-own-rules}

Импортируйте API для создания плагинов из `vite-plus/lint/plugins`:

```js [lint/my-plugin.js]
import { definePlugin, defineRule } from 'vite-plus/lint/plugins';

const noFoo = defineRule({
  meta: { messages: { noFoo: 'Do not name things "foo".' } },
  create(context) {
    return {
      Identifier(node) {
        if (node.name === 'foo') {
          context.report({ node, messageId: 'noFoo' });
        }
      },
    };
  },
});

export default definePlugin({
  meta: { name: 'my' },
  rules: { 'no-foo': noFoo },
});
```

Зарегистрируйте его в `lint.jsPlugins` и включите его правила:

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    jsPlugins: ['./lint/my-plugin.js'],
    rules: {
      'my/no-foo': 'error',
    },
  },
});
```

Для тестирования правил `RuleTester` доступен из `vite-plus/lint/plugins-dev`.

Обе точки входа повторно экспортируют копию, поставляемую вместе с Vite+. Поэтому API всегда соответствует встроенному в Vite+ Oxlint.

Используйте их вместо добавления `@oxlint/plugins` или `oxlint` в качестве прямой зависимости. Отдельно закреплённая версия может рассинхронизироваться с линтером, который загружает ваш плагин. Кроме того, она не будет разрешаться из файла плагина при строгой структуре pnpm, если каждый пакет, содержащий плагин, не объявляет её в зависимостях.

`vp migrate` автоматически переписывает существующие импорты `oxlint` и `@oxlint/plugins`. См. [Импорты JS-плагинов Oxlint](/guide/migrate-rules#oxlint-js-plugin-imports). Правило `vite-plus/prefer-vite-plus-imports` сообщает о любых импортах, которые появились снова.

У пользователей плагина, опубликованного в npm, может не быть Vite+. См. раздел [Плагины Oxlint](./writing-plugins.md#oxlint-plugins).
