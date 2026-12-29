/**
 * app.js — 读取 conf、发现语言包并渲染整个个人网站。
 * 没有框架，没有构建步骤；内容来自 content/，语言包来自各语言目录。
 */

import { getSection, parseConf } from './conf.js';
import {
  parseBilibiliItems,
  parseMainPage,
  parseProjects,
  parseSectionMeta,
  parseUpdateItems,
  parseVideoLocation,
} from './content.js';
import { extractMarkdownTitle, markdownToPlainText, renderMarkdown } from './markdown.js';
import { hydrateStats, initStats, setContent as setStatsContent } from './stats.js';

const SITE_ROOT = document.documentElement.dataset.siteRoot || './';
const BASE_URL = new URL(SITE_ROOT, document.baseURI);
const DEFAULT_CODE = 'zh-CN';

// README.md contains three languages in this order. The marker headings are
// excluded from the modal output. Update these ranges if the document changes.
const README_LANGUAGE_RANGES = {
  'zh-CN': [1, 156],
  'zh-TW': [157, 312],
  'en-US': [313, 467],
};

const README_SECTION_MARKERS = /^\s*#{1,6}\s*(?:简体中文部分|繁體中文部分|English Part)\s*$/i;

// LICENSE shares the first three lines with every language. The language
// ranges include the separating blank lines so the modal keeps its spacing.
const LICENSE_LANGUAGE_RANGES = {
  'zh-CN': [[1, 7]],
  'zh-TW': [
    [1, 3],
    [7, 11],
  ],
  'en-US': [
    [1, 3],
    [11, 14],
  ],
};

const DEFAULT_LANGUAGE = {
  code: DEFAULT_CODE,
  name: '简体中文',
  locale: 'zh-CN',
  dir: 'ltr',
  order: -1,
  path: '',
  conf: '',
};

const SECTION_DEFS = [
  {
    id: 'updates',
    folder: 'content/updates',
    file: 'updates.conf',
    metaSection: 'updates',
    kind: 'updates',
    emptyKey: 'updates.empty',
    hideWhenEmpty: false,
  },
  {
    id: 'bilibili',
    folder: 'content/bilibili',
    file: 'bilibili.conf',
    metaSection: 'bilibili',
    kind: 'bilibili',
    emptyKey: 'bilibili.empty',
    hideWhenEmpty: false,
  },
  {
    id: 'music',
    folder: 'content/music',
    file: 'music.conf',
    metaSection: 'music',
    kind: 'music',
    emptyKey: 'music.empty',
    hideWhenEmpty: false,
  },
  {
    id: 'git',
    folder: 'content/gitproduct',
    file: 'git.conf',
    metaSection: 'git',
    jumpKey: 'action.view',
    emptyKey: 'git.empty',
    hideWhenEmpty: false,
  },
  {
    id: 'game',
    folder: 'content/gameproject',
    file: 'game.conf',
    metaSection: 'game',
    studioSection: 'studiowebsite',
    jumpKey: 'action.view',
    studioJumpKey: 'action.gameSite',
    emptyKey: 'game.empty',
    hideWhenEmpty: false,
    fullEmpty: true,
  },
  {
    id: 'commercial',
    folder: 'content/commercial',
    file: 'commercial.conf',
    metaSection: 'commercial',
    jumpKey: 'action.buy',
    emptyKey: 'commercial.empty',
    hideWhenEmpty: true,
  },
  {
    id: 'showcase',
    folder: 'content/showcase',
    file: 'showcase.conf',
    metaSection: 'showcase',
    jumpKey: 'action.buy',
    emptyKey: 'showcase.empty',
    hideWhenEmpty: true,
  },
];

const ZH_CN = {
  'site.name': '诸葛蕴乂',
  'page.title': '{name} · 个人网站',
  'meta.description': '{name} 的个人网站：开源项目、游戏作品、实体物品与个人橱窗。',
  skip: '跳到主要内容',
  'brand.sub': '个人网站',
  'nav.label': '主要导航',
  'nav.home': '首页',
  'nav.bilibili': 'B站精选',
  'nav.updates': '个人动态',
  'nav.music': '自制音乐',
  'nav.git': '开源项目',
  'nav.game': '游戏项目',
  'nav.commercial': '商业实体',
  'nav.showcase': '个人橱窗',
  'language.label': '切换语言',
  'hero.kicker': '个人主页 / PERSONAL SITE',
  'hero.avatarAlt': '{name} 的头像',
  'hero.introFallback': '你好，我是诸葛蕴乂。这里是我的个人网站，用来归档开源项目、游戏作品，以及一些实体与个人选物。欢迎随处看看。',
  'social.label': '社交账户',
  'social.bilibili': '个人BiliBili',
  'social.github': '个人 Github',
  'social.email': '个人邮箱',
  'social.emailNote': '若有要务或有要反馈的意见，请用这个邮箱。',
  'social.emailAria': '发送邮件至 {email}',
  'social.wechat': '我的微信公众号',
  'social.wechatScan': '微信扫一扫，关注我的公众号',
  'social.wechatAlt': '微信公众号二维码',
  'social.external': '{name}（在新窗口打开）',
  scroll: '向下浏览',
  'section.bilibili.kicker': 'BILIBILI FEATURED',
  'section.bilibili.title': 'Bilibili 精选',
  'section.bilibili.desc': '从 Bilibili 挑出的一些片段、创作与收藏。',
  'section.updates.kicker': 'JOURNAL',
  'section.updates.title': '个人动态',
  'section.updates.desc': '最近在做什么、想什么，以及一些随手记录。',
  'section.music.kicker': 'SOUND',
  'section.music.title': '自制音乐',
  'section.music.desc': '自己做的音乐、专辑与 MV。',
  'section.git.kicker': 'OPEN SOURCE',
  'section.git.title': 'GitHub 开源项目',
  'section.git.desc': '代码、工具与仍在生长中的想法。',
  'section.game.kicker': 'PLAYGROUND',
  'section.game.title': '游戏项目',
  'section.game.desc': '从规则、叙事到交互，一些正在被做出来的世界。',
  'section.commercial.kicker': 'OBJECTS',
  'section.commercial.title': '商业实体物品',
  'section.commercial.desc': '可以带走的设计与物件。',
  'section.showcase.kicker': 'SELECTED',
  'section.showcase.title': '个人橱窗',
  'section.showcase.desc': '我挑选、使用并愿意分享的东西。',
  'action.expand': '展开查看',
  'action.view': '去查看',
  'action.gameSite': '去游戏官网',
  'action.buy': '去购买',
  'action.noLink': '暂无链接',
  'action.localPlay': '站内播放',
  'action.externalPlay': '站外播放',
  'action.back': '返回',
  'action.close': '关闭',
  'project.label': 'PROJECT',
  'project.studioLabel': 'STUDIO',
  'project.untitled': '未命名项目',
  'studio.title': '工作室官网',
  'bilibili.badge': '精选',
  'bilibili.top': '置顶',
  'bilibili.empty': '暂无精选内容，敬请期待',
  'bilibili.untitled': '未命名精选',
  'bilibili.open': '在 Bilibili 打开「{title}」',
  'updates.badge': '动态',
  'updates.linkBadge': '链接',
  'updates.untitled': '未命名动态',
  'updates.untitledTime': '未标注时间',
  'updates.containsVideo': '含视频',
  'updates.iframeNote': '部分网站可能不允许在页面内嵌显示。',
  'updates.empty': '暂无动态',
  'stats.views': '浏览 {count} 次',
  'stats.plays': '播放 {count} 次',
  'stats.online': '在线 {count} 人',
  'stats.musicOnline': '正在收听 {count} 人',
  'stats.musicSummary': '播放 {plays} 次 · 正在收听 {online} 人',
  'stats.updateSummary': '浏览 {views} 次 · 正在浏览 {online} 人',
  'music.albums': '专辑',
  'music.tracks': '音乐 / MV',
  'music.type.album': '专辑',
  'music.type.music': '音乐',
  'music.type.mv': 'MV',
  'music.untitled': '未命名音乐',
  'music.empty': '暂无音乐',
  'game.empty': '暂无游戏，敬请期待',
  'git.empty': '暂无开源项目，敬请期待',
  'commercial.empty': '暂无物品，敬请期待',
  'showcase.empty': '暂无橱窗内容，敬请期待',
  'state.loadError': '配置读取失败，请检查 content 目录。',
  'error.content': '内容读取失败。',
  'error.lang': '语言包读取失败，已保留当前语言。',
  'link.modal.title': '选择要前往的网站',
  'link.modal.hint': '这个项目有多个相关网站，选择一个继续。',
  'link.unknown': '未命名链接',
  'link.open': '打开 {name}（在新窗口打开）',
  'aria.expand': '展开查看 {title}',
  'aria.multiple': '选择 {title} 的网站',
  'aria.image': '{title} 的配图',
  'aria.video': '{title} 的视频',
  'aria.player': '站内播放 {title}',
  'footer.rights': '保留所有权利。',
  'footer.licenseLink': '点此查看此网页版权声明',
  'footer.readmeLink': '查看网页README',
  'footer.compatNote': '本网站使用 JavaScript，请启用该功能。若要体验完整版，请不要使用 IE。',
  'info.licenseTitle': '网页版权声明',
  'info.readmeTitle': '网页使用说明',
  'info.loading': '正在读取…',
  'info.loadError': '读取失败，请稍后重试。',
};

