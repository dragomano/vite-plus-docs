# Переход с Jest на `vp test` {#migrate-from-jest-to-vp-test}

`vp migrate` не преобразует конфигурацию Jest, API Jest в тестах или пакеты Jest. Команда выводит предупреждение и оставляет файлы Jest на месте, чтобы тесты продолжали работать, пока вы их не перенесёте. Используйте это руководство, чтобы перейти с Jest (`jest`, `ts-jest` или `babel-jest`, `jest-environment-*`) на встроенный в Vite+ раннер Vitest (`vp test`).

Vite+ включает Vitest 5. Импортируйте API тестирования из `vite-plus/test`, чтобы одна установка `vite-plus` предоставляла и среду выполнения, и типы.

## Целевой результат {#target-result}

- В `package.json` есть `vite-plus` (и `typescript`, если вы проверяете типы), но больше нет `jest`, `ts-jest` или `babel-jest`, `@types/jest`, `jest-environment-*` и `@jest/globals`.
- `jest.config.*` и любое поле `jest` в `package.json` удалены после переноса их настроек в `test` в `vite.config.ts`.
- `scripts.test` запускает `vp test` или `vp test run` (например, `"test": "vp test run"`), а не `jest`.
- Тестовые файлы импортируют `describe`, `it` или `test`, `expect`, `vi`, `beforeEach` и хуки из `vite-plus/test`. Ни один файл не ссылается на `jest.*` и не импортирует `@jest/globals`.

## Преобразование `jest.config.*` в `test` в `vite.config.ts` {#convert-jest-config-to-test-in-vite-config-ts}

Удалите `vitest.config.*`, если объединяете настройки в `vite.config.ts`: Vitest разрешает `vitest.config.*` раньше `vite.config.*` и молча игнорирует настройки `test` в `vite.config.ts`, пока существует `vitest.config.*`.

