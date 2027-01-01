# Конфигурация Run {#run-config}

Вы можете настроить Vite Task через раздел `run` в файле `vite.config.ts`. Подробнее о запуске сценариев и задач с помощью Vite+ см. в документации по [`vp run`](/guide/run).

`vp run` читает экспортируемые вами настройки `run`, включая настройки, возвращаемые асинхронной функцией конфигурации. Хуки плагинов Vite не могут добавлять или изменять задачи. Если задачи определяет плагин, перенесите их в `run.tasks`.

<!-- prettier-ignore -->
```ts [vite.config.ts]
import { defineConfig } from 'vite-plus';

export default defineConfig({
  run: {
    enablePrePostScripts: true,
    cache: {/* ... */},
    tasks: {/* ... */},
  },
});
```

## `run.enablePrePostScripts`

- **Тип:** `boolean`
- **По умолчанию:** `true`

Определяет, следует ли автоматически запускать сценарии `preX` и `postX` из `package.json` как хуки жизненного цикла при выполнении сценария `X`.

Если параметр включён (по умолчанию), запуск сценария, например `test`, автоматически выполнит `pretest` перед ним и `posttest` после него, если они определены в `package.json`.

```ts [vite.config.ts]
export default defineConfig({
  run: {
    enablePrePostScripts: false, // Отключить pre/post хуки жизненного цикла
  },
});
```

::: warning
Этот параметр можно задавать только в корневом файле `vite.config.ts` рабочего пространства. Указание его в конфигурации отдельного пакета приведёт к ошибке.
:::

## `run.bail`

- **Тип:** `boolean`
- **По умолчанию:** `true`

Определяет, останавливает ли сбой задачи запуск. Когда параметр включён (по умолчанию), `vp run` завершает ещё выполняющиеся задачи и не запускает новые после сбоя.

