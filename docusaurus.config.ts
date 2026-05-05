import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Geo API Docs',
  tagline: 'Query and publish to the Geo knowledge graph',
  favicon: 'img/favicon.png',

  future: {
    v4: true,
  },

  // Cloudflare Pages deployment.
  // Default URL is `<project-name>.pages.dev`. If/when a custom domain is
  // attached, change `url` here and rebuild.
  url: 'https://geo-api-docs.pages.dev',
  baseUrl: '/',

  organizationName: 'geobrowser',
  projectName: 'geo-api-docs',

  onBrokenLinks: 'warn',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      '@graphql-markdown/docusaurus',
      {
        schema: './schema.augmented.json',
        rootPath: './docs',
        baseURL: 'reference',
        loaders: {
          JsonFileLoader: {
            module: '@graphql-tools/json-file-loader',
            options: {},
          },
        },
        printer: '@graphql-markdown/printer-legacy',
      },
    ],
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        indexBlog: false,
        indexPages: false,
        docsRouteBasePath: '/',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
      },
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Geo API',
      logo: {
        alt: 'Geo logo',
        src: 'img/logo.png',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docs',
          position: 'left',
          label: 'Docs',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [],
      copyright: '© 2025. GEO Browser, PB LLC. All rights reserved.',
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['graphql', 'bash', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