const state = {
  languages: [DEFAULT_LANGUAGE],
  language: null,
  langConf: parseConf(''),
  mainConf: null,
  sectionData: new Map(),
  visibility: new Map(),
  renderToken: 0,
  textCache: new Map(),
  detailProject: null,
  detailReturnFocus: null,
  modalProject: null,
  modalReturnFocus: null,
  infoType: null,
  infoReturnFocus: null,
  loadError: false,
  lastLanguageRefresh: 0,
  languageRefreshing: false,
  toastTimer: null,
  navFrame: 0,
};

const dom = {};

boot();

async function boot() {
  normalizeSimplifiedEntry();
  cacheDom();
  bindStaticEvents();
  setupRevealObserver();
  setCopyrightYear();

  await Promise.all([discoverLanguages(), loadSiteData()]);
  const initial = chooseInitialLanguage();
  await setLanguage(initial, { initial: true });

  if (state.loadError) {
    window.setTimeout(() => showToast(t('state.loadError')), 700);
  }
}

function cacheDom() {
  const byId = (id) => document.getElementById(id);
  dom.header = byId('siteHeader');
  dom.main = byId('main');
  dom.footer = document.querySelector('.site-footer');
  dom.skipLink = document.querySelector('.skip-link');
  dom.nav = byId('siteNav');
  dom.langSelect = byId('langSelect');
  dom.avatar = byId('avatar');
  dom.avatarFallback = byId('avatarFallback');
  dom.heroName = byId('heroName');
  dom.heroEng = byId('heroEng');
  dom.heroZi = byId('heroZi');
  dom.heroIntro = byId('heroIntro');
  dom.socialLinks = byId('socialLinks');
  dom.wechatArea = byId('wechatArea');
  dom.emailNote = byId('emailNote');
  dom.detail = byId('detail');
  dom.detailBack = byId('detailBack');
  dom.detailBrand = byId('detailBrand');
  dom.detailScroll = byId('detailScroll');
  dom.detailIndex = byId('detailIndex');
  dom.detailKicker = byId('detailKicker');
  dom.detailTitle = byId('detailTitle');
  dom.detailTime = byId('detailTime');
  dom.detailStats = byId('detailStats');
  dom.detailBody = byId('detailBody');
  dom.detailActions = byId('detailActions');
  dom.detailMedia = byId('detailMedia');
  dom.detailImage = byId('detailImage');
  dom.linkModal = byId('linkModal');
  dom.linkModalTitle = byId('linkModalTitle');
  dom.linkModalHint = byId('linkModalHint');
  dom.linkList = byId('linkList');
  dom.modalClose = dom.linkModal.querySelector('.modal-close');
  dom.infoModal = byId('infoModal');
  dom.infoTitle = byId('infoTitle');
  dom.infoBody = byId('infoBody');
  dom.infoClose = dom.infoModal.querySelector('.modal-close');
  dom.infoButtons = [...document.querySelectorAll('[data-info]')];
  dom.toast = byId('toast');
  dom.currentNavLinks = [...document.querySelectorAll('[data-nav-section]')];
  dom.viewSections = new Map(
    SECTION_DEFS.map((definition) => [definition.id, document.getElementById(definition.id)]),
  );
  dom.grids = new Map(
    SECTION_DEFS.map((definition) => [definition.id, document.getElementById(`${definition.id}Grid`)]),
  );
  dom.titles = new Map(
    SECTION_DEFS.map((definition) => [definition.id, document.getElementById(`${definition.id}Title`)]),
  );
  dom.kickers = new Map(
    SECTION_DEFS.map((definition) => [definition.id, document.getElementById(`${definition.id}Kicker`)]),
  );
  dom.descriptions = new Map(
    SECTION_DEFS.map((definition) => [definition.id, document.getElementById(`${definition.id}Desc`)]),
  );
}

function bindStaticEvents() {
  dom.langSelect.addEventListener('change', (event) => {
    navigateToLanguage(event.target.value);
  });

  const refreshLanguagesSoon = () => {
    if (Date.now() - state.lastLanguageRefresh < 1_500) {
      return;
    }
    refreshLanguageOptions();
  };
  dom.langSelect.addEventListener('focus', refreshLanguagesSoon);
  dom.langSelect.addEventListener('pointerdown', refreshLanguagesSoon);

  dom.detailBack.addEventListener('click', () => closeDetail());
  dom.detailBrand.addEventListener('click', () => closeDetail({ restoreFocus: false }));

  for (const element of dom.linkModal.querySelectorAll('[data-close-modal]')) {
    element.addEventListener('click', () => closeLinkModal());
  }

  for (const button of dom.infoButtons) {
    button.addEventListener('click', () => openInfoModal(button.dataset.info, button));
  }
  for (const element of dom.infoModal.querySelectorAll('[data-close-info]')) {
    element.addEventListener('click', () => closeInfoModal());
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.wechat-widget')) {
      closeWechatPanels();
    }
  });

  dom.avatar.addEventListener('error', () => {
    dom.avatar.classList.add('is-missing');
  });

  dom.detailImage.addEventListener('error', () => {
    dom.detailMedia.hidden = true;
  });

  document.addEventListener('keydown', handleGlobalKeydown);
  window.addEventListener('scroll', scheduleNavUpdate, { passive: true });
  window.addEventListener('resize', scheduleNavUpdate);
  window.addEventListener('hashchange', scheduleNavUpdate);

  dom.nav.addEventListener('click', (event) => {
    const link = event.target.closest('[data-nav-section]');
    if (!link) {
      return;
    }
    setCurrentNav(link.dataset.navSection);
  });
}

function normalizeSimplifiedEntry() {
  const declared = String(document.documentElement.dataset.siteLanguage ?? '').trim();
  if (declared && declared !== DEFAULT_CODE) {
    return;
  }

  const url = new URL(window.location.href);
  const requested = (url.searchParams.get('lang') ?? '').toLowerCase();
  if (requested !== 'zh-cn' && requested !== 'zh_cn') {
    return;
  }

  url.searchParams.delete('lang');
  const clean = `${url.pathname}${url.search}${url.hash}`;
  if (clean !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    try {
      window.history.replaceState(null, '', clean);
    } catch {
      // file:// 等环境下可能不允许修改地址，忽略即可。
    }
  }
}

function navigateToLanguage(code) {
  if (code === state.language?.code) {
    dom.langSelect.value = state.language.code;
    return;
  }

  const target = state.languages.find((language) => language.code === code);
  if (!target) {
    dom.langSelect.value = state.language?.code ?? DEFAULT_CODE;
    return;
  }

  const url = new URL(target.path, BASE_URL);
  url.hash = window.location.hash;
  window.location.assign(url.href);
}

/* --------------------------------------------------------------------------
   Language discovery
   -------------------------------------------------------------------------- */

async function discoverLanguages() {
  const discovered = await fetchLanguageIndex();
  state.languages = mergeLanguages(discovered);
  renderLanguageOptions();
}

async function refreshLanguageOptions() {
  if (state.languageRefreshing) {
    return;
  }
  state.languageRefreshing = true;
  try {
    const discovered = await fetchLanguageIndex();
    const merged = mergeLanguages(discovered);
    const before = state.languages.map((language) => language.code).join('|');
    const after = merged.map((language) => language.code).join('|');
    state.languages = merged;
    state.lastLanguageRefresh = Date.now();
    if (before !== after) {
      renderLanguageOptions();
    }
  } finally {
    state.languageRefreshing = false;
  }
}