Установите его в `false`, чтобы продолжить выполнение остальных задач, как это делает [`vp run --no-bail`](/guide/run#failures). Задачи, зависящие от сбойной задачи, всё равно не запускаются, а запуск завершается с ненулевым кодом.

```ts [vite.config.ts]
export default defineConfig({
  run: {
    bail: false, // Продолжать выполнение остальных задач после сбоя
  },
});
```

`--bail`, `--no-bail` и переменная окружения `VP_RUN_BAIL` переопределяют этот параметр.

::: warning
Этот параметр можно задавать только в корневом файле `vite.config.ts` рабочего пространства. Указание его в конфигурации отдельного пакета приведёт к ошибке.
:::

## `run.cache`

- **Тип:** `boolean | { scripts?: boolean, tasks?: boolean, remote?: { url?: string, headers?: Record<string, string | undefined> } }`
- **По умолчанию:** `{ scripts: false, tasks: true }`

Управляет тем, кэшируются ли результаты задач и воспроизводятся ли они при последующих запусках.

```ts [vite.config.ts]
export default defineConfig({
  run: {
    cache: {
      scripts: true, // Кэшировать сценарии из package.json (по умолчанию: false)
      tasks: true, // Кэшировать определения задач (по умолчанию: true)
      remote: {
        url: 'https://cache.example.com/projects/my-app',
      },
    },
  },
});
```

Значение `cache: true` включает кэширование как задач, так и сценариев, а `cache: false` отключает оба вида кэширования.

Кэшируемые сценарии из `package.json` используют настройки кэша по умолчанию. В сценариях нельзя задать `cache.env` или `cache.untrackedEnv`, поэтому команда наследует только [неотслеживаемые по умолчанию переменные окружения](#cache-untrackedenv). Инструменты с [кооперативным отслеживанием](/guide/automatic-data-tracking#cooperative-tracking) по-прежнему отслеживают переменные, о которых сообщают. Например, кэшируемый сценарий с `vp build` отслеживает `VITE_*` и `NODE_ENV`, а с `vp pack` — переменные с [настроенными префиксами](/config/pack#environment-variables). Оба сценария можно оставить в `package.json`. Если команда должна напрямую наследовать другие переменные, перенесите её из `package.json` в [задачу](#run-tasks) с явным `command`.

::: warning
Не кэшируйте сценарии из `package.json`, у которых есть побочные эффекты, например `publish` или `deploy`. При попадании в кэш Vite Task пропускает команду и воспроизводит её вывод в терминале. Запускайте такие сценарии через `vp run --no-cache <script>` или определите их как задачи с [`cache: false`](#cache).
:::

::: warning
Этот параметр можно задавать только в корневом файле `vite.config.ts` рабочего пространства. Указание его в конфигурации отдельного пакета приведёт к ошибке.
:::

### `run.cache.remote`

- **Тип:** `{ url?: string, headers?: Record<string, string | undefined> }`

::: warning Экспериментальная функция
Удалённое кэширование — экспериментальная функция, которая сейчас предназначена для обмена результатами задач между запусками CI (обмен с машинами разработчиков пока не поддерживается). Параметры конфигурации, поведение среды выполнения и HTTP API могут измениться.
:::

Настраивает [удалённое кэширование](/guide/remote-caching), чтобы `vp run` мог обмениваться кэшированными результатами задач между запусками CI.

Когда настроена удалённая конечная точка (через `run.cache.remote.url` или `VP_REMOTE_CACHE_URL`), `vp run` по умолчанию работает в режиме `read` (скачивает попадания в кэш, ничего не отправляя). Включите отправку в доверенном CI с помощью `VP_REMOTE_CACHE=read-write` или `--remote-cache read-write`, либо отключите удалённое кэширование режимом `off`. Ошибки удалённого кэша не являются фатальными; подробности можно посмотреть с помощью `vp run --last-details`.

```ts [vite.config.ts]
export default defineConfig({
  run: {
    cache: {
      remote: {
        url: 'https://cache.example.com/projects/my-app',
        headers: {
          'CF-Access-Client-Id': process.env.CF_ACCESS_CLIENT_ID,
          'CF-Access-Client-Secret': process.env.CF_ACCESS_CLIENT_SECRET,
        },
      },
    },
  },
});
```

### `run.cache.remote.url`

- **Тип:** `string`

HTTP- или HTTPS-конечная точка пространства имён удалённого кэша (например, `https://cache.example.com/projects/my-app`).

Необязательна, если в окружении задана `VP_REMOTE_CACHE_URL`. Если заданы обе, `VP_REMOTE_CACHE_URL` переопределяет `run.cache.remote.url`.

### `run.cache.remote.headers`

- **Тип:** `Record<string, string | undefined>`

Дополнительные HTTP-заголовки, которые отправляются при всех запросах удалённого кэша (и при чтении, и при отправке). Записи со значением `undefined` опускаются, а пустые строки (`''`) сохраняются.

Никогда не вставляйте секреты в `vite.config.ts` в открытом виде. Для учётных данных либо передавайте переменные окружения `VP_REMOTE_CACHE_HEADER_<NAME>` напрямую, либо читайте `process.env` в `vite.config.ts` (незаданные переменные равны `undefined` и опускаются автоматически):

```ts [vite.config.ts]
headers: {
  'CF-Access-Client-Id': process.env.CF_ACCESS_CLIENT_ID,
  'CF-Access-Client-Secret': process.env.CF_ACCESS_CLIENT_SECRET,
  Authorization: process.env.REMOTE_CACHE_TOKEN
    ? `Bearer ${process.env.REMOTE_CACHE_TOKEN}`
    : undefined,
}
```

Заголовки также можно задать или переопределить через переменные окружения `VP_REMOTE_CACHE_HEADER_<NAME>`, где подчёркивания заменяются на дефисы (например, `VP_REMOTE_CACHE_HEADER_CF_ACCESS_CLIENT_ID` отправляет `CF-Access-Client-Id`). Переменные окружения переопределяют совпадающие записи в `run.cache.remote.headers`.

Задание заголовка `Authorization` отключает автоматическую аутентификацию GitHub Actions OIDC. Задание заголовков, связанных с транспортом и формированием сообщения (например, `Host`, `Content-Type`, `Content-Length` или `Transfer-Encoding`), приводит к ошибке конфигурации, поскольку ими управляет HTTP-клиент.

## `run.tasks`

- **Тип:** `Record<string, Task | string | string[]>`

Определяет задачи, которые можно запускать с помощью команды `vp run <task>`.

В качестве сокращённой записи значение задачи может быть напрямую задано строкой команды или массивом строк команд:

```ts [vite.config.ts]
tasks: {
  build: 'vp build',
  check: ['vp lint', 'vp build'],
}
```

Это эквивалентно конфигурации, где задано только поле `command`:

```ts [vite.config.ts]
tasks: {
  build: { command: 'vp build' },
  check: { command: ['vp lint', 'vp build'] },
}
```

Используйте объектную форму, если задаче требуются дополнительные поля, такие как `cache`, `dependsOn` или `cwd`.

### `command`

- **Тип:** `string | string[]`

Определяет команду, которую необходимо выполнить для задачи.

::: info
Vite Task сам разбирает простые команды и цепочки `&&`, не передавая их в оболочку, поэтому они ведут себя одинаково на всех платформах. Другие синтаксические конструкции оболочки, например каналы или перенаправления, могут вести себя по-разному на разных платформах.
:::

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'vp build',
  },
}
```

Массив запускает каждую запись как отдельную команду последовательно, что эквивалентно их объединению через `&&`. Это **не** способ разбить одну команду на отдельные argv-токены — запись `['vp', 'build']` попытается выполнить сначала команду `vp` без аргументов, а затем команду `build`, вместо выполнения `vp build`.

```ts [vite.config.ts]
tasks: {
  check: {
    // Две команды, выполняемые по порядку
    command: ['vp lint', 'vp build'],
  },
  bad: {
    // Неверно: это НЕ `vp build`, а сначала `vp`, затем `build`
    command: ['vp', 'build'],
  },
}
```

Каждая задача, определённая в `vite.config.ts`, должна содержать собственное поле `command`. Нельзя определять задачу с одним и тем же именем одновременно в `vite.config.ts` и `package.json`.

Элементы массива, а также цепочки `&&` без других синтаксических конструкций оболочки автоматически разделяются на независимо кэшируемые подзадачи. См. раздел [Составные команды](/guide/run#compound-commands).

### `dependsOn`

- **Тип:** `Array<string | { task: string, from: DependsOnFrom }>`
- **По умолчанию:** `[]`

Параметр `from` принимает типы зависимостей `"dependencies"`, `"devDependencies"`, `"peerDependencies"` или массив этих значений, например `["dependencies", "devDependencies"]`.

Список задач, которые должны успешно завершиться до запуска текущей задачи.

```ts [vite.config.ts]
tasks: {
  deploy: {
    command: 'deploy-script --prod',
    dependsOn: ['build', 'test'],
  },
}
```

Зависимости могут ссылаться на задачи из других пакетов с помощью формата `package#task`:

```ts [vite.config.ts]
dependsOn: ['@my/core#build', '@my/utils#lint'];
```

Используйте объектную форму `{ task: string, from: DependsOnFrom }`, чтобы ссылаться на задачи из всех зависимостей:

```ts [vite.config.ts]
tasks: {
  test: {
    command: 'vp test',
    dependsOn: [{ task: 'build', from: ['dependencies', 'devDependencies'] }],
  },
}
```

В приведённом выше примере Vite Task анализирует прямые `dependencies` и `devDependencies` пакета, в котором объявлена задача, и запускает задачу `build` в каждой зависимости, где она определена. Пакеты без задачи `build` пропускаются.

Подробности о взаимодействии явных и топологических зависимостей см. в разделе [Зависимости задач](/guide/run#task-dependencies).

### `cache`

- **Тип:** `boolean | { env?: string[], untrackedEnv?: string[], input?: Array<...>, output?: Array<...>, remote?: boolean }`
- **По умолчанию:** `true`

Определяет, следует ли кэшировать задачу и как именно это делать. Кэширование выполняется с настройками по умолчанию, если `cache` опущен, равен `true` или является пустым объектом `{}`.

Используйте объектную форму, чтобы настроить кэширование задачи с помощью [`cache.env`](#cache-env), [`cache.untrackedEnv`](#cache-untrackedenv), [`cache.input`](#cache-input), [`cache.output`](#cache-output) и [`cache.remote`](#cache-remote):

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'node build.mjs',
    cache: {
      env: ['NODE_ENV'],
      input: [{ auto: true }, '!dist/**'],
    },
  },
}
```

Установите для `cache` значение `false` для задач, которые никогда не должны кэшироваться, например для серверов разработки:

```ts [vite.config.ts]
tasks: {
  dev: {
    command: 'vp dev',
    cache: false,
  },
}
```

### `cache.env`

- **Тип:** `string[]`
- **По умолчанию:** `[]`

Переменные окружения, включаемые в отпечаток кэша. При изменении значения любой из указанных переменных выполняется инвалидизация кэша.

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'node build.mjs',
    cache: {
      env: ['NODE_ENV'],
    },
  },
}
```

Поддерживаются шаблоны с подстановочными знаками и шаблоны-исключения с `!`: `VITE_*` соответствует всем переменным, начинающимся с `VITE_`, а `!VITE_SECRET` исключает переменную `VITE_SECRET` из совпадения.

Для `vp build` Vite сообщает о переменных окружения Vite через [автоматическое отслеживание](/guide/automatic-data-tracking#cooperative-tracking). Не добавляйте сюда `VITE_*` или `NODE_ENV` для стандартной сборки Vite, если только в вашем проекте нет дополнительной логики сборки, которую Vite не может отслеживать. `vp pack` таким же образом сообщает о переменных с [настроенными префиксами](/config/pack#environment-variables).

```bash
$ NODE_ENV=development vp run build    # первый запуск
$ NODE_ENV=production vp run build     # промах кэша: значение env 'NODE_ENV' изменилось
```

### `cache.untrackedEnv`

- **Тип:** `string[]`
- **По умолчанию:** см. ниже

Переменные окружения, передаваемые процессу задачи, но **не** включаемые в отпечаток кэша. Изменение их значений не приводит к инвалидизации кэша.

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'node build.mjs',
    cache: {
      untrackedEnv: ['CI', 'GITHUB_ACTIONS'],
    },
  },
}
```

`untrackedEnv` принимает те же шаблоны с подстановочными знаками и шаблоны-исключения с `!`, что и [`cache.env`](#cache-env).

Не добавляйте переменную в `untrackedEnv`, если её значение влияет на результат выполнения задачи. Если инструмент отчётности о кэше отслеживает переменную через [автоматическое отслеживание](/guide/automatic-data-tracking#cooperative-tracking), не добавляйте её ни в `env`, ни в `untrackedEnv`.

Системные переменные окружения, переменные инструментов и `VP_*` по умолчанию передаются без отслеживания. Полный список см. в [`DEFAULT_UNTRACKED_ENV`](https://github.com/voidzero-dev/vite-task/blob/e551e4071492ff8558eed5aa3e86c9b61c64a0dc/crates/vt_graph/src/config/mod.rs#L477) и [`vp_untracked_env_vars`](https://github.com/voidzero-dev/vite-plus/blob/main/packages/cli/binding/src/cli/mod.rs#L270).

По умолчанию в список не входят переменные платформы, контейнеров и учётных данных, например `GITHUB_*`, `VERCEL_*`, `NEXT_*`, `DOCKER_*` или `*_TOKEN`. Добавьте каждую переменную, которую читает задача, в `env`, если её значение влияет на результат задачи, или в `untrackedEnv`, если оно не влияет.

Переменные, связанные с цветами, такие как `FORCE_COLOR`, `NO_COLOR`, `COLORTERM`, `TERM` и `TERM_PROGRAM`, требуют явной записи в `env` или `untrackedEnv`. Если `FORCE_COLOR` отсутствует в обоих списках, Vite Task устанавливает `FORCE_COLOR=1`, чтобы кэшированные логи сохраняли цветовое оформление. При отображении цвета автоматически удаляются, если терминал не поддерживает их вывод.

### `cache.input`

- **Тип:** `Array<string | { auto: boolean } | { pattern: string, base: "workspace" | "package" }>`
- **По умолчанию:** `[{ auto: true }]` (определяется автоматически)

Vite Task автоматически определяет, какие файлы использует команда. Подробности и случаи, когда необходимо добавить ручную настройку, см. в разделе [Автоматическое отслеживание данных](/guide/automatic-data-tracking).

**Исключение файлов** из автоматического отслеживания:

```ts [vite.config.ts]
tasks: {
  lint: {
    command: 'vp lint',
    cache: {
      // Используйте `{ auto: true }` для автоматического формирования отпечатка (по умолчанию).
      // Не давать каталогу `dist` задачи сборки влиять на эту задачу.
      input: [{ auto: true }, '!dist/**'],
    },
  },
}
```

**Явное указание файлов** без автоматического отслеживания:

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'vp build',
    cache: {
      input: ['src/**/*.ts', 'vite.config.ts'],
    },
  },
}
```

