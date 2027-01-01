# Разработка плагинов

В проекте Vite+ можно разработать плагин для Vite, Vitest, Rolldown, tsdown или Oxlint и опубликовать его для всех пользователей соответствующего инструмента. Здесь показано, как объявить зависимости, чтобы плагин работал и в проектах без Vite+.

## Обзор {#overview}

Ваш репозиторий использует инструменты из комплекта Vite+. В публикуемых файлах ссылайтесь на оригинальные пакеты: у пользователей может не быть `vite-plus`.

- **Исходный код:** в публикуемых файлах импортируйте из оригинального пакета, например `vite`. Избегайте импортов из `vite-plus`.
- **`peerDependencies`:** укажите оригинальный пакет и все версии, которые поддерживает плагин. Пользователи смогут установить плагин с любой из этих версий.
- **`devDependencies`:** установите версию, которую использует Vite+. При установке плагина пользователями пакетные менеджеры игнорируют это поле.

| Плагин   | Откуда импортировать | Что объявить для пользователей     | Что установить в репозитории      |
| -------- | -------------------- | ---------------------------------- | --------------------------------- |
| Vite     | `vite`               | `vite` в `peerDependencies`        | `vite` как алиас Vite+            |
| Vitest   | `vitest`             | `vitest` в `peerDependencies`      | `vitest` и `vite` как алиас Vite+ |
| Rolldown | `rolldown`           | `rolldown` в `peerDependencies`    | `rolldown`                        |
| tsdown   | `tsdown`             | `tsdown` в `peerDependencies`      | `tsdown`                          |
| Oxlint   | `@oxlint/plugins`    | `@oxlint/plugins` в `dependencies` | Дополнительные пакеты не нужны    |

В файлах, которые вы не публикуете, например в `vite.config.ts` и тестах, можно импортировать из `vite-plus`.

::: warning Сначала объявите оригинальный пакет
`vp pack` оставляет пакеты из `dependencies` и `peerDependencies` внешними. Если `vite` указан только в `devDependencies`, `vp pack` скопирует типы Vite в ваши файлы объявлений.

