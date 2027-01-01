import { resolve } from 'node:path';

import type { VoidZeroThemeConfig } from '@voidzero-dev/vitepress-theme';
import { extendConfig } from '@voidzero-dev/vitepress-theme/config';
import { defineConfig, type HeadConfig } from 'vitepress';
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons';
import { withMermaid } from 'vitepress-plugin-mermaid';

const guideSidebar = [
  {
    text: 'Введение',
    items: [
      { text: 'Первые шаги', link: '/guide/' },
      { text: 'Глобальный CLI', link: '/guide/global-cli' },
      { text: 'Локальный CLI проекта', link: '/guide/local-cli' },
      { text: 'Почему Vite+', link: '/guide/why' },
    ],
  },
  {
    text: 'Установка проекта',
    items: [
      { text: 'Создание проекта', link: '/guide/create' },
      {
        text: 'Переход на Vite+',
        link: '/guide/migrate',
        items: [
          { text: 'Правила миграции', link: '/guide/migrate-rules' },
          { text: 'Переход с Jest', link: '/guide/migrate-jest' },
          { text: 'Обновление до Vitest 5', link: '/guide/vitest-v5' },
        ],
      },
      { text: 'Обновление Vite+', link: '/guide/upgrade-project' },
      { text: 'Управление пакетами', link: '/guide/package-management/' },
    ],
  },
  {
    text: 'Инструментарий проекта',
    items: [
      {
        text: 'vp check',
        link: '/guide/check',
        items: [
          { text: 'vp lint', link: '/guide/lint' },
          { text: 'vp fmt', link: '/guide/fmt' },
        ],
      },
      { text: 'vp test', link: '/guide/test' },
      { text: 'vp dev', link: '/guide/dev' },
      { text: 'vp build', link: '/guide/build' },
      { text: 'vp pack', link: '/guide/pack' },
      {
        text: 'vp run',
        link: '/guide/run',
      },
      {
        text: 'Кэширование задач',
        link: '/guide/cache',
        items: [
          { text: 'Автоматическое отслеживание данных', link: '/guide/automatic-data-tracking' },
          { text: 'Удалённое кэширование', link: '/guide/remote-caching' },
          { text: 'Кэш GitHub Actions', link: '/guide/github-actions-cache' },
        ],
      },
      { text: 'Разработка плагинов', link: '/guide/writing-plugins' },
      {
        text: 'Запуск бинарных файлов',
        items: [
          { text: 'Обзор', link: '/guide/vpx' },
          { text: 'vp dlx', link: '/guide/package-management/dlx' },
        ],
      },
      { text: 'Хуки коммитов', link: '/guide/commit-hooks' },
      { text: 'Монорепозиторий', link: '/guide/monorepo' },
    ],
  },
  {
    text: 'Управление пакетами',
    items: [
      { text: 'Обзор', link: '/guide/package-management/' },
      {
        text: 'Выбор менеджера пакетов',
        link: '/guide/package-management/package-manager-selection',
      },
      { text: 'Глобальные пакеты', link: '/guide/package-management/global-packages' },
      {
        text: 'Основные команды',
        items: [
          { text: 'install', link: '/guide/package-management/install' },
          { text: 'add', link: '/guide/package-management/add' },
          { text: 'remove', link: '/guide/package-management/remove' },
          { text: 'update', link: '/guide/package-management/update' },
          { text: 'dedupe', link: '/guide/package-management/dedupe' },
          { text: 'outdated', link: '/guide/package-management/outdated' },
          { text: 'list', link: '/guide/package-management/list' },
          { text: 'why', link: '/guide/package-management/why' },
          { text: 'info', link: '/guide/package-management/info' },
          { text: 'link', link: '/guide/package-management/link' },
          { text: 'unlink', link: '/guide/package-management/unlink' },
          { text: 'rebuild', link: '/guide/package-management/rebuild' },
          { text: 'dlx', link: '/guide/package-management/dlx' },
        ],
      },
      {
        text: 'Перенаправленные команды',
        collapsed: true,
        items: [
          {
            text: 'Установка и очистка',
            items: [
              { text: 'pm ci', link: '/guide/package-management/ci' },
              { text: 'pm prune', link: '/guide/package-management/prune' },
            ],
          },
          {
            text: 'Просмотр и диагностика',
            items: [
              { text: 'pm licenses', link: '/guide/package-management/licenses' },
              { text: 'pm search', link: '/guide/package-management/search' },
              { text: 'pm audit', link: '/guide/package-management/audit' },
              { text: 'pm fund', link: '/guide/package-management/fund' },
              { text: 'pm ping', link: '/guide/package-management/ping' },
            ],
          },
          {
            text: 'Локальная разработка',
            items: [
              { text: 'pm approve-builds', link: '/guide/package-management/approve-builds' },
              { text: 'pm patch', link: '/guide/package-management/patch' },
              { text: 'pm patch-commit', link: '/guide/package-management/patch-commit' },
            ],
          },
          {
            text: 'Публикация',
            items: [
              { text: 'pm pack', link: '/guide/package-management/pack' },
              { text: 'pm version', link: '/guide/package-management/version' },
              { text: 'pm publish', link: '/guide/package-management/publish' },
              { text: 'pm stage', link: '/guide/package-management/stage' },
              { text: 'pm dist-tag', link: '/guide/package-management/dist-tag' },
              { text: 'pm deprecate', link: '/guide/package-management/deprecate' },
            ],
          },
          {
            text: 'Реестр и учётные записи',
            items: [
              { text: 'pm login', link: '/guide/package-management/login' },
              { text: 'pm logout', link: '/guide/package-management/logout' },
              { text: 'pm whoami', link: '/guide/package-management/whoami' },
              { text: 'pm token', link: '/guide/package-management/token' },
              { text: 'pm owner', link: '/guide/package-management/owner' },
              { text: 'pm team', link: '/guide/package-management/team' },
            ],
          },
          {
            text: 'Конфигурация и обслуживание',
            items: [
              { text: 'pm config', link: '/guide/package-management/config' },
              { text: 'pm pkg', link: '/guide/package-management/pkg' },
              { text: 'pm cache', link: '/guide/package-management/cache' },
            ],
          },
        ],
      },
    ],
  },
  {
    text: 'Глобальный CLI',
    items: [
      { text: 'Homebrew', link: '/guide/homebrew' },
      { text: 'Окружение', link: '/guide/env' },
      { text: 'Обновление Vite+', link: '/guide/upgrade' },
      { text: 'Удаление Vite+', link: '/guide/implode' },
    ],
  },
  {
    text: 'Рабочий процесс',
    items: [
      { text: 'Интеграция с IDE', link: '/guide/ide-integration' },
      { text: 'Непрерывная интеграция', link: '/guide/ci' },
      { text: 'Docker', link: '/guide/docker' },
    ],
  },
  {
    text: 'Справочник',
    items: [
      { text: 'Решение проблем', link: '/guide/troubleshooting' },
      { text: 'TLS и CA-сертификаты', link: '/guide/tls' },
    ],
  },
];