| Параметр Jest                                                                                        | Vitest (`test` в `vite.config.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `testEnvironment: 'jsdom'`                                                                           | `test.environment: 'jsdom'` (`jsdom` должен быть в `devDependencies`)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `testEnvironment: 'node'`                                                                            | `test.environment: 'node'` (значение по умолчанию)                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `setupFiles` + `setupFilesAfterEnv`                                                                  | Оба объединяются в один массив `test.setupFiles` по порядку (сначала записи `setupFiles`, затем записи `setupFilesAfterEnv`). В Vitest нет отдельного ключа `setupFilesAfterEnv`; все `setupFiles` выполняются после установки тестового фреймворка. Преобразуйте `.cjs`-файлы setup в ESM или оставьте их `.cjs`/`.mjs` — Vitest загружает CommonJS-файлы setup, и в них `expect` или глобальные переменные доступны только при `test.globals: true` (в `.ts`/`.mts`-файле setup импортируйте `expect` явно). |
| `transform` (`ts-jest` / `babel-jest`)                                                               | Удалите. Vite+ компилирует TypeScript и JSX нативно, без `ts-jest` и Babel. Если `ts-jest` переопределял параметры `tsconfig`, такие как `module: 'commonjs'`, приведите `tsconfig.json` к ESM (`module: 'ESNext'`, `moduleResolution: 'bundler'`) и удалите эти переопределения.                                                                                                                                                                                                                              |
| `moduleNameMapper`, псевдоним пути (`'^@/(.*)$': '<rootDir>/src/$1'`)                                | `resolve.alias` (применяется и к приложению, и к тестам) или `test.alias`: `{ '@': fileURLToPath(new URL('./src', import.meta.url)) }`. Для алиасов каталогов предпочитайте строковые ключи с точным префиксом.                                                                                                                                                                                                                                                                                                |
| `moduleNameMapper`, регулярное выражение расширения файла (`'\\.svg$': '<rootDir>/test/svgMock.ts'`) | `test.alias: [{ find: /^.*\\.svg$/, replacement: fileURLToPath(new URL('./test/svgMock.ts', import.meta.url)) }]`. **Привязывайте регулярное выражение через `^` и `.*`**: Vite заменяет совпавшую подстроку как строку, поэтому `/\.svg$/` превращает `./logo.svg` в `./test/svgMock.ts.svg` вместо замены всего пути. Храните сопоставления путей в `test.alias`, а не в `resolve.alias`, если моки должны видеть только тесты, чтобы `vp build` по-прежнему собирал реальные ресурсы `.svg`.                |
| `clearMocks` / `restoreMocks`                                                                        | Оставьте оба имени в `test`. В Jest `clearMocks` по умолчанию равен `false`, а в Vitest 5 — `true`. Задайте `clearMocks: false`, если тесты полагаются на историю вызовов из предыдущих этапов.                                                                                                                                                                                                                                                                                                                |
| `resetMocks`                                                                                         | Задайте в `test.mockReset` то же значение. Например, используйте `mockReset: true`, чтобы сбрасывать реализации моков перед каждым тестом.                                                                                                                                                                                                                                                                                                                                                                     |
| `testMatch` / `testRegex` / `roots`                                                                  | Глобы `test.include` / `test.exclude` относительно корня проекта. Не сужайте `include` и не расширяйте `exclude`, чтобы скрыть старые тестовые файлы Jest — преобразуйте каждый тестовый файл.                                                                                                                                                                                                                                                                                                                 |
| `globals: true` (в Jest глобальные переменные включены по умолчанию)                                 | Импортируйте API тестирования из `vite-plus/test` в каждом тестовом файле (рекомендуется). Если вы включаете `test.globals: true` для глобальных `describe`/`it`/`expect`, учтите, что `vi` также глобален во время выполнения, а его тип берётся из `'vite-plus/test/globals'` в `compilerOptions.types` файла `tsconfig.json` — удалите `'jest'` из `types`.                                                                                                                                                 |

## Переписывание вызовов `jest.*` в тестовых файлах {#rewrite-jest-calls-in-test-files}

Импортируйте из `vite-plus/test` и замените `jest` на `vi`:

| Jest                                                                       | Vite+ (`vite-plus/test`)                                                                           |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `jest.fn()`                                                                | `vi.fn()`                                                                                          |
| `jest.spyOn(obj, 'method')`                                                | `vi.spyOn(obj, 'method')`                                                                          |
| `jest.mock('./mod', factory)` / `jest.unmock` / `jest.doMock`              | `vi.mock` / `vi.unmock` / `vi.doMock` (см. примечание о поднятии ниже)                             |
| `jest.isMockFunction(fn)`                                                  | `vi.isMockFunction(fn)`                                                                            |
| `jest.useFakeTimers()` / `jest.useRealTimers()`                            | `vi.useFakeTimers()` / `vi.useRealTimers()`                                                        |
| `jest.advanceTimersByTime(ms)` / `jest.runAllTimers()`                     | `vi.advanceTimersByTime(ms)` / `vi.runAllTimers()`                                                 |
| `jest.clearAllMocks()` / `jest.resetAllMocks()` / `jest.restoreAllMocks()` | `vi.clearAllMocks()` / `vi.resetAllMocks()` / `vi.restoreAllMocks()`                               |
| `jest.requireActual('./mod')`                                              | `vi.importActual('./mod')` (асинхронно — используйте `await` внутри асинхронной фабрики)           |
| `import { ... } from '@jest/globals'`                                      | Импортируйте из `vite-plus/test`                                                                   |
| `toBeCalledWith` / `toBeCalledTimes`                                       | Поддерживаются как псевдонимы; предпочитайте `toHaveBeenCalledWith` / `toHaveBeenCalledTimes`      |
| `jest.setTimeout(ms)`                                                      | Передайте тайм-аут третьим аргументом в `test`/`describe` или задайте `testTimeout` в конфигурации |

**Поднятие моков.** Vitest поднимает `vi.mock` в начало файла. Фабрики не должны ссылаться на переменные верхнего уровня, объявленные через `const`/`let` (используйте `vi.hoisted` или создавайте моки внутри фабрики). Размещайте импорты мокируемых модулей как обычно в начале файла; Vitest пропускает их через реестр моков.

## Пользовательские матчеры и `@testing-library/jest-dom` {#custom-matchers-and-testing-library-jest-dom}

**Настройка во время выполнения.** В TypeScript-файле setup, указанном в `test.setupFiles` (объедините оба списка Jest `setupFiles` и `setupFilesAfterEnv`):

```ts
import '@testing-library/jest-dom/vitest';
import { expect } from 'vite-plus/test';

expect.extend({
  toBePositive(received: number) {
    const pass = typeof received === 'number' && received > 0;
    return { pass, message: () => `expected ${received} to be positive` };
  },
});
```

Используйте точку входа `/vitest` (`@testing-library/jest-dom/vitest`), **а не** `'@testing-library/jest-dom'`: корневая точка входа регистрирует матчеры на глобальном `expect` Jest (и ссылается на глобальный `expect` Jest), поэтому тесты, запущенные через `vp test`, падают с ошибкой `expect is not defined` или без матчеров. Это верно и для jest-dom 6, и для jest-dom 8.

**Типы пользовательских матчеров.** Блок `declare namespace jest` из Jest не дополняет Vitest. Замените устаревшие объявления `Assertion<T> extends CustomMatchers<T>` при переходе на Vitest 5. Первый параметр `Matchers<R, T>` — результат утверждения, второй — полученное значение.

Объявляйте синхронные матчеры с типом возвращаемого значения `R`. Например, `expect(5)` использует `Assertion<void, number>`, поэтому `toBePositive()` ниже возвращает `void` при прямом утверждении. Матчер, который всегда выполняется асинхронно, должен возвращать `Promise<void>`, даже при прямом утверждении.

```ts
import 'vite-plus/test';

declare module 'vite-plus/test' {
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    toBePositive(): R;
  }
}
```

Используйте `vite-plus/test` и для импорта, и для расширения типов, как в примере выше, даже если у пакета есть прямая зависимость от `vitest`.

Проверьте тип возвращаемого значения в TypeScript-тесте с помощью `npm run typecheck`. Эта проверка выявляет случайный `any`, даже если матчер проверяет свои аргументы.

```ts
import { expect, expectTypeOf } from 'vite-plus/test';

