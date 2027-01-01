# Команда `vp test` {#test}

`vp test` запускает тесты с помощью [Vitest](https://vitest.dev).

Vite+ зависит от Vitest `5.1.2`, который требует Node `^22.18.0 || ^24.11.0 || >=26.0.0`. Для существующих проектов следуйте инструкциям [Обновление до Vitest 5](./vitest-v5.md) перед обновлением зависимостей.

`vp test` сначала разрешает Vitest из зависимостей `vite-plus`, а затем из вашего проекта.

## Обзор {#overview}

`vp test` основан на [Vitest](https://vitest.dev/), поэтому вы получаете тестовый раннер, созданный специально для экосистемы Vite, который повторно использует вашу конфигурацию и плагины Vite, поддерживает ожидания в стиле Jest, снапшоты и отчёты о покрытии, а также корректно работает с современными проектами на ESM, TypeScript и JSX.

Импортируйте API тестирования из `vite-plus/test` вместо `vitest`, чтобы хватало одной установки `vite-plus` и не нужно было устанавливать `vitest` напрямую:

```ts [src/example.test.ts]
import { describe, expect, it, vi } from 'vite-plus/test';
```

Во время выполнения `vp test` всё ещё может разрешать встроенный `vitest` (а плоские установщики вроде `npm` могут поднять его на верхний уровень), поэтому оставшиеся импорты `'vitest'` могут незаметно проходить тесты, но ломаться при проверке TypeScript или в строгих менеджерах пакетов вроде pnpm — всегда переписывайте импорты тестов на `'vite-plus/test'` при удалении `vitest`.

Для подмодулей `vite-plus/test/browser*`, предназначенных для работы в браузере, см. раздел [Миграция с Vitest](/guide/migrate#vitest).

:::info
`vp test` всегда запускает встроенную команду Vitest. Если в вашем проекте также определён сценарий `test` в `package.json`, используйте `vp run test`, когда требуется запустить именно этот сценарий. См. раздел [Встроенные команды и сценарии](/guide/run#built-in-commands-vs-scripts).
:::

## Использование {#usage}

```bash
vp test
vp test watch
vp test run --coverage
```

::: info
В отличие от Vitest в его стандартном виде, `vp test` по умолчанию не остаётся в режиме наблюдения. Используйте `vp test`, когда нужен обычный запуск тестов, и `vp test watch`, когда хотите перейти в режим наблюдения.
:::

## Конфигурация {#configuration}

Размещайте настройки тестирования непосредственно в блоке `test` файла `vite.config.ts`, чтобы вся конфигурация находилась в одном месте. Мы не рекомендуем использовать `vitest.config.ts` вместе с Vite+.

::: warning Файл `vitest.config.*` имеет приоритет над `vite.config.ts`
Vitest ищет `vitest.config.*` раньше `vite.config.*` и игнорирует блок `test` в `vite.config.ts`, если существует файл `vitest.config.ts`, `vitest.config.mts` или `vitest.config.js`. Команда `vp migrate` не объединяет и не удаляет `vitest.config.ts`. При переносе настроек в `vite.config.ts` также удалите `vitest.config.*`.
:::

### Дополнения матчеров и типы глобальных переменных {#matcher-augmentations-and-globals-types}

- Объявляйте типы пользовательских матчеров для `expect.extend` в `Matchers<R, T>` или `Assertion<R, T>` внутри `declare module 'vite-plus/test'` в файле с `import 'vite-plus/test'`. Используйте `declare module 'vitest'` только для [тестов, которые по-прежнему используют типы `vitest`](./migrate-rules.md#declarations-that-tests-still-use), с прямой зависимостью от точной версии `vitest`, встроенной в Vite+, и для [публикуемых матчеров](./writing-plugins.md#vitest-plugins).
- Чтобы зарегистрировать матчеры jest-dom во время выполнения, добавьте `import '@testing-library/jest-dom/vitest'` в файл, указанный в `test.setupFiles`, или в каждый файл тестов, который их использует. Корневая точка входа предназначена для Jest. Для проверки типов включите TypeScript-файл setup в `tsconfig.json` или добавьте `@testing-library/jest-dom/vitest` в `compilerOptions.types`. Запись в `types` загружает только объявления. Обновление до `@testing-library/jest-dom` 8 согласует его peer-зависимость `vitest` с Vitest 5.
- Если тесты используют глобальные `test`, `expect` или `vi` с `test.globals: true`, добавьте `"vite-plus/test/globals"` в `compilerOptions.types` файла `tsconfig.json` вместо `"vitest/globals"`.

Переходите с Jest? См. раздел [Переход с Jest на `vp test`](./migrate-jest.md).

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
```

Полное описание параметров конфигурации Vitest доступно в [документации по конфигурации Vitest](https://vitest.dev/config/).

## Режим браузера {#browser-mode}

`vp install` не загружает браузеры, которые Vitest использует в [режиме браузера](https://vitest.dev/guide/browser/) с Playwright. Чтобы загружать их после каждой установки, добавьте `playwright install` в сценарий `prepare`. Например, для Chromium в headless-режиме:

```json [package.json]
{
  "scripts": {
    "prepare": "vp config && playwright install --only-shell chromium"
  }
}
```

Так запускается Playwright самого проекта, поэтому устанавливается та ревизия браузера, которую ожидают ваши тесты. Если загрузка завершается ошибкой, `vp install` тоже завершается ошибкой.

Yarn 2+ не запускает `prepare` при установке. В приватных проектах с Yarn 2+ используйте вместо него `postinstall`.

Для других браузеров и параметров см. [документацию Playwright по браузерам](https://playwright.dev/docs/browsers). Для CI и контейнеров см. [Тесты в режиме браузера](/guide/docker#browser-mode-tests-vitest-playwright).
