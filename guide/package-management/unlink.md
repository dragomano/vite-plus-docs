# vp unlink {#vp-unlink}

Удаляет нативные ссылки менеджера пакетов, созданные для локальной разработки.

```bash
vp unlink my-library
```

## Параметры {#options}

Необязательное имя пакета или каталог передаётся менеджеру. `-r, --recursive` запрашивает удаление связей во всех рабочих пространствах, где это поддерживается.

| Параметр          | Описание                                             | Примечания |
| ----------------- | ---------------------------------------------------- | ---------- |
| `-r, --recursive` | Удаляет связи в каждом пакете рабочего пространства. |            |

## Совместимость {#compatibility}

- **npm:** `npm unlink`.
- **pnpm:** `pnpm unlink`.
- **Yarn Classic:** `yarn unlink`.
- **Yarn Modern:** 3 или новее: `yarn unlink`. Более ранние версии выводят предупреждение и пропускают выполнение.
- **Bun:** `bun unlink`.

| Параметр          | npm             | pnpm | Yarn Classic | Yarn Modern | Bun | Примечания                                 |
| ----------------- | --------------- | ---- | ------------ | ----------- | --- | ------------------------------------------ |
| `-r, --recursive` | 8.1.0 или новее | Да   | Нет          | 3 или новее | Нет | npm включает корень рабочего пространства. |

Поведение операнда и обновления манифеста определяется нативным менеджером. Команда не удаляет пакеты из [глобального хранилища](./global-packages) Vite+.

## Нативные параметры {#native-options}

Список нативных параметров: [npm unlink](https://docs.npmjs.com/cli/v11/commands/npm-uninstall), [pnpm unlink](https://pnpm.io/cli/unlink), [Yarn unlink](https://yarnpkg.com/cli/unlink), [Yarn Classic unlink](https://classic.yarnpkg.com/en/docs/cli/unlink) и [Bun unlink](https://bun.com/docs/pm/cli/link). Чтобы передать эти параметры через Vite+, см. [Нативные аргументы](./#native-arguments).