export default extendConfig(
  withMermaid(
    defineConfig({
      title: 'Vite+',
      titleTemplate: ':title | Единый набор инструментов для веба',
      description: 'Единый набор инструментов для веба',
      cleanUrls: true,
      head: [
        ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
        [
          'link',
          {
            rel: 'preconnect',
            href: 'https://fonts.gstatic.com',
            crossorigin: 'true',
          },
        ],
        ['meta', { name: 'theme-color', content: '#7474FB' }],
        ['meta', { property: 'og:type', content: 'website' }],
        ['meta', { property: 'og:site_name', content: 'Vite+' }],
        ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
        ['meta', { name: 'twitter:site', content: '@voidzerodev' }],
        [
          'script',
          {},
          `(function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window, document, "clarity", "script", "xln1vxx3mh");`,
        ],
      ],
      vite: {
        build: {
          chunkSizeWarningLimit: 1600,
          rollupOptions: {
            onwarn(warning, warn) {
              if (warning.code === 'INVALID_ANNOTATION') {
                return
              }

              warn(warning)
            },
          },
        },
        optimizeDeps: {
          include: [
            'mermaid > @braintree/sanitize-url',
            'mermaid > fastdom',
            'mermaid > fastdom/extensions/fastdom-promised.js',
          ],
        },
        resolve: {
          alias: [
            { find: '@local-assets', replacement: resolve(import.meta.dirname, 'theme/assets') },
            { find: '@layouts', replacement: resolve(import.meta.dirname, 'theme/layouts') },
            // dayjs ships CJS by default; redirect to its ESM build so
            // mermaid (imported via vitepress-plugin-mermaid) works in dev
            { find: /^dayjs$/, replacement: 'dayjs/esm' },
          ],
        },
        plugins: [
          groupIconVitePlugin({
            customIcon: {
              tsdown: 'https://tsdown.ru/tsdown.svg',
            },
          }),
        ],
      },
      themeConfig: {
        variant: 'viteplus' as VoidZeroThemeConfig['variant'],
        nav: [
          {
            text: 'Руководство',
            link: '/guide/',
            activeMatch: '^/guide/',
          },
          {
            text: 'Настройка',
            link: '/config/',
            activeMatch: '^/config/',
          },
          {
            text: 'Ресурсы',
            items: [
              { text: 'Команда', link: '/team' },
              { text: 'GitHub', link: 'https://github.com/voidzero-dev/vite-plus' },
              { text: 'Релизы', link: 'https://github.com/voidzero-dev/vite-plus/releases' },
              {
                text: 'Анонс версии 1.0',
                link: 'https://voidzero.dev/posts/announcing-vite-plus-1-0',
              },
              {
                text: 'Участие в разработке',
                link: 'https://github.com/voidzero-dev/vite-plus/blob/main/CONTRIBUTING.md',
              },
            ],
          },
        ],
        sidebar: {
          '/guide/': guideSidebar,
          '/config/': [
            {
              text: 'Конфигурация',
              items: [
                { text: 'Конфигурация Vite+', link: '/config/' },
                { text: 'Create', link: '/config/create' },
                { text: 'Run', link: '/config/run' },
                { text: 'Format', link: '/config/fmt' },
                { text: 'Lint', link: '/config/lint' },
                { text: 'Check', link: '/config/check' },
                { text: 'Test', link: '/config/test' },
                { text: 'Build', link: '/config/build' },
                { text: 'Pack', link: '/config/pack' },
                { text: 'Staged', link: '/config/staged' },
              ],
            },
          ],
        },
        socialLinks: [
          { icon: 'github', link: 'https://github.com/voidzero-dev/vite-plus' },
          { icon: 'x', link: 'https://x.com/voidzerodev' },
          { icon: 'discord', link: 'https://discord.gg/cC6TEVFKSx' },
          { icon: 'bluesky', link: 'https://bsky.app/profile/voidzero.dev' },
        ],
        search: {
          provider: 'local',
          options: {
            miniSearch: {
              searchOptions: {
                boostDocument(page) {
                  if (page.startsWith('/guide/')) return 2 // Prefer guide pages
                  if (page.startsWith('/config/')) return 1.5 // Then config pages
                  return 1
                },
              },
            },
            translations: {
              button: {
                buttonText: 'Поиск',
                buttonAriaLabel: 'Поиск'
              },
              modal: {
                displayDetails: 'Отобразить подробный список',
                resetButtonTitle: 'Сбросить поиск',
                backButtonTitle: 'Закрыть поиск',
                noResultsText: 'Нет результатов для',
                footer: {
                  selectText: 'выбрать',
                  navigateText: 'перейти',
                  closeText: 'закрыть'
                }
              }
            }
          },
        },

        editLink: {
          pattern: 'https://github.com/dragomano/vite-plus-docs/edit/main/:path',
          text: 'Предложить изменения',
        },

        outline: {
          label: 'Содержание',
          level: [2, 3],
        },
        docFooter: {
          prev: 'Предыдущая страница',
          next: 'Следующая страница'
        },
        lastUpdated: {
          text: 'Обновлено',
        },
        darkModeSwitchLabel: 'Оформление',
        lightModeSwitchTitle: 'Переключить на светлую тему',
        darkModeSwitchTitle: 'Переключить на тёмную тему',
        sidebarMenuLabel: 'Меню',
        returnToTopLabel: 'Вернуться к началу',
        langMenuLabel: 'Изменить язык',
        notFound: {
          title: 'СТРАНИЦА НЕ НАЙДЕНА',
          quote: 'Но если не менять направление и продолжать искать, то можно оказаться там, где надо.',
          linkLabel: 'перейти на главную',
          linkText: 'Вернуться на главную'
        },

        footer: {
          copyright: `© ${new Date().getFullYear()} VoidZero Inc. и контрибьюторы Vite+.`,
          nav: [
            {
              title: 'Экосистема',
              items: [
                { text: 'VoidZero', link: 'https://voidzero.dev' },
                { text: 'Vite', link: 'https://vite-docs.ru' },
                { text: 'Vitest', link: 'https://vitest.dev' },
                { text: 'Rolldown', link: 'https://rolldown.rs' },
                { text: 'Oxc', link: 'https://oxc.rs' },
              ],
            },
          ],
          social: [
            { icon: 'github', link: 'https://github.com/voidzero-dev/vite-plus' },
            { icon: 'x', link: 'https://x.com/voidzerodev' },
            { icon: 'discord', link: 'https://discord.gg/cC6TEVFKSx' },
            { icon: 'bluesky', link: 'https://bsky.app/profile/voidzero.dev' },
          ],
        },
      },
      transformHead({ page, pageData }) {
        const url = 'https://plus.vite-docs.ru/' + page.replace(/\.md$/, '').replace(/index$/, '');

        const canonicalUrlEntry: HeadConfig = [
          'link',
          {
            rel: 'canonical',
            href: url,
          },
        ];

        const ogInfo: HeadConfig[] = [
          ['meta', { property: 'og:title', content: pageData.frontmatter.title ?? 'Vite+' }],
          [
            'meta',
            {
              property: 'og:image',
              content: `https://plus.vite-docs.ru/${pageData.frontmatter.cover ?? 'og.jpg'}`,
            },
          ],
          ['meta', { property: 'og:url', content: url }],
          [
            'meta',
            {
              property: 'og:description',
              content: pageData.frontmatter.description ?? 'Единый набор инструментов для веба',
            },
          ],
        ];

        return [...ogInfo, canonicalUrlEntry];
      },
      markdown: {
        config(md) {
          md.use(groupIconMdPlugin);
        },
        container: {
          dangerLabel: 'ОПАСНОСТЬ',
          detailsLabel: 'ПОДРОБНОСТИ',
          importantLabel: 'ВАЖНО',
          infoLabel: 'ИНФОРМАЦИЯ',
          tipLabel: 'СОВЕТ',
          warningLabel: 'ПРЕДУПРЕЖДЕНИЕ',
        },
      },
    }),
  ),
);
