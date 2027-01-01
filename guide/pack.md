# Команда `vp pack` {#pack}

`vp pack` собирает библиотеки для продакшена с помощью [tsdown](https://tsdown.ru/guide/).

## Обзор {#overview}

`vp pack` собирает библиотеки и автономные исполняемые файлы с помощью tsdown. Используйте его для пакетов, предназначенных для публикации, и бинарных файлов. Если вам нужно собрать веб-приложение, используйте `vp build`. `vp pack` включает всё необходимое для сборки библиотек из коробки, включая генерацию файлов деклараций, несколько форматов вывода, карты исходного кода и минификацию.

Подробнее о работе tsdown см. в официальном [руководстве по tsdown](https://tsdown.ru/guide/).

## Использование {#usage}

```bash
vp pack
vp pack src/index.ts --dts
vp pack --watch
```

## Конфигурация {#configuration}

Размещайте настройки упаковки непосредственно в блоке `pack` файла `vite.config.ts`, чтобы вся конфигурация находилась в одном месте. Мы не рекомендуем использовать `tsdown.config.ts` вместе с Vite+.

Подробнее об использовании и настройке `vp pack` см. в [руководстве по tsdown](https://tsdown.ru/guide/) и [документации по файлу конфигурации tsdown](https://tsdown.ru/options/config-file).

Используйте его для настройки:

- [файлов деклараций (`dts`)](https://tsdown.ru/options/dts)
- [форматов вывода](https://tsdown.ru/options/output-format)
- [режима наблюдения](https://tsdown.ru/options/watch-mode)
- [автономных исполняемых файлов](https://tsdown.ru/options/exe#executable)

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    dts: true,
    format: ['esm', 'cjs'],
    sourcemap: true,
  },
});
```

### Расширения вывода, зависимости и баннеры {#output-extensions-dependencies-and-banners}

- **`fixedExtension`:** по умолчанию `true` для Node, что приводит к выводу `.mjs`/`.d.mts` и `.cjs`/`.d.cts`. Установите `fixedExtension: false` в пакетах с `"type": "module"`, чтобы сохранить `.js`/`.d.ts` для ESM вместе с `.cjs`/`.d.cts` для CJS.
- **`deps.alwaysBundle` / `deps.neverBundle`:** принудительно включает определённые пакеты в сборку с помощью `deps.alwaysBundle` (заменяет `noExternal`) или оставляет пакеты внешними с помощью `deps.neverBundle` (заменяет `external`; установите `true`, чтобы сделать внешними все зависимости).
- **`deps.onlyBundle`:** белый список пакетов из `node_modules`, разрешённых в сборке. Установите `deps.onlyBundle: false`, чтобы отключить подсказки о сборке при сборке runtime-зависимости с `deps.alwaysBundle` и `dts: true` (избегает уведомлений о неиспользуемой точке входа на этапе деклараций).
- **`banner`:** добавляет текст (например, заголовок лицензии или shebang) в начало выходных чанков. Принимает строку, `{ js?, css?, dts? }` или функцию `({ format, fileName }) => ...`.

Полный пример см. в [конфигурации Pack](/config/pack#key-options).

### Плагины {#plugins}

Добавьте [плагины tsdown](https://tsdown.dev/advanced/plugins#how-to-use-plugins) в `pack.plugins` в `vite.config.ts`. Чтобы использовать ещё и верхнеуровневый массив `plugins`, применяемый в `vp dev` и `vp build`, запустите `vp pack --from-vite`.

```ts [vite.config.ts]
import SomePlugin from 'some-plugin';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    plugins: [SomePlugin()],
  },
});
```

Чтобы отложить настройку плагинов, используйте [`lazyPlugins`](./troubleshooting.md#slow-config-loading-caused-by-heavy-plugins) в `pack.plugins`. Например, `plugins: lazyPlugins(() => [SomePlugin()])` создаёт плагин в момент, когда tsdown загружает плагины сборки. Это работает как с `--from-vite`, так и без него.

Подробнее о разработке и публикации своего плагина см. в разделе [Плагины tsdown](./writing-plugins.md#tsdown-plugins).

::: details Когда использовать геттер
С приведённым выше массивом `SomePlugin()` выполняется при каждой загрузке `vite.config.ts` любой командой. Если настройка плагина выполняет дорогую работу, например сканирование файлов, используйте геттер, чтобы отложить её до первого обращения к `pack.plugins`. Тогда такие команды, как `vp lint`, смогут загрузить конфигурацию, не создавая плагин.

```ts [vite.config.ts]
import SomePlugin from 'some-plugin';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    get plugins() {
      return [SomePlugin()];
    },
  },
});
```

Статический импорт всё равно загружается вместе с конфигурацией. Каждое обращение к `pack.plugins` снова вызывает `SomePlugin()`. Если вы объединяете два блока `pack` через `mergeConfig`, объединение может вызвать настройку плагина раньше времени.
:::

## Файлы деклараций {#declaration-files}

При включённом `dts` tsdown выбирает генератор деклараций. Он использует `typescript` проекта или Oxc, если в tsconfig включён `isolatedDeclarations`.

Если `typescript` не установлен, `vp pack` генерирует декларации компилятором `tsrs`, который Vite+ поставляет для линтинга с учётом типов. Эта поддержка экспериментальная. tsrs читает параметры компилятора только из файла tsconfig, поэтому `dts.compilerOptions` и `dts.tsconfigRaw` требуют `typescript`.

Чтобы использовать tsrs и в том случае, когда в проекте установлен `typescript`, задайте генератор. Тогда `vp pack` использует поставляемый Vite+ `tsrs` и выводит то же предупреждение об экспериментальности. Чтобы использовать другую установку `tsrs`, задайте `dts.tsrs.moduleUrl`. Предупреждение об экспериментальности от плагина деклараций при этом сохраняется.

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    dts: { generator: 'tsrs' },
  },
});
```

