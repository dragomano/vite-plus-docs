# Интеграция с IDE {#ide-integration}

Vite+ поддерживает VS Code, Zed и семейство JetBrains IDE через настройки, специфичные для редактора, которые `vp create` и `vp migrate` могут автоматически записать в ваш проект.

## VS Code

Для комфортной работы с Vite+ в VS Code установите [Vite Plus Extension Pack](https://marketplace.visualstudio.com/items?itemName=VoidZero.vite-plus-extension-pack). В настоящее время он включает:

- `Oxc` для форматирования и линтинга через `vp check`
- `Vitest` для запуска тестов через `vp test`

При создании или миграции проекта Vite+ предлагает записать конфигурацию редактора для VS Code.

Вы также можете настроить конфигурацию VS Code вручную:

```json [.vscode/extensions.json]
{
  "recommendations": ["VoidZero.vite-plus-extension-pack"]
}
```

```json [.vscode/settings.json]
{
  "editor.defaultFormatter": "oxc.oxc-vscode",
  "[javascript]": { "editor.defaultFormatter": "oxc.oxc-vscode" },
  "[javascriptreact]": { "editor.defaultFormatter": "oxc.oxc-vscode" },
  "[typescript]": { "editor.defaultFormatter": "oxc.oxc-vscode" },
  "[typescriptreact]": { "editor.defaultFormatter": "oxc.oxc-vscode" },
  "oxc.disableNestedConfig": true,
  "oxc.fmt.disableNestedConfig": true,
  "editor.formatOnSave": true,
  "editor.formatOnSaveMode": "file",
  "editor.codeActionsOnSave": {
    "source.fixAll.oxc": "explicit"
  }
}
```

Это задаёт единый форматтер по умолчанию для всего проекта и включает автоматическое исправление кода с помощью Oxc при сохранении. Блоки переопределения для отдельных языков (`[javascript]`, `[typescript]` и т. д.) необходимы, поскольку VS Code отдаёт приоритет пользовательским настройкам `[language]` перед настройкой `editor.defaultFormatter` на уровне рабочей области — без них глобальная конфигурация Prettier будет использоваться вместо заданного форматтера. Параметры `oxc.disableNestedConfig` и `oxc.fmt.disableNestedConfig` не позволяют вложенным конфигурациям Oxlint и Oxfmt отличаться от корневой конфигурации Vite+. Vite+ использует `formatOnSaveMode: "file"`, поскольку Oxfmt не поддерживает частичное форматирование.

Если `vp` есть в вашем `PATH` и вы хотите, чтобы панель NPM Scripts в VS Code использовала `vp run`, задайте раннер сценариев в настройках VS Code или в `.vscode/settings.json` проекта:

```json [.vscode/settings.json]
{
  "npm.scriptRunner": "vp"
}
```

## Zed

Для комфортной работы с Vite+ в Zed установите расширение [oxc-zed](https://github.com/oxc-project/oxc-zed) из каталога расширений Zed. Оно предоставляет возможности форматирования и линтинга через `vp check`.

При создании или миграции проекта Vite+ предложит выбрать, нужно ли записать конфигурацию редактора для Zed.

Чтобы обновить старые настройки Vite+, выполните `vp migrate --editor zed` и выберите **Merge**. Если в `formatter` указан только Oxfmt или Oxfmt, а затем `source.fixAll.oxc`, Merge использует `code_actions_on_format`, чтобы один раз запустить Oxlint перед Oxfmt.

Merge учитывает общепроектное `"source.fixAll.oxc": false` в `code_actions_on_format`, если язык явно не включает это действие. Когда действие отключено, Merge оставляет массив `formatter` без изменений, поэтому любое действие Oxlint в нём по-прежнему выполняется на прежнем месте.

При объединении сохраняются пользовательские последовательности форматирования. Prettier остаётся включённым для языков, где он настроен. Если в вашей последовательности `source.fixAll.oxc` выполняется после Oxfmt, перенесите его перед Oxfmt, чтобы форматтер включал исправления.

Вы также можете настроить конфигурацию Zed вручную:

```json [.zed/settings.json]
{
  "lsp": {
    "oxlint": {
      "initialization_options": {
        "settings": {
          "run": "onType",
          "fixKind": "safe_fix"
        }
      }
    },
    "oxfmt": {
      "initialization_options": {
        "settings": {
          "fmt.disableNestedConfig": true,
          "run": "onSave"
        }
      }
    }
  },
  "languages": {
    "JavaScript": {
      "format_on_save": "on",
      "prettier": { "allowed": false },
      "code_actions_on_format": { "source.fixAll.oxc": true },
      "formatter": [{ "language_server": { "name": "oxfmt" } }]
    },
    "JSX": {
      "format_on_save": "on",
      "prettier": { "allowed": false },
      "code_actions_on_format": { "source.fixAll.oxc": true },
      "formatter": [{ "language_server": { "name": "oxfmt" } }]
    },
    "TypeScript": {
      "format_on_save": "on",
      "prettier": { "allowed": false },
      "code_actions_on_format": { "source.fixAll.oxc": true },
      "formatter": [{ "language_server": { "name": "oxfmt" } }]
    },
    "TSX": {
      "format_on_save": "on",
      "prettier": { "allowed": false },
      "code_actions_on_format": { "source.fixAll.oxc": true },
      "formatter": [{ "language_server": { "name": "oxfmt" } }]
    },
    "Vue.js": {
      "format_on_save": "on",
      "prettier": { "allowed": false },
      "code_actions_on_format": { "source.fixAll.oxc": true },
      "formatter": [{ "language_server": { "name": "oxfmt" } }]
    }
  }
}
```

Когда `vite-plus` объявлен в корневом `package.json`, oxc-zed запускает языковые серверы через `vp lint --lsp` и `vp fmt --lsp`, поэтому форматирование при сохранении читает блок `fmt` из файла `vite.config.*` без настройки `fmt.configPath`. Значение `fmt.disableNestedConfig` не даёт вложенным конфигурациям Oxfmt расходиться с корневой конфигурацией Vite+. Полная генерируемая конфигурация охватывает и другие языки (CSS, HTML, JSON, Markdown и т. д.) — выполните `vp create` или `vp migrate`, чтобы файл был записан полностью.

## JetBrains (IntelliJ, WebStorm и др.) {#jetbrains-intellij-webstorm-etc}

Для наилучшей работы Vite+ с IDE JetBrains, такими как IntelliJ и WebStorm, установите плагин [Oxc](https://plugins.jetbrains.com/plugin/27061-oxc) из магазина JetBrains.

При создании или миграции проекта Vite+ предложит выбрать, хотите ли вы добавить конфигурацию редактора для IDE JetBrains.

::: tip Vite+ не объединяет существующие файлы конфигурации
Из-за некоторых сложностей с объединением XML-файлов Vite+ в настоящее время не объединяет существующие файлы конфигурации, если они уже присутствуют.
Вместо объединения вам будет предложено заменить существующие файлы.
:::

Вы также можете вручную настроить конфигурацию IDE в соответствии с настройками Vite+:

```xml [.idea/externalDependencies.xml]
<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <component name="ExternalDependencies">
    <plugin id="com.github.oxc.project.oxcintellijplugin" />
  </component>
</project>
```

```xml [.idea/workspace.xml]
<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <!-- другие настройки... -->
  <component name="PropertiesComponent">
    <![CDATA[{
      "keyToString": {
        // другие настройки
        "javascript.nodejs.core.library.configured.version": "24.18.0", // Замените на выбранную вами версию Node.js
        "javascript.nodejs.core.library.typings.version": "24.13.3", // Замените на версию @types/node, соответствующую вашей версии Node.js (или удалите, если не хотите её указывать)
        "javascript.preferred.runtime.type.id": "node",
        "nodejs_package_manager_path": "pnpm" // Замените на выбранный вами пакетный менеджер
      }
    }]]>
  </component>
</project>
```

```xml [.idea/OxfmtSettings.xml]
<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <component name="OxfmtSettings">
    <option name="preferOxfmtCodeStyleSettings" value="true" />
  </component>
</project>
```

Часто каталоги `.idea` добавляют в `.gitignore` проекта, включая файл `externalDependencies.xml`, который используется для указания IDE, какие плагины следует использовать для рабочего пространства.

Пожалуйста, добавьте эту строку в основной файл `.gitignore`, чтобы этот файл всегда включался в репозиторий:

```text [.gitignore]
!.idea/externalDependencies.xml
```
