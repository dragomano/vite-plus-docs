# vp dedupe {#vp-dedupe}

Сокращает количество дублирующихся записей зависимостей с помощью выбранного менеджера пакетов.

```bash
vp dedupe
vp dedupe --check
vp dedupe --lockfile-only
vp dedupe --offline --ignore-scripts
```

## Параметры {#options}

| Параметр           | Описание                                                     | Примечания                                    |
| ------------------ | ------------------------------------------------------------ | --------------------------------------------- |
| `--check`          | Проверяет, внесёт ли дедупликация изменения.                 |                                               |
| `--lockfile-only`  | Обновляет lock-файл без установки зависимостей.              | С `--check` lock-файл остаётся без изменений. |
| `--prefer-offline` | Использует закэшированные пакеты, когда они доступны.        | Отсутствующие пакеты загружаются из реестра.  |
| `--offline`        | Использует только пакеты, уже находящиеся в кэше.            | Имеет приоритет над `--prefer-offline`.       |
| `--ignore-scripts` | Не запускает lifecycle-скрипты.                              |                                               |
| `--silent`         | Подавляет вывод Vite+ и запрашивает тихий вывод инструмента. |                                               |

## Совместимость {#compatibility}

- **npm:** `npm dedupe`. `--lockfile-only` сопоставляется с `--package-lock-only`. Vite+ отклоняет сочетание `--check` с `--lockfile-only`, потому что npm пропускает сравнение дерева зависимостей. Он также отклоняет `--check` с `--silent`, потому что npm сообщает об изменениях только в своём выводе, а не в коде выхода.
- **pnpm:** `pnpm dedupe`.
- **Yarn Classic:** Запасной вариант: `yarn install`.
- **Yarn Modern:** `yarn dedupe`. `--ignore-scripts` сопоставляется с `--mode skip-build`. `--lockfile-only` сопоставляется с `--mode update-lockfile` и имеет приоритет, если заданы оба параметра.
- **Bun:** 1.4 или новее: `bun dedupe`. Более ранние версии используют `bun install` как запасной вариант.

| Параметр           | npm         | pnpm           | Yarn Classic | Yarn Modern | Bun             | Примечания |
| ------------------ | ----------- | -------------- | ------------ | ----------- | --------------- | ---------- |
| `--check`          | Да          | Да             | Нет          | Да          | 1.4 или новее   |            |
| `--lockfile-only`  | 8 или новее | 8.14 или новее | Нет          | 3 или новее | 1.4 или новее   |            |
| `--prefer-offline` | Да          | 8.14 или новее | Да           | Нет         | 1.4.1 или новее |            |
| `--offline`        | Да          | 8.14 или новее | Да           | Нет         | 1.4.1 или новее |            |
| `--ignore-scripts` | Да          | 8.8 или новее  | Да           | 3 или новее | Да              |            |
| `--silent`         | Да          | Да             | Да           | Нет         | Да              |            |

Vite+ отклоняет неподдерживаемые параметры до запуска менеджера пакетов, в том числе когда иначе перешёл бы к запасной команде `install`.

Если передать Vite+ одновременно `--offline` и `--prefer-offline`, он передаёт Yarn Classic только `--offline`. Если `.yarnrc` включает `prefer-offline`, Yarn всё равно может загружать отсутствующие пакеты из реестра.

## Нативные параметры {#native-options}

Список нативных параметров: [npm dedupe](https://docs.npmjs.com/cli/v11/commands/npm-dedupe), [pnpm dedupe](https://pnpm.io/cli/dedupe), [Yarn dedupe](https://yarnpkg.com/cli/dedupe), [Yarn Classic install](https://classic.yarnpkg.com/en/docs/cli/install) и [Bun dedupe](https://bun.com/docs/pm/cli/dedupe). Для запасного варианта Bun см. [Bun install](https://bun.com/docs/pm/cli/install). Чтобы передать эти параметры через Vite+, см. [Нативные аргументы](./#native-arguments).