Правило линтинга [`vite-plus/prefer-vite-plus-imports`](./migrate-rules.md#source-rewrite-rules), которое включает `vp migrate`, тоже читает эти поля. Если пакет не объявляет в них `vitest` или `@oxlint/plugins`, `vp check --fix` перенаправит импорты этой зависимости на `vite-plus`.
:::

## Настройка пакета {#set-up-the-package}

Создайте пакет из шаблона библиотеки, который использует [`vp pack`](./pack.md) для сборки:

```bash
vp create vite:library --directory vite-plugin-hello
```

Для существующего плагина запустите [`vp migrate`](./migrate.md). Команда сохраняет диапазоны версий из `peerDependencies` и импорты из объявленных там оригинальных пакетов.

В примерах на этой странице используются pnpm и его каталог зависимостей. Для других пакетных менеджеров см. раздел [Ручная установка](./local-cli.md#manual-installation).

## Плагины Vite {#vite-plugins}

Добавьте `vite` в оба поля. В `devDependencies` используйте тот же алиас ядра Vite+, который уже указан в переопределениях:

```json [package.json]
{
  "name": "vite-plugin-hello",
  "peerDependencies": {
    "vite": "^8.0.0"
  },
  "devDependencies": {
    "vite": "catalog:",
    "vite-plus": "catalog:"
  }
}
```

`vp create` и `vp migrate` добавляют записи каталога и переопределения в `pnpm-workspace.yaml`. Пример этого файла есть в разделе [Плагины Vitest](#vitest-plugins).

::: warning Укажите диапазон версий явно
Не используйте `catalog:` для `vite` в `peerDependencies`. В каталоге записан алиас Vite+, поэтому опубликованный пакет потребует от пользователей установить `@voidzero-dev/vite-plus-core`.
:::

В плагине импортируйте из `vite`:

```ts [src/index.ts]
import type { Plugin } from 'vite';

export function hello(): Plugin {
  return {
    name: 'vite-plugin-hello',
    transform(code, id) {
      if (id.endsWith('.hello')) {
        return `export default ${JSON.stringify(code)};`;
      }
    },
  };
}
```

Избегайте импортов из `vite/rolldown`: эта точка входа есть только в ядре Vite+. Для типов Rolldown используйте `import type { Rolldown } from 'vite'`.

В тестах импортируйте API Vite из `vite`, а API тестирования — из `vite-plus/test`:

```ts [tests/index.test.ts]
import { build } from 'vite';
import { expect, test } from 'vite-plus/test';

import { hello } from '../src/index.ts';

test('loads .hello files', async () => {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [hello()],
    build: {
      write: false,
      rolldownOptions: { input: 'tests/fixture/main.js' },
    },
  });

  expect(JSON.stringify(result)).toContain('Hello from the fixture');
});
```

Тестовый пример должен использовать импортированную строку, поскольку Vite удаляет неиспользуемые значения из результата сборки:

```js [tests/fixture/main.js]
import message from './message.hello';

console.log(message);
```

В этом примере файл `tests/fixture/message.hello` содержит строку `Hello from the fixture`.

## Плагины Vitest {#vitest-plugins}

Эти шаги подходят для плагинов с хуком [`configureVitest`](https://vitest.dev/api/advanced/plugin), пользовательских матчеров, репортёров и других пакетов, которые импортируют `vitest`.

Закрепите версию `vitest`, которую показывает `vp toolchain vitest`, в `devDependencies` и переопределениях. Добавьте в `devDependencies` алиас `vite`. Без него pnpm до версии 11.18.0 может установить оригинальный Vite и вторую копию Vitest.

```json [package.json]
{
  "name": "vitest-plugin-hello",
  "peerDependencies": {
    "vitest": "^5.0.0"
  },
  "devDependencies": {
    "vite": "catalog:",
    "vite-plus": "catalog:",
    "vitest": "catalog:"
  }
}
```

```yaml [pnpm-workspace.yaml]
catalog:
  vite: npm:@voidzero-dev/vite-plus-core@<core-version>
  vite-plus: <vite-plus-version>
  vitest: <vitest-version>
overrides:
  vite@*: 'catalog:'
  vitest@*: 'catalog:'
```

В исходном коде импортируйте из `vitest` и объявляйте типы для `vitest`:

```ts [src/index.ts]
import { expect } from 'vitest';

declare module 'vitest' {
  interface Matchers<R, T> {
    toBeHello: () => R;
  }
}

expect.extend({
  toBeHello(received: unknown) {
    return {
      pass: received === 'hello',
      message: () => `expected ${String(received)} ${this.isNot ? 'not ' : ''}to be "hello"`,
    };
  },
});
```

В тестах этого пакета тоже импортируйте API тестирования из `vitest`. `vp test` по-прежнему запускает их на версии Vitest из комплекта Vite+. При импорте из `vite-plus/test` ваши типы могут быть недоступны, если pnpm установит [две копии Vitest](./migrate-rules.md#declarations-that-tests-still-use).

Пользователи импортируют пакет в [файле настройки](https://vitest.dev/config/setupfiles), который регистрирует матчер и его типы для всех тестов:

```ts [vitest.setup.ts]
import 'vitest-plugin-hello';
```

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./vitest.setup.ts'],
  },
});
```

## Плагины Rolldown {#rolldown-plugins}

Vite+ включает Rolldown, но не устанавливает пакет `rolldown`. Добавьте пакет версии, которую показывает `vp toolchain rolldown`. Тогда тесты будут использовать ту же версию Rolldown, что и `vp build` и `vp pack`:

```json [package.json]
{
  "name": "rolldown-plugin-hello",
  "peerDependencies": {
    "rolldown": "^1.0.0"
  },
  "peerDependenciesMeta": {
    "rolldown": {
      "optional": true
    }
  },
  "devDependencies": {
    "rolldown": "<rolldown-version>",
    "vite-plus": "catalog:"
  }
}
```

```ts [src/index.ts]
import type { Plugin } from 'rolldown';

export function hello(): Plugin {
  return {
    name: 'rolldown-plugin-hello',
    transform: {
      filter: { id: /\.hello$/ },
      handler(code) {
        return { code: `export default ${JSON.stringify(code)};`, moduleType: 'js' };
      },
    },
  };
}
```

Пользователи могут добавить этот плагин в `plugins` в Rolldown, Vite и Vite+, а также в [`pack.plugins`](./pack.md#plugins). Необязательная зависимость в `peerDependencies` подходит плагину, который импортирует из `rolldown` только типы. Пользователям Vite+ не придётся устанавливать вторую копию Rolldown. Без `rolldown` типы плагина недоступны, и при выключенном `skipLibCheck` TypeScript сообщит об ошибке TS2307. Если ваш код импортирует из `rolldown` значения, удалите `peerDependenciesMeta`.

## Плагины tsdown {#tsdown-plugins}

tsdown поддерживает все плагины Rolldown. Если ваш плагин использует только хуки Rolldown, следуйте инструкциям в разделе [Плагины Rolldown](#rolldown-plugins).

Плагин, который читает или меняет конфигурацию tsdown, использует [хуки tsdown](https://tsdown.dev/advanced/plugins#tsdown-specific-hooks) `tsdownConfig` и `tsdownConfigResolved` и нуждается в типах `tsdown`. Vite+ включает tsdown, но не устанавливает пакет `tsdown`. Добавьте пакет версии, которую показывает `vp toolchain tsdown`:

```json [package.json]
{
  "name": "tsdown-plugin-hello",
  "peerDependencies": {
    "tsdown": "^0.23.0"
  },
  "peerDependenciesMeta": {
    "tsdown": {
      "optional": true
    }
  },
  "devDependencies": {
    "tsdown": "<tsdown-version>",
    "vite-plus": "catalog:"
  }
}
```

```ts [src/index.ts]
import type { TsdownPlugin } from 'tsdown';

export function hello(): TsdownPlugin {
  return {
    name: 'tsdown-plugin-hello',
    tsdownConfig() {
      return { define: { __HELLO__: JSON.stringify('Hello from the plugin') } };
    },
  };
}
```

Как и у плагинов Rolldown, зависимость в `peerDependencies` необязательна, чтобы пользователям Vite+ не пришлось устанавливать вторую копию tsdown. Без пакета типы недоступны. Диапазон `^0.23.0` охватывает только выпуски ветки 0.23. Расширьте его, когда добавите поддержку следующей минорной версии.

Пользователи добавляют этот плагин в `plugins` файла `tsdown.config.ts` или в [`pack.plugins`](./pack.md#plugins) в Vite+. Если плагин указан в массиве `plugins` верхнего уровня в `vite.config.ts`, хук `tsdownConfig` не запускается даже с `vp pack --from-vite`.

Тесты могут использовать tsdown из комплекта Vite+:

```ts [tests/index.test.ts]
import { build } from 'vite-plus/pack';
import { expect, test } from 'vite-plus/test';

import { hello } from '../src/index.ts';

test('defines __HELLO__', async () => {
  const { bundles } = await build({
    config: false,
    entry: 'tests/fixture/index.js',
    logLevel: 'silent',
    write: false,
    clean: false, // Сохранить файлы, которые `vp pack` записал в `dist`.
    plugins: [hello()],
  });

  expect(JSON.stringify(bundles[0]?.chunks)).toContain('Hello from the plugin');
});
```

В этом примере файл `tests/fixture/index.js` содержит `export const message = __HELLO__;`.

## Плагины Oxlint {#oxlint-plugins}

Если правила используются только в вашем репозитории, см. раздел [Написание собственных правил](./lint.md#writing-your-own-rules). Чтобы опубликовать правила, импортируйте из `@oxlint/plugins` и [добавьте пакет в `dependencies`](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html):

```json [package.json]
{
  "name": "oxlint-plugin-hello",
  "dependencies": {
    "@oxlint/plugins": "^1.43.0"
  },
  "devDependencies": {
    "vite-plus": "catalog:"
  }
}
```

```ts [src/index.ts]
import { definePlugin, defineRule } from '@oxlint/plugins';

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
  meta: { name: 'hello' },
  rules: { 'no-foo': noFoo },
});
```

Тесты могут использовать Oxlint из комплекта Vite+:

```ts [tests/index.test.ts]
import { RuleTester } from 'vite-plus/lint/plugins-dev';
import { describe, it } from 'vite-plus/test';

import plugin from '../src/index.ts';

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester().run('no-foo', plugin.rules['no-foo']!, {
  valid: ['const bar = 1;'],
  invalid: [{ code: 'const foo = 1;', errors: [{ messageId: 'noFoo' }] }],
});
```

## Проверка публикуемого пакета {#test-the-published-package}

Переопределения подменяют `vite` и `vitest` во всех пакетах репозитория, поэтому тестовый проект в том же workspace проверяет только версии из комплекта Vite+. Чтобы проверить, что получат пользователи, соберите пакет и [создайте архив](./package-management/pack.md):

```bash
vp pack
vp pm pack
```

Затем установите архив в приложение за пределами репозитория, которое не использует Vite+:

```bash
npm install -D vite ../vite-plugin-hello/vite-plugin-hello-0.0.0.tgz
```

Добавьте плагин в конфигурацию приложения и используйте значение из файла `.hello`. Иначе сборка может пройти даже при неработающем плагине:

```ts [vite.config.ts]
import { defineConfig } from 'vite';
import { hello } from 'vite-plugin-hello';

export default defineConfig({
  plugins: [hello()],
});
```

```js [src/main.js]
import message from './message.hello';

document.body.textContent = message;
```

После запуска `npx vite build` текст из `message.hello` должен появиться в `dist`.

Проверьте самую раннюю и самую новую версии в диапазоне `peerDependencies`. Если при установке появляется `@voidzero-dev/vite-plus-core` или файл в `dist` импортирует `vite-plus`, ещё раз проверьте диапазон версий и импорты.