## Автономные исполняемые файлы {#standalone-executables}

`vp pack` также может собирать автономные исполняемые файлы с помощью экспериментальной опции [`exe`](https://tsdown.ru/options/exe#executable) из tsdown.

Используйте эту возможность, если хотите распространять CLI или другой инструмент на базе Node.js в виде нативного исполняемого файла, который может запускаться без отдельной установки Node.js.

```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    entry: ['src/cli.ts'],
    exe: true,
  },
});
```

Поддержка создания исполняемых файлов встроена в Vite+, поэтому отдельно устанавливать `@tsdown/exe` не требуется.

Сборка исполняемых файлов использует поддержку [Single Executable Applications](https://nodejs.org/api/single-executable-applications.html) в Node.js и требует Node.js версии 25.7.0 или новее. Если команда `vp pack --exe` сообщает о неподдерживаемой версии, переключите активную среду выполнения с помощью `vp env use 26`.

Подробную информацию о настройке пользовательских имён файлов, встроенных ресурсов и кроссплатформенных целевых платформ см. в официальной [документации по исполняемым файлам tsdown](https://tsdown.ru/options/exe#executable).

## Объединение CSS {#css-bundling}

Команда `vp pack` может преобразовывать и объединять CSS (включая CSS-модули и оптимизации с помощью [Lightning CSS](https://lightningcss.dev/)) для ваших точек входа. Эта возможность встроена в Vite+, поэтому отдельно устанавливать `@tsdown/css` или `lightningcss` не требуется — всё работает «из коробки».

## Импорт ресурсов {#asset-imports}

`vp pack` не обрабатывает запросы импорта ресурсов Vite вроде `?raw` и `?url`, поэтому импорт вида `./icon.svg?raw` не собирается. Импорты CSS `?inline` работают благодаря встроенной поддержке CSS.

Чтобы импортировать файл как строку, добавьте [`unplugin-raw`](https://github.com/unplugin/unplugin-raw) в [`pack.plugins`](#plugins):

```ts [vite.config.ts]
import Raw from 'unplugin-raw/rolldown';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    plugins: [Raw()],
  },
});
```
