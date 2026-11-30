const STATS_ENDPOINT = 'https://scintillating-fenglisu-8ce07a.netlify.app';
const SESSION_KEY = 'esric-stats-session';
const HEARTBEAT_MS = 90000;

const state = {
  scope: 'main',
  lang: 'zh-CN',
  path: '/',
  entry: '',
  session: '',
  content: '',
  music: '',
  initialized: false,
  online: 0,
};

function makeSessionId() {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
  } catch {
    // sessionStorage may be blocked.
  }

  let id = '';
  try {
    id = crypto.randomUUID();
  } catch {
    id = '';
  }
  if (!id) {
    id = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
  try {
    window.sessionStorage.setItem(SESSION_KEY, id);
  } catch {
    // Ignore storage failures.
  }
  return id;
}

function pathValue() {
  return window.location.pathname;
}

function textTemplate(element, count, fallback) {
  if (!element) return;
  const template = element.dataset.statTemplate || fallback || '{count}';
  element.textContent = template.replace(/\{count\}/g, String(count));
}

function setOnline(count) {
  state.online = Number(count) || 0;
  const element = document.getElementById('onlineCount');
  if (!element) return;
  const template = element.dataset.onlineTemplate || 'Online now: {count}';
  element.textContent = template.replace(/\{count\}/g, String(state.online));
}

async function request(path, options = {}) {
  try {
    const headers = { ...(options.headers ?? {}) };
    if (options.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${STATS_ENDPOINT}${path}`, {
      cache: 'no-store',
      credentials: 'omit',
      ...options,
      headers,
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function payload(extra = {}) {
  return {
    session: state.session,
    scope: state.scope,
    lang: state.lang,
    path: state.path,
    entry: state.entry,
    content: state.content,
    music: state.music,
    ...extra,
  };
}

export function track(type, extra = {}) {
  if (!state.session) return;
  const body = payload({ type, ...extra });
  request('/api/event', {
    method: 'POST',
    body: JSON.stringify(body),
    credentials: 'omit',
  });
}

async function heartbeat() {
  if (!state.session) return null;
  const data = await request('/api/heartbeat', {
    method: 'POST',
    body: JSON.stringify(payload()),
  });
  if (!data || !data.ok) return null;
  setOnline(data.online);
  document.dispatchEvent(new CustomEvent('stats:heartbeat', { detail: data }));
  return data;
}

export function setContent(key) {
  const next = String(key ?? '');
  if (next === state.content) return;
  state.content = next;
  if (next) {
    track('update_open', {
      id: next.replace(/^update:[^:]+:/, ''),
      counter: next,
    });
  }
  heartbeat();
}

export function setMusic(key) {
  const next = String(key ?? '');
  if (next === state.music) return;
  state.music = next;
  heartbeat();
}

export function trackMusicPlay(id) {
  const key = String(id ?? '');
  if (!key) return;
  track('music_play', { id: key, counter: `music:${key}` });
  setMusic(key);
}

export async function fetchStats({ keys = [], contents = [], content = '', music = '' } = {}) {
  const params = new URLSearchParams();
  params.set('scope', state.scope);
  if (keys.length) params.set('keys', keys.join(','));
  if (contents.length) params.set('contents', contents.join(','));
  if (content) params.set('content', content);
  if (music) params.set('music', music);
  return request(`/api/stats?${params.toString()}`);
}

export async function hydrateStats(root = document) {
  const viewNodes = [...root.querySelectorAll('[data-stat-key]')];
  const onlineNodes = [...root.querySelectorAll('[data-stat-online-key]')];
  const keys = [...new Set(viewNodes.map((node) => node.dataset.statKey).filter(Boolean))];
  const contents = [
    ...new Set(onlineNodes.map((node) => node.dataset.statOnlineKey).filter(Boolean)),
  ];
  if (!keys.length && !contents.length) return;

  const singleContent = contents.length === 1 ? contents[0] : '';
  const data = await fetchStats({
    keys,
    contents: contents.length > 1 ? contents : [],
    content: singleContent,
  });
  if (!data) return;

  for (const node of viewNodes) {
    const key = node.dataset.statKey;
    textTemplate(node, data.counts?.[key] ?? 0, node.dataset.statTemplate || '{count}');
  }

  for (const node of onlineNodes) {
    const key = node.dataset.statOnlineKey;
    const count =
      key === singleContent
        ? data.contentOnline ?? 0
        : data.contentOnlineMap?.[key] ?? 0;
    textTemplate(node, count, node.dataset.statOnlineTemplate || '{count}');
  }

  for (const node of root.querySelectorAll('[data-stat-total-online]')) {
    textTemplate(node, data.online ?? 0, node.dataset.statTemplate || '{count}');
  }
  return data;
}

function bindInteractions() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('a,button');
    if (!target || target.hasAttribute('data-no-stats')) return;
    if (target.closest('#infoModal, #linkModal, #detail')) return;
    const action =
      target.dataset.statsLabel ||
      target.getAttribute('aria-label') ||
      target.textContent.trim().replace(/\s+/g, ' ');
    if (!action) return;
    track('ui_click', {
      action: action.slice(0, 80),
      id: target.id || '',
    });
  });

  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target;
        const id = section.id;
        if (!id || seen.has(id)) continue;
        seen.add(id);
        track('section_view', { id });
      }
    },
    { threshold: 0.18 },
  );
  for (const section of document.querySelectorAll('main .section')) {
    observer.observe(section);
  }
}

export function initStats({ lang = 'zh-CN', scope = 'main', entry = '' } = {}) {
  if (state.initialized) return;
  state.initialized = true;
  state.lang = lang;
  state.scope = scope;
  state.entry = entry;
  state.path = pathValue();
  state.session = makeSessionId();

  track('page_view', {
    counter: scope === 'ie' ? `ie:page:${entry || 'direct'}` : `page:${lang}:${state.path}`,
  });
  heartbeat();
  window.setInterval(heartbeat, HEARTBEAT_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') heartbeat();
  });
  bindInteractions();
  hydrateStats(document);
}

export { STATS_ENDPOINT, state as statsState };