async function fetchLanguageIndex() {
  // GitHub Pages 是纯静态托管，语言列表来自随站点一起部署的清单文件。
  try {
    const response = await fetch(new URL('languages.json', BASE_URL), { cache: 'no-store' });
    if (!response.ok) {
      return [];
    }
    const payload = await response.json();
    const items = Array.isArray(payload) ? payload : payload?.languages;
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function normalizeLanguagePath(value) {
  const raw = String(value ?? '').trim();
  if (!raw || raw === '/') {
    return '';
  }
  const clean = raw.replace(/\\/g, '/').replace(/^\.?\//, '').replace(/^\/+/, '');
  if (!clean) {
    return '';
  }
  return clean.endsWith('/') ? clean : `${clean}/`;
}

function normalizeLanguageConf(value, path) {
  const raw = String(value ?? '').trim().replace(/\\/g, '/').replace(/^\.?\//, '');
  if (raw) {
    return raw;
  }
  return path ? `${path}language.conf` : '';
}

function mergeLanguages(items) {
  const languages = [{ ...DEFAULT_LANGUAGE }];
  const seen = new Set([DEFAULT_CODE]);

  for (const item of Array.isArray(items) ? items : []) {
    const code = String(item?.code ?? '').trim();
    if (!code || seen.has(code)) {
      continue;
    }
    seen.add(code);
    const locale = String(item?.locale ?? code).trim() || code;
    const dir = String(item?.dir ?? '').toLowerCase() === 'rtl' ? 'rtl' : 'ltr';
    const orderNumber = Number(item?.order);
    const path = normalizeLanguagePath(item?.path ?? `${code.toLowerCase()}/`);
    languages.push({
      code,
      name: String(item?.name ?? code).trim() || code,
      locale,
      dir,
      order: Number.isFinite(orderNumber) ? orderNumber : 999,
      path,
      conf: normalizeLanguageConf(item?.conf, path),
    });
  }

  return languages.sort((a, b) => {
    if (a.code === DEFAULT_CODE) return -1;
    if (b.code === DEFAULT_CODE) return 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.name.localeCompare(b.name, 'zh-Hans-CN');
  });
}

function renderLanguageOptions() {
  const current = state.language?.code ?? dom.langSelect.value ?? DEFAULT_CODE;
  dom.langSelect.replaceChildren();

  for (const language of state.languages) {
    const option = document.createElement('option');
    option.value = language.code;
    option.textContent = language.name;
    option.lang = language.locale;
    dom.langSelect.append(option);
  }

  if (state.languages.some((language) => language.code === current)) {
    dom.langSelect.value = current;
  } else {
    dom.langSelect.value = DEFAULT_CODE;
  }
}

function chooseInitialLanguage() {
  const declared = String(document.documentElement.dataset.siteLanguage ?? '').trim();
  if (state.languages.some((language) => language.code === declared)) {
    return declared;
  }

  const currentPath = window.location.pathname.replace(/index\.html$/i, '');
  const matched = state.languages.find((language) => {
    if (!language.path) {
      return false;
    }
    try {
      return currentPath.startsWith(new URL(language.path, BASE_URL).pathname);
    } catch {
      return false;
    }
  });
  return matched?.code ?? DEFAULT_CODE;
}

async function loadLanguageConf(language) {
  if (!language.conf) {
    return parseConf('');
  }
  const response = await fetch(new URL(language.conf, BASE_URL), { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Language HTTP ${response.status} for ${language.conf}`);
  }
  return parseConf(await response.text());
}

async function setLanguage(code, options = {}) {
  const target =
    state.languages.find((language) => language.code === code) ??
    state.languages.find((language) => language.code === DEFAULT_CODE) ??
    DEFAULT_LANGUAGE;

  let languageConf;
  try {
    languageConf = await loadLanguageConf(target);
  } catch (error) {
    console.warn(error);
    showToast(t('error.lang'));
    if (options.initial && target.code !== DEFAULT_CODE) {
      return setLanguage(DEFAULT_CODE, options);
    }
    return false;
  }

  const token = ++state.renderToken;
  state.language = target;
  state.langConf = languageConf;

  document.documentElement.lang = target.locale || target.code;
  document.documentElement.dir = target.dir || 'ltr';
  dom.langSelect.value = target.code;
  closeDetail({ restoreFocus: false });
  closeLinkModal({ restoreFocus: false });
  applyStaticTranslations();

  await renderPage(token);
  initStats({ lang: target.code });
  return true;
}

/* --------------------------------------------------------------------------
   Translation helpers
   -------------------------------------------------------------------------- */

function t(key, variables = {}) {
  const normalizedKey = String(key).toLowerCase();
  const ui = getSection(state.langConf, 'ui')?.values;
  let value = ui?.[normalizedKey];
  if (value === undefined || value === '') {
    value = ZH_CN[key] ?? ZH_CN[normalizedKey];
  }
  if (value === undefined) {
    return key;
  }
  return String(value).replace(/\{(\w+)\}/g, (_, name) => String(variables[name] ?? ''));
}

function applyStaticTranslations() {
  for (const element of document.querySelectorAll('[data-i18n]')) {
    const key = element.dataset.i18n;
    element.textContent = t(key);
  }

  dom.langSelect.setAttribute('aria-label', t('language.label'));
  dom.nav.setAttribute('aria-label', t('nav.label'));
  dom.socialLinks.setAttribute('aria-label', t('social.label'));
  dom.modalClose.setAttribute('aria-label', t('action.close'));
  if (dom.infoClose) {
    dom.infoClose.setAttribute('aria-label', t('action.close'));
  }
  dom.linkModalTitle.textContent = t('link.modal.title');

  const project = state.detailProject;
  if (project) {
    dom.detailIndex.textContent = detailIndexText(project);
  }
}

function sectionUiMeta(definition) {
  const base = parseSectionMeta(state.sectionData.get(definition.id)?.conf, definition.metaSection);
  const languageMeta = getSection(state.langConf, `section.${definition.id}`)?.values ?? {};
  return {
    title: languageMeta.title || base.title || t(`section.${definition.id}.title`),
    kicker: languageMeta.kicker || base.kicker || t(`section.${definition.id}.kicker`),
    description: languageMeta.description || base.description || t(`section.${definition.id}.desc`),
    empty: languageMeta.empty || base.empty || '',
  };
}

/* --------------------------------------------------------------------------
   Content loading
   -------------------------------------------------------------------------- */

async function loadSiteData() {
  const mainPromise = fetchConf('content/mainpage/mainpage.conf');
  const sectionPromises = SECTION_DEFS.map(async (definition) => {
    try {
      const conf = await fetchConf(`${definition.folder}/${definition.file}`);
      return { definition, conf, error: false };
    } catch (error) {
      console.warn(error);
      return { definition, conf: null, error: true };
    }
  });

  const [mainResult, ...sectionResults] = await Promise.all([
    mainPromise.then((conf) => ({ conf, error: false })).catch((error) => {
      console.warn(error);
      return { conf: null, error: true };
    }),
    ...sectionPromises,
  ]);

  state.mainConf = mainResult.conf;
  if (mainResult.error) {
    state.loadError = true;
  }

  for (const result of sectionResults) {
    const { definition, conf, error } = result;
    if (error) {
      state.loadError = true;
    }
    state.sectionData.set(definition.id, {
      conf,
      error,
      projects: error
        ? []
        : definition.kind === 'bilibili'
          ? parseBilibiliItems(conf)
          : definition.kind === 'updates'
            ? parseUpdateItems(conf)
            : parseProjects(conf, { studioSection: definition.studioSection }),
    });
  }
}

async function fetchConf(path) {
  const response = await fetch(new URL(path, BASE_URL), { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${path}`);
  }
  return parseConf(await response.text());
}

async function fetchText(url) {
  const key = String(url);
  if (state.textCache.has(key)) {
    return state.textCache.get(key);
  }
  const promise = fetch(url, { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${key}`);
      }
      return response.text();
    })
    .then((text) => text.replace(/^\uFEFF/, ''));
  state.textCache.set(key, promise);
  return promise;
}

async function resolveContent(folder, value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  if (/\.txt$/i.test(trimmed)) {
    try {
      const text = await fetchText(assetUrl(folder, trimmed));
      return text.trim();
    } catch (error) {
      console.warn(error);
      return null;
    }
  }
  return trimmed;
}

async function buildHeroData() {
  const base = parseMainPage(state.mainConf);
  const overrides = getSection(state.langConf, 'mainpage')?.values ?? {};

  const merged = { ...base };
  for (const key of Object.keys(merged)) {
    if (Object.prototype.hasOwnProperty.call(overrides, key)) {
      merged[key] = overrides[key];
    }
  }

  let presentation = '';
  if (String(merged.presentation ?? '').trim()) {
    const resolved = await resolveContent('content/mainpage', merged.presentation);
    presentation = resolved === null ? '' : resolved.trim();
  }
  if (!presentation.trim()) {
    presentation = t('hero.introFallback');
  }

  return {
    ...merged,
    nickname: String(merged.nickname ?? '').trim() || '诸葛蕴乂',
    engname: String(merged.engname ?? '').trim(),
    zi: String(merged.zi ?? '').trim(),
    avatar: String(merged.avatar ?? '').trim() || 'avatar.jpg',
    presentation,
    bilibili: String(merged.bilibili ?? '').trim(),
    bicon: String(merged.bicon ?? '').trim(),
    github: String(merged.github ?? '').trim(),
    gicon: String(merged.gicon ?? '').trim(),
    email: String(merged.email ?? '').trim(),
    eicon: String(merged.eicon ?? '').trim(),
    wechat: String(merged.wechat ?? '').trim(),
    wicon: String(merged.wicon ?? '').trim(),
  };
}

/* --------------------------------------------------------------------------
   Page rendering
   -------------------------------------------------------------------------- */

async function renderPage(token) {
  const hero = await buildHeroData();
  if (token !== state.renderToken) {
    return;
  }
  renderHero(hero);
  await Promise.all(SECTION_DEFS.map((definition) => renderSection(definition, token)));
  if (token !== state.renderToken) {
    return;
  }
  updateMetadata(hero);
  updateNavVisibility();
  scheduleNavUpdate();
}

function renderHero(hero) {
  const avatarUrl = assetUrl('content/mainpage', hero.avatar);
  if (avatarUrl && dom.avatar.getAttribute('src') !== avatarUrl) {
    dom.avatar.classList.remove('is-missing');
    dom.avatar.setAttribute('src', avatarUrl);
  }
  dom.avatar.alt = t('hero.avatarAlt', { name: hero.nickname });
  dom.avatarFallback.textContent = Array.from(hero.nickname).slice(-1)[0] ?? '蕴';

  dom.heroName.textContent = hero.nickname;
  dom.heroEng.textContent = hero.engname;
  if (dom.heroZi) {
    dom.heroZi.textContent = hero.zi ? `字${hero.zi}` : '';
  }
  dom.heroIntro.innerHTML = textToHtml(hero.presentation);
  dom.socialLinks.replaceChildren();

  const emailHref = emailHrefFor(hero.email);
  const socialLinks = [
    {
      name: 'bilibili',
      label: t('social.bilibili'),
      href: hrefFor(hero.bilibili),
      icon: hero.bicon || 'bilibili.svg',
      external: true,
    },
    {
      name: 'github',
      label: t('social.github'),
      href: hrefFor(hero.github),
      icon: hero.gicon || 'github.svg',
      external: true,
    },
    {
      name: 'email',
      label: t('social.email'),
      href: emailHref,
      icon: hero.eicon || 'outlook.svg',
      email: hero.email,
      external: false,
    },
  ];

  for (const social of socialLinks) {
    if (!social.href) {
      continue;
    }
    const anchor = document.createElement('a');
    anchor.className = 'social-link';
    if (social.name === 'email') {
      anchor.classList.add('social-link--email');
    }
    anchor.href = social.href;

    if (social.external) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.setAttribute('aria-label', t('social.external', { name: social.label }));
    } else {
      anchor.setAttribute(
        'aria-label',
        t('social.emailAria', { email: social.email || social.label }),
      );
    }

    const icon = makeIcon(resolveIcon(social.icon), 'social-link__icon');
    if (icon) {
      anchor.append(icon);
    }
    const label = document.createElement('span');
    label.textContent = social.label;
    anchor.append(label);
    dom.socialLinks.append(anchor);
  }

  if (dom.emailNote) {
    dom.emailNote.hidden = !emailHref;
  }

  renderWechat(hero);
  applySiteName(t('site.name') || hero.nickname);
}

function renderWechat(hero) {
  dom.wechatArea.replaceChildren();
  if (!hero.wechat) {
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'wechat-widget';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'social-link social-link--wechat';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'wechatPanel');

  const icon = makeIcon(resolveIcon(hero.wicon || 'wechat.svg'), 'social-link__icon');
  if (icon) {
    button.append(icon);
  }
  const label = document.createElement('span');
  label.textContent = t('social.wechat');
  button.append(label);

  const panel = document.createElement('div');
  panel.className = 'wechat-panel';
  panel.id = 'wechatPanel';

  const image = document.createElement('img');
  image.className = 'wechat-qr';
  image.alt = t('social.wechatAlt');
  image.src = assetUrl('content/mainpage', hero.wechat);
  panel.append(image);

  const caption = document.createElement('p');
  caption.textContent = t('social.wechatScan');
  panel.append(caption);

  button.addEventListener('click', () => {
    const open = wrapper.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
  });

  wrapper.append(button, panel);
  dom.wechatArea.append(wrapper);
}

function closeWechatPanels() {
  for (const wrapper of document.querySelectorAll('.wechat-widget.is-open')) {
    wrapper.classList.remove('is-open');
    wrapper.querySelector('button')?.setAttribute('aria-expanded', 'false');
  }
}

function applySiteName(rawName) {
  const name = String(rawName || '').trim() || '诸葛蕴乂';
  for (const element of document.querySelectorAll('[data-site-name]')) {
    element.textContent = name;
  }
  for (const brand of document.querySelectorAll('.brand')) {
    brand.setAttribute('aria-label', `${name} · ${t('brand.sub')}`);
  }
}

function emailHrefFor(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  return hrefFor(/^mailto:/i.test(trimmed) ? trimmed : `mailto:${trimmed}`);
}

async function renderSection(definition, token) {
  if (definition.kind === 'bilibili') {
    await renderBilibiliSection(definition, token);
    return;
  }
  if (definition.kind === 'updates') {
    await renderUpdatesSection(definition, token);
    return;
  }
  if (definition.kind === 'music') {
    await renderMusicSection(definition, token);
    return;
  }

  const sectionElement = dom.viewSections.get(definition.id);
  const grid = dom.grids.get(definition.id);
  if (!sectionElement || !grid) {
    return;
  }

  const data = state.sectionData.get(definition.id);
  const meta = sectionUiMeta(definition);
  dom.titles.get(definition.id).textContent = meta.title;
  dom.kickers.get(definition.id).textContent = meta.kicker;
  dom.descriptions.get(definition.id).textContent = meta.description;

  const rawProjects = data?.projects ?? [];
  const projects = await Promise.all(
    rawProjects.map(async (project) => {
      const localized = await localizeProject(definition, project);
      localized.sectionTitle = meta.title;
      localized.sectionKicker = meta.kicker;
      return localized;
    }),
  );
  if (token !== state.renderToken) {
    return;
  }

  grid.replaceChildren();
  grid.setAttribute('aria-busy', 'false');
  sectionElement.classList.remove('is-empty');

  const hasProjects = projects.length > 0;
  const visible = hasProjects || !definition.hideWhenEmpty;
  sectionElement.hidden = !visible;
  state.visibility.set(definition.id, visible);

  if (!visible) {
    return;
  }

  if (!hasProjects) {
    const isGameEmpty = definition.fullEmpty === true;
    if (isGameEmpty) {
      sectionElement.classList.add('is-empty');
    }
    const message = data?.error
      ? t('state.loadError')
      : meta.empty || t(definition.emptyKey);
    grid.append(createEmptyState(message, isGameEmpty));
    return;
  }

  projects.forEach((project, index) => {
    grid.append(createProjectCard(project, definition, index));
  });
}

async function renderBilibiliSection(definition, token) {
  const sectionElement = dom.viewSections.get(definition.id);
  const grid = dom.grids.get(definition.id);
  if (!sectionElement || !grid) {
    return;
  }

  const data = state.sectionData.get(definition.id);
  const meta = sectionUiMeta(definition);
  dom.titles.get(definition.id).textContent = meta.title;
  dom.kickers.get(definition.id).textContent = meta.kicker;
  dom.descriptions.get(definition.id).textContent = meta.description;

  const items = (data?.projects ?? [])
    .map((item, index) => {
      const overrides = getSection(state.langConf, `${definition.id}.${item.id}`)?.values ?? {};
      return {
        ...item,
        title: String(
          overrides.title || item.title || t('bilibili.untitled'),
        ).trim(),
        picture: String(overrides.picture || item.picture || '').trim(),
        web: String(overrides.web || item.web || '').trim(),
        _order: index,
      };
    })
    .sort((a, b) => Number(b.top) - Number(a.top) || a._order - b._order);

  if (token !== state.renderToken) {
    return;
  }

  grid.replaceChildren();
  grid.setAttribute('aria-busy', 'false');
  sectionElement.hidden = false;
  sectionElement.classList.toggle('is-empty', items.length === 0);
  state.visibility.set(definition.id, true);

  if (items.length === 0) {
    const message = data?.error
      ? t('state.loadError')
      : meta.empty || t(definition.emptyKey);
    grid.append(createBilibiliEmpty(message));
    return;
  }

  items.forEach((item) => {
    grid.append(createBilibiliCard(item, definition));
  });
}

function createBilibiliCard(item, definition) {
  const href = hrefFor(item.web);
  const card = document.createElement(href ? 'a' : 'article');
  card.className = 'bili-card reveal';
  card.dataset.top = item.top ? '1' : '0';

  if (href) {
    card.href = href;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    card.setAttribute('aria-label', t('bilibili.open', { title: item.title }));
  }

  const cover = document.createElement('div');
  cover.className = 'bili-cover';

  const fallback = document.createElement('div');
  fallback.className = 'bili-cover-empty';
  const fallbackIcon = makeIcon(resolveIcon('bilibili.svg'), 'bili-cover-empty__icon');
  if (fallbackIcon) {
    fallback.append(fallbackIcon);
  }
  cover.append(fallback);

  if (item.picture) {
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = t('aria.image', { title: item.title });
    image.addEventListener('error', () => {
      cover.classList.add('is-missing');
      image.remove();
    });
    image.src = assetUrl(definition.folder, item.picture);
    cover.append(image);
  } else {
    cover.classList.add('is-missing');
  }

  if (item.top) {
    const badge = document.createElement('span');
    badge.className = 'bili-top-badge';
    badge.textContent = t('bilibili.top');
    cover.append(badge);
  }

  const play = document.createElement('span');
  play.className = 'bili-play';
  play.setAttribute('aria-hidden', 'true');
  play.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="rgba(17,24,39,.55)"/><path d="M10 8.2 16 12l-6 3.8V8.2Z" fill="#fff"/></svg>';
  cover.append(play);

  const brand = document.createElement('span');
  brand.className = 'bili-cover-brand';
  brand.setAttribute('aria-hidden', 'true');
  brand.textContent = 'BILIBILI';
  cover.append(brand);

  const info = document.createElement('div');
  info.className = 'bili-info';

  const title = document.createElement('h3');
  title.className = 'bili-title';
  title.textContent = item.title;

  const meta = document.createElement('p');
  meta.className = 'bili-meta';
  const chip = document.createElement('span');
  chip.className = 'bili-chip';
  chip.textContent = t('bilibili.badge');
  const id = document.createElement('span');
  id.className = 'bili-item-id';
  id.textContent = `#${item.id}`;
  meta.append(chip, id);
  if (item.time) {
    const time = document.createElement('span');
    time.className = 'item-time';
    time.textContent = item.time;
    meta.append(time);
  }

  info.append(title, meta);
  card.append(cover, info);
  observeReveal(card);
  return card;
}

function createBilibiliEmpty(message) {
  const wrapper = document.createElement('div');
  wrapper.className = 'bili-empty';

  const mark = document.createElement('span');
  mark.className = 'bili-empty__mark';
  const icon = makeIcon(resolveIcon('bilibili.svg'), 'bili-empty__icon');
  if (icon) {
    mark.append(icon);
  }

  const text = document.createElement('p');
  text.textContent = message;

  wrapper.append(mark, text);
  return wrapper;
}

/* --------------------------------------------------------------------------
   Personal updates
   -------------------------------------------------------------------------- */

async function prepareUpdates(definition) {
  const rawItems = state.sectionData.get(definition.id)?.projects ?? [];

  return Promise.all(
    rawItems.map(async (item) => {
      let markdown = '';
      let plain = '';
      let title = '';
      let contentError = false;
      const mdPath = String(item.md ?? '').trim();
      const linkHref = hrefFor(item.link);
      const isLink = !mdPath && Boolean(linkHref);

      if (mdPath) {
        try {
          const source = await fetchText(assetUrl(definition.folder, mdPath));
          const extracted = extractMarkdownTitle(source);
          markdown = extracted.body;
          plain = markdownToPlainText(extracted.body);
          title = extracted.title;
        } catch (error) {
          console.warn(error);
          contentError = true;
        }
      } else if (isLink) {
        title = prettyLinkName(linkHref);
      }

      const videoLocation = parseVideoLocation(item.videolocate);
      const videoUrl = !isLink && item.video && videoLocation
        ? assetUrl(definition.folder, item.video)
        : '';

      return {
        ...item,
        markdown,
        plain,
        title: title || item.time || t('updates.untitled'),
        isLink,
        linkHref,
        contentError,
        videoLocation,
        videoUrl,
        hasVideo: Boolean(videoUrl && videoLocation),
      };
    }),
  );
}

async function renderUpdatesSection(definition, token) {
  const sectionElement = dom.viewSections.get(definition.id);
  const grid = dom.grids.get(definition.id);
  if (!sectionElement || !grid) {
    return;
  }

  const data = state.sectionData.get(definition.id);
  const meta = sectionUiMeta(definition);
  dom.titles.get(definition.id).textContent = meta.title;
  dom.kickers.get(definition.id).textContent = meta.kicker;
  dom.descriptions.get(definition.id).textContent = meta.description;

  const updates = await prepareUpdates(definition);
  if (token !== state.renderToken) {
    return;
  }

  updates.forEach((update) => {
    update.sectionTitle = meta.title;
    update.sectionKicker = meta.kicker;
  });

  grid.replaceChildren();
  grid.setAttribute('aria-busy', 'false');
  sectionElement.hidden = false;
  sectionElement.classList.toggle('is-empty', updates.length === 0);
  state.visibility.set(definition.id, true);

  if (updates.length === 0) {
    const message = data?.error ? t('state.loadError') : t(definition.emptyKey);
    grid.append(createEmptyState(message));
    return;
  }

  updates.forEach((update) => {
    grid.append(createUpdateCard(update));
  });
}

function createUpdateCard(update) {
  const article = document.createElement('article');
  article.className = 'update-card reveal';

  const meta = document.createElement('div');
  meta.className = 'update-meta';

  const badge = document.createElement('span');
  badge.className = 'update-badge';
  badge.textContent = update.isLink ? t('updates.linkBadge') : t('updates.badge');

  const time = document.createElement('span');
  time.className = 'update-time';
  time.textContent = update.time || t('updates.untitledTime');

  meta.append(badge, time);
  if (update.hasVideo) {
    const videoBadge = document.createElement('span');
    videoBadge.className = 'update-video-badge';
    videoBadge.textContent = t('updates.containsVideo');
    meta.append(videoBadge);
  }

  const title = document.createElement('h3');
  title.className = 'update-title';
  title.textContent = update.title;

  const excerpt = document.createElement('p');
  excerpt.className = 'update-excerpt';
  const text = update.contentError
    ? t('error.content')
    : update.isLink
      ? update.linkHref
      : excerptText(update.plain, 220);
  if (!text) {
    excerpt.classList.add('is-empty');
  } else {
    excerpt.textContent = text;
  }

  const statsLine = document.createElement('p');
  statsLine.className = 'update-stats';
  const views = document.createElement('span');
  views.dataset.statKey = `update:${state.language?.code ?? DEFAULT_CODE}:${update.id}`;
  views.dataset.statTemplate = t('stats.views', { count: '{count}' });
  statsLine.append(views);

  const actions = document.createElement('div');
  actions.className = 'update-actions';
  const expandButton = makePillButton({
    label: t('action.expand'),
    variant: 'ghost',
    ariaLabel: t('aria.expand', { title: update.title }),
    onClick: () => openUpdateDetail(update, expandButton),
  });
  actions.append(expandButton);

  article.append(meta, title, excerpt, statsLine, actions);
  observeReveal(article);
  hydrateStats(article);
  return article;
}

function openUpdateDetail(update, trigger) {
  closeLinkModal({ restoreFocus: false });
  state.detailProject = update;
  state.detailReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;

  dom.detailKicker.textContent = update.sectionKicker;
  dom.detailIndex.textContent = `${t('section.updates.title')} / UPDATE ${String(update.id).padStart(2, '0')}`;
  dom.detailTitle.textContent = update.title || t('updates.untitled');
  dom.detailTime.hidden = !update.time;
  dom.detailTime.textContent = update.time || '';

  const statKey = `update:${state.language?.code ?? DEFAULT_CODE}:${update.id}`;
  const views = document.createElement('span');
  views.dataset.statKey = statKey;
  views.dataset.statTemplate = t('stats.views', { count: '{count}' });
  const online = document.createElement('span');
  online.dataset.statOnlineKey = statKey;
  online.dataset.statOnlineTemplate = t('stats.online', { count: '{count}' });
  dom.detailStats.replaceChildren(views, document.createTextNode(' · '), online);
  dom.detailStats.hidden = false;
  setStatsContent(statKey);
  hydrateStats(dom.detailStats);
  window.setTimeout(() => hydrateStats(document), 700);

  dom.detailBody.replaceChildren();
  dom.detailBody.classList.remove('is-empty');
  renderUpdateBody(update);

  dom.detailActions.replaceChildren();
  dom.detailActions.hidden = true;
  dom.detailMedia.hidden = true;
  dom.detailImage.removeAttribute('src');

  showDetailLayer();
}

function renderUpdateBody(update) {
  dom.detailBody.replaceChildren();

  if (update.contentError) {
    const error = document.createElement('p');
    error.className = 'update-text';
    error.textContent = t('error.content');
    dom.detailBody.append(error);
    return;
  }

  if (update.isLink) {
    const link = document.createElement('a');
    link.className = 'update-link';
    link.href = update.linkHref;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = update.linkHref;
    dom.detailBody.append(link);

    if (update.showcontent) {
      const frame = document.createElement('figure');
      frame.className = 'update-link-frame';
      const iframe = document.createElement('iframe');
      iframe.src = update.linkHref;
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer';
      iframe.setAttribute(
        'sandbox',
        'allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox',
      );
      iframe.title = update.title;
      frame.append(iframe);

      const caption = document.createElement('figcaption');
      caption.textContent = t('updates.iframeNote');
      frame.append(caption);
      dom.detailBody.append(frame);
    }
    return;
  }

  const lines = String(update.markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  let insertAt = lines.length;

  if (update.hasVideo) {
    if (update.videoLocation.mode === 'start') {
      insertAt = 0;
    } else if (update.videoLocation.mode === 'end') {
      insertAt = lines.length;
    } else if (update.videoLocation.mode === 'line') {
      insertAt = Math.min(update.videoLocation.afterLine, lines.length);
    }
  }

  const before = lines.slice(0, insertAt).join('\n');
  const after = lines.slice(insertAt).join('\n');

  appendUpdateMarkdown(before);

  if (update.hasVideo) {
    const figure = document.createElement('figure');
    figure.className = 'update-video';
    const video = document.createElement('video');
    video.controls = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.src = update.videoUrl;
    video.setAttribute('aria-label', t('aria.video', { title: update.title }));
    video.addEventListener('error', () => {
      figure.hidden = true;
    });
    figure.append(video);
    dom.detailBody.append(figure);
  }

  appendUpdateMarkdown(after);

  if (!update.markdown.trim() && !update.hasVideo) {
    dom.detailBody.classList.add('is-empty');
  }
}

function appendUpdateMarkdown(markdown) {
  if (!markdown || !markdown.trim()) {
    return;
  }
  const block = document.createElement('div');
  block.className = 'update-markdown markdown-body';
  block.innerHTML = renderMarkdown(markdown);
  dom.detailBody.append(block);
}

/* --------------------------------------------------------------------------
   Self-made music
   -------------------------------------------------------------------------- */

function normalizeMusicType(value) {
  const type = String(value ?? '').trim().toLowerCase();
  return ['album', 'music', 'mv'].includes(type) ? type : 'music';
}

function resolveMediaPath(value) {
  const clean = String(value ?? '').trim().replace(/\\/g, '/');
  if (!clean || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(clean)) {
    return '';
  }
  let path = clean.replace(/^\.?\//, '').replace(/^\/+/, '');
  if (path.startsWith('media/')) {
    path = path.slice('media/'.length);
  }
  if (!path || path.split('/').some((segment) => segment === '..' || segment === '.')) {
    return '';
  }
  return `media/${path}`;
}

function isVideoMedia(value) {
  return /\.(?:mp4|webm|mov|m4v|ogv)$/i.test(String(value ?? ''));
}

function buildPlayerHref(item, type, mode) {
  const mediaPath = resolveMediaPath(item.media);
  if (!mediaPath) {
    return '';
  }
  const params = new URLSearchParams({
    type: mode,
    src: mediaPath,
    title: item.title || '',
    id: String(item.id ?? ''),
    lang: state.language?.code ?? DEFAULT_CODE,
  });
  const poster = item.picture ? assetUrl('content/music', item.picture) : '';
  if (poster) {
    params.set('poster', poster);
  }
  return new URL(`player.html?${params.toString()}`, BASE_URL).href;
}

async function prepareMusicItems(definition) {
  const rawItems = state.sectionData.get(definition.id)?.projects ?? [];
  const localized = await Promise.all(
    rawItems.map((item) => localizeProject(definition, item)),
  );

  return localized.map((item) => {
    const type = normalizeMusicType(item.type);
    const mediaPath = resolveMediaPath(item.media);
    const hasLocal = Boolean(item.localplay && mediaPath);
    const mode = type === 'mv' || isVideoMedia(mediaPath) ? 'video' : 'audio';
    return {
      ...item,
      title: item.title === t('project.untitled') ? t('music.untitled') : item.title,
      type,
      mediaPath,
      hasLocal,
      hasExternal: item.links.length > 0,
      mode,
      playerHref: hasLocal ? buildPlayerHref(item, type, mode) : '',
      typeLabel: t(`music.type.${type}`),
    };
  });
}

async function renderMusicSection(definition, token) {
  const sectionElement = dom.viewSections.get(definition.id);
  const grid = dom.grids.get(definition.id);
  if (!sectionElement || !grid) {
    return;
  }

  const data = state.sectionData.get(definition.id);
  const meta = sectionUiMeta(definition);
  dom.titles.get(definition.id).textContent = meta.title;
  dom.kickers.get(definition.id).textContent = meta.kicker;
  dom.descriptions.get(definition.id).textContent = meta.description;

  const items = await prepareMusicItems(definition);
  if (token !== state.renderToken) {
    return;
  }

  items.forEach((item) => {
    item.sectionTitle = meta.title;
    item.sectionKicker = meta.kicker;
  });

  grid.replaceChildren();
  grid.setAttribute('aria-busy', 'false');
  sectionElement.hidden = false;
  sectionElement.classList.toggle('is-empty', items.length === 0);
  state.visibility.set(definition.id, true);

  if (items.length === 0) {
    const message = data?.error ? t('state.loadError') : t(definition.emptyKey);
    grid.append(createEmptyState(message));
    return;
  }

  const albums = items.filter((item) => item.type === 'album');
  const tracks = items.filter((item) => item.type !== 'album');
  grid.append(createMusicGroup('album', albums));
  if (tracks.length > 0) {
    grid.append(createMusicGroup('track', tracks));
  }
}

function createMusicGroup(groupType, items) {
  if (items.length === 0) {
    return document.createDocumentFragment();
  }

  const group = document.createElement('section');
  group.className = `music-group music-group--${groupType}`;

  const head = document.createElement('div');
  head.className = 'music-group-head';

  const title = document.createElement('h3');
  title.textContent = groupType === 'album' ? t('music.albums') : t('music.tracks');

  const count = document.createElement('span');
  count.textContent = String(items.length).padStart(2, '0');

  head.append(title, count);

  const grid = document.createElement('div');
  grid.className = 'music-grid';
  items.forEach((item) => grid.append(createMusicCard(item)));
  group.append(head, grid);
  return group;
}

function createMusicCard(item) {
  const article = document.createElement('article');
  article.className = `music-card music-card--${item.type} reveal`;

  const cover = document.createElement('div');
  cover.className = 'music-cover';

  if (item.picture) {
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = t('aria.image', { title: item.title });
    image.addEventListener('error', () => {
      image.remove();
      cover.classList.add('is-missing');
    });
    image.src = assetUrl('content/music', item.picture);
    cover.append(image);
  } else {
    cover.classList.add('is-missing');
  }

  const fallback = document.createElement('span');
  fallback.className = 'music-cover-note';
  fallback.setAttribute('aria-hidden', 'true');
  fallback.textContent = '♪';
  cover.append(fallback);

  const typeBadge = document.createElement('span');
  typeBadge.className = 'music-type-badge';
  typeBadge.textContent = item.typeLabel;
  cover.append(typeBadge);

  const body = document.createElement('div');
  body.className = 'music-body';

  const meta = document.createElement('p');
  meta.className = 'music-meta';
  const type = document.createElement('span');
  type.className = 'music-type-label';
  type.textContent = item.typeLabel;
  meta.append(type);
  if (item.time) {
    const time = document.createElement('span');
    time.className = 'item-time';
    time.textContent = item.time;
    meta.append(time);
  }

  const title = document.createElement('h3');
  title.className = 'music-title';
  title.textContent = item.title;

  const excerpt = document.createElement('p');
  excerpt.className = 'music-excerpt';
  const text = item.contentError ? t('error.content') : excerptText(item.content, 120);
  if (!text) {
    excerpt.classList.add('is-empty');
  } else {
    excerpt.textContent = text;
  }

  const statsLine = document.createElement('p');
  statsLine.className = 'music-stats';
  const plays = document.createElement('span');
  plays.dataset.statKey = `music:${item.id}`;
  plays.dataset.statTemplate = t('stats.plays', { count: '{count}' });
  statsLine.append(plays);

  const actions = document.createElement('div');
  actions.className = 'music-actions';

  const expandButton = makePillButton({
    label: t('action.expand'),
    variant: 'ghost',
    ariaLabel: t('aria.expand', { title: item.title }),
    onClick: () => openMusicDetail(item, expandButton),
  });
  actions.append(expandButton);
  actions.append(...createMusicPlaybackControls(item, 'card'));

  body.append(meta, title, excerpt, statsLine, actions);
  article.append(cover, body);
  observeReveal(article);
  hydrateStats(article);
  return article;
}

function createMusicPlaybackControls(item, context) {
  const controls = [];

  if (item.hasLocal && item.playerHref) {
    controls.push(
      makePillButton({
        label: t('action.localPlay'),
        variant: 'solid',
        href: item.playerHref,
        ariaLabel: t('aria.player', { title: item.title }),
        newTab: false,
      }),
    );
  }

  if (item.hasExternal) {
    const firstLink = item.links[0];
    const icon = resolveIcon(firstLink?.icon || item.icons?.[0] || '');
    const variant = item.hasLocal ? 'ghost' : 'solid';

    if (item.links.length === 1) {
      controls.push(
        makePillButton({
          label: t('action.externalPlay'),
          variant,
          href: firstLink.href,
          icon,
        }),
      );
    } else {
      controls.push(
        makePillButton({
          label: t('action.externalPlay'),
          variant,
          icon,
          ariaLabel: t('aria.multiple', { title: item.title }),
          onClick: () => openLinkModal(item, document.activeElement),
        }),
      );
    }
  }

  if (context === 'detail') {
    return controls;
  }
  return controls;
}

function openMusicDetail(item, trigger) {
  closeLinkModal({ restoreFocus: false });
  state.detailProject = item;
  state.detailReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;

  dom.detailKicker.textContent = `${t('section.music.kicker')} / ${item.typeLabel}`;
  dom.detailIndex.textContent = `${t('section.music.title')} / ${String(item.id).padStart(2, '0')}`;
  dom.detailTitle.textContent = item.title;
  dom.detailTime.hidden = !item.time;
  dom.detailTime.textContent = item.time || '';
  if (dom.detailStats) dom.detailStats.hidden = true;

  dom.detailBody.replaceChildren();
  dom.detailBody.classList.remove('is-empty');
  if (item.contentError) {
    dom.detailBody.textContent = t('error.content');
  } else if (item.content.trim()) {
    appendParagraphs(dom.detailBody, item.content);
  } else {
    dom.detailBody.classList.add('is-empty');
  }

  dom.detailActions.replaceChildren();
  const controls = createMusicPlaybackControls(item, 'detail');
  dom.detailActions.hidden = controls.length === 0;
  dom.detailActions.append(...controls);

  if (item.picture) {
    dom.detailMedia.hidden = false;
    dom.detailImage.alt = t('aria.image', { title: item.title });
    dom.detailImage.src = assetUrl('content/music', item.picture);
  } else {
    dom.detailMedia.hidden = true;
    dom.detailImage.removeAttribute('src');
  }

  showDetailLayer();
}

async function localizeProject(definition, rawProject) {
  const overrides = projectTranslation(definition, rawProject);
  const title = String(
    overrides.title ||
      rawProject.title ||
      (rawProject.kind === 'studio' ? t('studio.title') : t('project.untitled')),
  ).trim();

  const hasContentOverride = Object.prototype.hasOwnProperty.call(overrides, 'content');
  const contentSource = hasContentOverride ? overrides.content : rawProject.content;
  const resolvedContent = await resolveContent(definition.folder, contentSource);

  const links = rawProject.links
    .map((link, index) => {
      const href = hrefFor(link.url);
      return href ? { ...link, href, iconIndex: index } : null;
    })
    .filter(Boolean);

  return {
    ...rawProject,
    uid: `${definition.id}:${rawProject.id}`,
    sectionId: definition.id,
    title,
    content: resolvedContent ?? '',
    contentError: resolvedContent === null,
    links,
  };
}

function projectTranslation(definition, project) {
  const candidates =
    project.kind === 'studio'
      ? [`${definition.id}.${project.id}`, project.id]
      : [`${definition.id}.${project.id}`];

  for (const candidate of candidates) {
    const section = getSection(state.langConf, candidate);
    if (section) {
      return section.values;
    }
  }
  return {};
}

function createProjectCard(project, definition, index) {
  const article = document.createElement('article');
  article.className = 'project-card reveal';
  if (project.kind === 'studio') {
    article.classList.add('project-card--featured');
  }
  article.dataset.uid = project.uid;

  if (project.picture) {
    const media = document.createElement('div');
    media.className = 'project-media';
    if (project.kind === 'studio') {
      media.classList.add('project-media--studio');
    }
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = t('aria.image', { title: project.title });
    image.addEventListener('error', () => {
      media.hidden = true;
    });
    image.src = assetUrl(definition.folder, project.picture);
    media.append(image);
    article.append(media);
  }

  const body = document.createElement('div');
  body.className = 'project-body';

  const meta = document.createElement('p');
  meta.className = 'project-meta';
  meta.textContent =
    project.kind === 'studio'
      ? t('project.studioLabel')
      : `${t('project.label')} ${String(project.id).padStart(2, '0')}`;
  if (project.time) {
    const time = document.createElement('span');
    time.className = 'item-time';
    time.textContent = project.time;
    meta.append(time);
  }
  body.append(meta);

  const title = document.createElement('h3');
  title.className = 'project-title';
  title.textContent = project.title;
  body.append(title);

  const excerpt = project.contentError ? t('error.content') : excerptText(project.content);
  const excerptElement = document.createElement('p');
  excerptElement.className = 'project-excerpt';
  if (!excerpt) {
    excerptElement.classList.add('is-empty');
  } else {
    excerptElement.textContent = excerpt;
  }
  body.append(excerptElement);

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const expandButton = makePillButton({
    label: t('action.expand'),
    variant: 'ghost',
    ariaLabel: t('aria.expand', { title: project.title }),
    onClick: () => openDetail(project, expandButton),
  });
  expandButton.dataset.action = 'expand';

  const jumpControl = createJumpControl(project, definition, {
    onOpenLinks: (trigger) => openLinkModal(project, trigger),
  });

  actions.append(expandButton, jumpControl);
  body.append(actions);
  article.append(body);
  observeReveal(article);
  return article;
}

function createJumpControl(project, definition, options = {}) {
  const hasLinks = project.links.length > 0;
  if (!hasLinks) {
    return makePillButton({
      label: t('action.noLink'),
      variant: 'solid',
      disabled: true,
    });
  }

  const singleLink = project.links.length === 1 ? project.links[0] : null;
  const defaultLabel =
    project.kind === 'studio' ? t('action.gameSite') : t(definition.jumpKey);
  const label = singleLink?.label || defaultLabel;
  const icon = resolveIcon(project.links[0]?.icon || project.icons?.[0] || '');

  if (project.links.length === 1) {
    return makePillButton({
      label,
      variant: 'solid',
      href: project.links[0].href,
      icon,
    });
  }

  return makePillButton({
    label,
    variant: 'solid',
    icon,
    ariaLabel: t('aria.multiple', { title: project.title }),
    onClick: () => options.onOpenLinks?.(document.activeElement),
  });
}

function createEmptyState(message, fullHeight) {
  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state';
  if (fullHeight) {
    wrapper.classList.add('empty-state--full');
  }

  const inner = document.createElement('div');
  inner.className = 'empty-state__inner';

  const mark = document.createElement('span');
  mark.className = 'empty-state__mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = '乂';

  const text = document.createElement('p');
  text.textContent = message;

  inner.append(mark, text);
  wrapper.append(inner);
  return wrapper;
}

function makePillButton({
  label,
  variant = 'solid',
  href = '',
  icon = '',
  ariaLabel = '',
  onClick = null,
  disabled = false,
  newTab = true,
}) {
  const element = href ? document.createElement('a') : document.createElement('button');
  element.className = `pill-btn pill-btn--${variant}`;

  if (href) {
    element.href = href;
    if (newTab) {
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
    }
  } else {
    element.type = 'button';
  }

  if (disabled) {
    element.disabled = true;
    element.setAttribute('aria-disabled', 'true');
  }

  if (ariaLabel) {
    element.setAttribute('aria-label', ariaLabel);
  }

  const iconElement = makeIcon(icon, 'btn-icon');
  if (iconElement) {
    iconElement.setAttribute('aria-hidden', 'true');
    element.append(iconElement);
  }

  const text = document.createElement('span');
  text.className = 'btn-label';
  text.textContent = label;
  element.append(text);

  if (onClick && !disabled) {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      onClick(element);
    });
  }

  return element;
}

function makeIcon(src, className) {
  if (!src) {
    return null;
  }
  const image = document.createElement('img');
  image.className = className;
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    image.classList.add('is-missing');
  });
  image.src = src;
  return image;
}

function updateMetadata(hero) {
  const siteName = t('site.name') || hero.nickname;
  document.title = `${siteName} · ${t('brand.sub')}`;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.setAttribute('content', t('meta.description', { name: siteName }));
  }
}

function updateNavVisibility() {
  for (const link of dom.currentNavLinks) {
    if (link.dataset.navSection === 'home') {
      link.hidden = false;
      continue;
    }
    link.hidden = state.visibility.get(link.dataset.navSection) !== true;
  }
}

/* --------------------------------------------------------------------------
   Detail view
   -------------------------------------------------------------------------- */

function openDetail(project, trigger) {
  closeLinkModal({ restoreFocus: false });
  state.detailProject = project;
  state.detailReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;

  dom.detailKicker.textContent = project.sectionKicker;
  dom.detailIndex.textContent = detailIndexText(project);
  dom.detailTitle.textContent = project.title;
  dom.detailTime.hidden = !project.time;
  dom.detailTime.textContent = project.time || '';
  if (dom.detailStats) dom.detailStats.hidden = true;

  dom.detailBody.replaceChildren();
  dom.detailBody.classList.remove('is-empty');
  if (project.contentError) {
    dom.detailBody.textContent = t('error.content');
  } else if (project.content.trim()) {
    appendParagraphs(dom.detailBody, project.content);
  } else {
    dom.detailBody.classList.add('is-empty');
  }

  const definition =
    SECTION_DEFS.find((item) => item.id === project.sectionId) ?? SECTION_DEFS[0];

  dom.detailActions.replaceChildren();
  dom.detailActions.hidden = false;
  dom.detailActions.append(
    createJumpControl(project, definition, {
      onOpenLinks: (button) => openLinkModal(project, button),
    }),
  );

  if (project.picture) {
    dom.detailMedia.hidden = false;
    dom.detailImage.alt = t('aria.image', { title: project.title });
    dom.detailImage.src = assetUrl(definition.folder, project.picture);
  } else {
    dom.detailMedia.hidden = true;
    dom.detailImage.removeAttribute('src');
  }

  showDetailLayer();
}

function showDetailLayer() {
  dom.detail.hidden = false;
  dom.detailScroll.scrollTop = 0;
  syncPageInert();
  syncBodyLock();
  dom.detailBack.focus({ preventScroll: true });
}

function detailIndexText(project) {
  const kind =
    project.kind === 'studio'
      ? t('project.studioLabel')
      : `${t('project.label')} ${String(project.id).padStart(2, '0')}`;
  return `${project.sectionTitle ?? ''} / ${kind}`;
}

function closeDetail(options = {}) {
  if (dom.detail.hidden) {
    return;
  }
  closeLinkModal({ restoreFocus: false });
  dom.detail.hidden = true;
  state.detailProject = null;
  setStatsContent('');
  if (dom.detailStats) {
    dom.detailStats.hidden = true;
  }
  syncPageInert();
  syncBodyLock();

  if (options.restoreFocus !== false && state.detailReturnFocus instanceof HTMLElement) {
    state.detailReturnFocus.focus({ preventScroll: true });
  }
  state.detailReturnFocus = null;
}

/* --------------------------------------------------------------------------
   Multiple links modal
   -------------------------------------------------------------------------- */

function openLinkModal(project, trigger) {
  if (project.links.length < 2) {
    return;
  }
  state.modalProject = project;
  state.modalReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;

  dom.linkModalTitle.textContent = t('link.modal.title');
  dom.linkModalHint.textContent = `${project.title} · ${t('link.modal.hint')}`;
  dom.linkList.replaceChildren();

  project.links.forEach((link, index) => {
    const anchor = document.createElement('a');
    anchor.className = 'link-item';
    anchor.href = link.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';

    const name = link.label || prettyLinkName(link.href);
    anchor.setAttribute('aria-label', t('link.open', { name }));

    const icon = resolveIcon(link.icon || project.icons?.[link.iconIndex ?? index] || '');
    if (icon) {
      const iconWrap = document.createElement('span');
      iconWrap.className = 'link-item__icon-wrap';
      const image = makeIcon(icon, 'link-item__icon');
      if (image) {
        iconWrap.append(image);
      }
      anchor.append(iconWrap);
    } else {
      anchor.classList.add('no-icon');
    }

    const copy = document.createElement('span');
    copy.className = 'link-item__copy';
    const nameElement = document.createElement('span');
    nameElement.className = 'link-item__name';
    nameElement.textContent = name;
    const hostElement = document.createElement('span');
    hostElement.className = 'link-item__host';
    hostElement.textContent = prettyLinkHost(link.href);
    copy.append(nameElement, hostElement);
    anchor.append(copy);

    const arrow = document.createElement('span');
    arrow.className = 'link-item__arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML =
      '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M7 13 13 7M8 7h5v5"/></svg>';
    anchor.append(arrow);

    anchor.addEventListener('click', () => closeLinkModal({ restoreFocus: false }));
    dom.linkList.append(anchor);
  });

  dom.linkModal.hidden = false;
  syncPageInert();
  syncBodyLock();
  dom.modalClose.focus({ preventScroll: true });
}

function closeLinkModal(options = {}) {
  if (dom.linkModal.hidden) {
    return;
  }
  dom.linkModal.hidden = true;
  state.modalProject = null;
  if (!dom.detail.hidden) {
    dom.detail.inert = false;
  }
  syncPageInert();
  syncBodyLock();

  if (options.restoreFocus !== false && state.modalReturnFocus instanceof HTMLElement) {
    state.modalReturnFocus.focus({ preventScroll: true });
  }
  state.modalReturnFocus = null;
}

/* --------------------------------------------------------------------------
   LICENSE / README document modal
   -------------------------------------------------------------------------- */

function sliceLineRanges(lines, ranges) {
  return ranges
    .map(([start, end]) => {
      const from = Math.max(1, Number(start) || 1);
      const to = Math.min(lines.length, Number(end) || lines.length);
      return lines.slice(from - 1, to).join('\n');
    })
    .join('\n');
}

async function openInfoModal(type, trigger) {
  if (!['license', 'readme'].includes(type)) {
    return;
  }

  closeWechatPanels();
  closeLinkModal({ restoreFocus: false });
  state.infoType = type;
  state.infoReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;

  dom.infoTitle.textContent =
    type === 'license' ? t('info.licenseTitle') : t('info.readmeTitle');
  dom.infoBody.className = 'info-body';
  dom.infoBody.textContent = t('info.loading');
  dom.infoBody.scrollTop = 0;
  dom.infoModal.hidden = false;
  syncPageInert();
  syncBodyLock();
  dom.infoClose.focus({ preventScroll: true });

  try {
    const path = type === 'license' ? 'LICENSE' : 'README.md';
    const text = await fetchText(new URL(path, BASE_URL));
    if (dom.infoModal.hidden || state.infoType !== type) {
      return;
    }

    dom.infoBody.replaceChildren();
    const lines = text.split(/\r?\n/);
    if (type === 'license') {
      const ranges =
        LICENSE_LANGUAGE_RANGES[state.language?.code] ?? LICENSE_LANGUAGE_RANGES[DEFAULT_CODE];
      const selected = sliceLineRanges(lines, ranges);
      const pre = document.createElement('pre');
      pre.className = 'license-text';
      pre.textContent = selected;
      dom.infoBody.append(pre);
    } else {
      const range =
        README_LANGUAGE_RANGES[state.language?.code] ?? README_LANGUAGE_RANGES[DEFAULT_CODE];
      const selected = lines
        .slice(Math.max(1, range[0]) - 1, Math.min(lines.length, range[1]))
        .filter((line) => !README_SECTION_MARKERS.test(line))
        .join('\n');
      dom.infoBody.classList.add('markdown-body');
      dom.infoBody.innerHTML = renderMarkdown(selected);
    }
  } catch (error) {
    console.warn(error);
    dom.infoBody.textContent = t('info.loadError');
  }
}

function closeInfoModal(options = {}) {
  if (dom.infoModal.hidden) {
    return;
  }
  dom.infoModal.hidden = true;
  state.infoType = null;
  syncPageInert();
  syncBodyLock();

  if (options.restoreFocus !== false && state.infoReturnFocus instanceof HTMLElement) {
    state.infoReturnFocus.focus({ preventScroll: true });
  }
  state.infoReturnFocus = null;
}

function syncPageInert() {
  const detailOpen = !dom.detail.hidden;
  const modalOpen = !dom.linkModal.hidden;
  const infoOpen = !dom.infoModal.hidden;
  const overlayOpen = detailOpen || modalOpen || infoOpen;
  dom.header.inert = overlayOpen;
  dom.main.inert = overlayOpen;
  dom.footer.inert = overlayOpen;
  dom.skipLink.inert = overlayOpen;
  dom.detail.inert = modalOpen || infoOpen;
}

function syncBodyLock() {
  document.body.classList.toggle(
    'is-locked',
    !dom.detail.hidden || !dom.linkModal.hidden || !dom.infoModal.hidden,
  );
}

function handleGlobalKeydown(event) {
  if (event.key === 'Escape') {
    if (!dom.linkModal.hidden) {
      event.preventDefault();
      closeLinkModal();
      return;
    }
    if (!dom.infoModal.hidden) {
      event.preventDefault();
      closeInfoModal();
      return;
    }
    if (!dom.detail.hidden) {
      event.preventDefault();
      closeDetail();
      return;
    }
    closeWechatPanels();
  }

  if (event.key !== 'Tab') {
    return;
  }

  const dialog = !dom.linkModal.hidden
    ? dom.linkModal.querySelector('.modal-panel')
    : !dom.infoModal.hidden
      ? dom.infoModal.querySelector('.info-panel')
      : !dom.detail.hidden
        ? dom.detail
        : null;
  if (!dialog) {
    return;
  }

  const focusable = [
    ...dialog.querySelectorAll(
      'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((element) => !element.hidden && element.getClientRects().length > 0);

  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/* --------------------------------------------------------------------------
   Navigation, reveal and misc.
   -------------------------------------------------------------------------- */

function scheduleNavUpdate() {
  if (state.navFrame) {
    return;
  }
  state.navFrame = window.requestAnimationFrame(() => {
    state.navFrame = 0;
    updateCurrentNav();
  });
}

function updateCurrentNav() {
  const threshold = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 78;
  let current = 'home';

  for (const definition of SECTION_DEFS) {
    if (state.visibility.get(definition.id) !== true) {
      continue;
    }
    const element = dom.viewSections.get(definition.id);
    if (element && element.getBoundingClientRect().top <= threshold + 65) {
      current = definition.id;
    }
  }

  setCurrentNav(current);
}

function setCurrentNav(sectionId) {
  for (const link of dom.currentNavLinks) {
    link.classList.toggle('is-current', link.dataset.navSection === sectionId);
    if (link.dataset.navSection === sectionId) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function setupRevealObserver() {
  const elements = document.querySelectorAll('.section-head');
  for (const element of elements) {
    element.classList.add('reveal');
    observeReveal(element);
  }
}

function observeReveal(element) {
  if (!('IntersectionObserver' in window)) {
    element.classList.add('is-visible');
    return;
  }
  if (!state.revealObserver) {
    state.revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            state.revealObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
  }
  state.revealObserver.observe(element);
}

function setCopyrightYear() {
  const year = document.getElementById('copyrightYear');
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }
}

function showToast(message) {
  if (!message) {
    return;
  }
  dom.toast.textContent = message;
  dom.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove('is-visible');
  }, 4200);
}

/* --------------------------------------------------------------------------
   Small utilities
   -------------------------------------------------------------------------- */

function textToHtml(text) {
  return escapeHtml(String(text).trim())
    .replace(/\n{2,}/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

function appendParagraphs(container, text) {
  const paragraphs = String(text)
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  for (const paragraph of paragraphs) {
    const element = document.createElement('p');
    element.innerHTML = escapeHtml(paragraph).replace(/\n/g, '<br>');
    container.append(element);
  }
}

function excerptText(text, maxLength = 148) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  const characters = Array.from(normalized);
  if (characters.length <= maxLength) {
    return normalized;
  }
  return `${characters.slice(0, maxLength).join('')}…`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hrefFor(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  try {
    const url = new URL(trimmed, BASE_URL);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
      return url.href;
    }
  } catch {
    // 非法链接直接隐藏。
  }
  return '';
}

function assetUrl(folder, value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  if (/^data:image\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^(https?:)?\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed, BASE_URL).href;
    } catch {
      return '';
    }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return '';
  }

  const cleanFolder = String(folder ?? '')
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '');
  const cleanFile = trimmed
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .replace(/^\/+/, '');
  if (!cleanFile) {
    return '';
  }
  const path = cleanFolder ? `${cleanFolder}/${cleanFile}` : cleanFile;
  try {
    return new URL(path, BASE_URL).href;
  } catch {
    return '';
  }
}

function resolveIcon(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  if (/^(https?:)?\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) {
    try {
      return new URL(trimmed, BASE_URL).href;
    } catch {
      return '';
    }
  }
  const clean = trimmed.replace(/\\/g, '/').replace(/^\.?\//, '').replace(/^\/+/, '');
  if (!clean) {
    return '';
  }
  const path = clean.startsWith('icon/') || clean.includes('/') ? clean : `icon/${clean}`;
  return new URL(path, BASE_URL).href;
}

function prettyLinkName(href) {
  try {
    const url = new URL(href);
    if (url.protocol === 'mailto:') {
      return url.pathname;
    }
    return url.hostname.replace(/^www\./i, '') || href;
  } catch {
    return href;
  }
}

function prettyLinkHost(href) {
  try {
    const url = new URL(href);
    if (url.protocol === 'mailto:') {
      return url.href;
    }
    const path = `${url.pathname}${url.search}`.replace(/\/$/, '');
    return `${url.hostname.replace(/^www\./i, '')}${path === '/' ? '' : path}`;
  } catch {
    return href;
  }
}