**Разрешение шаблонов относительно корня рабочего пространства** с использованием объектной формы:

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'vp build',
    cache: {
      input: [
        { auto: true },
        { pattern: 'shared-config/**', base: 'workspace' },
      ],
    },
  },
}
```

Поле `base` является обязательным и определяет, относительно чего разрешается glob-шаблон:

- `"package"`: относительно каталога пакета
- `"workspace"`: относительно корня рабочего пространства

**Полное отключение отслеживания файлов**, чтобы кэш зависел только от команды и переменных окружения:

```ts [vite.config.ts]
tasks: {
  greet: {
    command: 'node greet.mjs',
    cache: {
      input: [],
    },
  },
}
```

::: tip
Строковые glob-шаблоны по умолчанию разрешаются относительно каталога пакета. Используйте объектную форму с `base: "workspace"`, чтобы разрешать их относительно корня рабочего пространства.
:::

### `cache.output`

- **Тип:** `Array<string | { auto: boolean } | { pattern: string, base: "workspace" | "package" }>`
- **По умолчанию:** автоматическое отслеживание записи

Vite Task автоматически архивирует файлы, созданные при успешном выполнении задачи, и восстанавливает их при попадании в кэш.

Если `output` не указан, Vite Task использует автоматическое отслеживание записи для выбора этих файлов. Glob-шаблон вывода, например `dist/**`, захватывает подходящие файлы, существующие на момент завершения задачи. Используйте glob-шаблон для [генераторов, пропускающих неизменённые файлы](/guide/automatic-data-tracking#generators-that-skip-unchanged-files).

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'node build.mjs',
    cache: {
      output: ['dist/**', '!dist/cache/**'],
    },
  },
}
```

Используйте `{ auto: true }`, чтобы сохранить автоматическое отслеживание записи и одновременно добавить явные шаблоны выходных файлов.

Это полезно, когда задача создаёт файлы, которые не должны восстанавливаться из кэша, например журнал отладки:

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'node build.mjs',
    cache: {
      output: [{ auto: true }, '!build.log'],
    },
  },
}
```

Если задача записывает файлы за пределами своего пакета, используйте объектную форму с `base: "workspace"`:

```ts [vite.config.ts]
tasks: {
  build: {
    command: 'node build.mjs',
    cache: {
      output: [
        'dist/**',
        { pattern: 'shared-artifacts/**', base: 'workspace' },
      ],
    },
  },
}
```

Установите `output: []`, чтобы отключить восстановление выходных файлов для задачи, взятой из кэша:

```ts [vite.config.ts]
tasks: {
  report: {
    command: 'node scripts/report.mjs',
    cache: {
      output: [],
    },
  },
}
```

В отличие от `cache: false`, `output: []` по-прежнему позволяет Vite Task вычислять отпечаток задачи. При попадании в кэш Vite Task пропускает выполнение команды и воспроизводит её вывод в терминале. Используйте это для локальных кэшей, когда выходные файлы задачи уже существуют и не требуют восстановления.

### `cache.remote`

- **Тип:** `boolean`
- **По умолчанию:** `true`

Определяет, участвует ли эта задача в экспериментальном [удалённом кэшировании](/guide/remote-caching), когда удалённый кэш настроен.

Задайте `remote: false`, чтобы задача оставалась кэшируемой локально, но не читала и не записывала удалённый кэш:

```ts [vite.config.ts]
tasks: {
  'local-setup': {
    command: 'node scripts/local-setup.mjs',
    cache: {
      remote: false,
    },
  },
}
```

### `cwd`

- **Тип:** `string`
- **По умолчанию:** корневой каталог пакета

Рабочий каталог для задачи, задаваемый относительно корневого каталога пакета.

```ts [vite.config.ts]
tasks: {
  'test-e2e': {
    command: 'vp test',
    cwd: 'tests/e2e',
  },
}
```