expectTypeOf(expect(5).toBePositive()).toEqualTypeOf<void>();
```

`vp lint` сообщает об устаревших шаблонах выше через `vite-plus/vitest-matcher-types`, которое включено по умолчанию, когда в `vite.config.*` есть блок `lint`. Правило ссылается на это руководство, если `tsc --noEmit` не замечает неверный тип результата. Отключите это правило (`'off'`) в `rules` или общем `extends`, либо используйте `overrides` для соответствующих файлов, если намеренно сохраняете объявления совместимости для версии другого тестового раннера.

**`jest-dom` и параметр TypeScript `skipLibCheck`.** Не добавляйте корневые типы `'jest'` и `'@testing-library/jest-dom'` в `compilerOptions.types` файла `tsconfig.json`: они расширяют Jest. Чтобы загрузить объявления матчеров, включите показанный выше файл настройки на TypeScript в `tsconfig.json`. Если TypeScript исключает этот файл, добавьте `@testing-library/jest-dom/vitest` в `compilerOptions.types` и сохраните импорт для выполнения тестов. Если `tsc --noEmit` сообщает о `TS2428` в `node_modules/@testing-library/jest-dom` или `node_modules/vitest`, обновите jest-dom до версии `8.0.0` или новее. В jest-dom версий `6.x` и `7.x` объявлен `Assertion<T = any>`, а в Vitest 5 — `Assertion<R, T>`. Ошибка `TS2320` возможна в любой версии, поскольку `@vitest/browser` объявляет другие сигнатуры для некоторых матчеров jest-dom. В этом случае задайте `compilerOptions.skipLibCheck: true` и проверьте типы матчеров в проверяемых TypeScript файлах `.ts`, включая отрицательные случаи с `@ts-expect-error`. Файлы `.d.ts` для этого не подходят, поскольку `skipLibCheck` их пропускает. Если TypeScript отклоняет допустимые вызовы, например `toHaveTextContent(/pattern/)`, [загружайте типы jest-dom первыми](./vitest-v5.md#review-checklist). Избегайте обходных решений с `@types/jest`.

## Проверка типов, снимки и валидация {#type-check-snapshots-and-validation}

- Оставляйте `typescript` установленным. Удалите `'jest'` из `compilerOptions.types` файла `tsconfig.json`. При `skipLibCheck: false` в проекте должен быть `@types/node`, если тесты используют `process`.
- Проверяйте различия встроенных и внешних снимков. Запускайте `vp test run` с `CI=true`, чтобы тесты падали при отсутствующих или несовпадающих снимках. В POSIX-оболочке используйте `CI=true vp test run`.
- Запустите `npm run typecheck` (`tsc --noEmit`), `vp test run`, `vp lint`, `vp fmt --check` и `vp build` (или `vp pack`) после удаления файлов и пакетов Jest.
