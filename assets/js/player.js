import { fetchStats, initStats, setMusic, trackMusicPlay } from './stats.js';

const params = new URLSearchParams(window.location.search);
const mediaType = params.get('type') === 'video' ? 'video' : 'audio';
const title = params.get('title') || '站内播放';
const rawSrc = params.get('src') || '';
const rawPoster = params.get('poster') || '';
const trackId = params.get('id') || '';
const pageLang = params.get('lang') || 'zh-CN';

const panel = document.getElementById('playerPanel');
const media = document.getElementById('playerMedia');
const typeLabel = document.getElementById('playerType');
const titleElement = document.getElementById('trackTitle');
const note = document.getElementById('playerNote');
const playerStats = document.getElementById('playerStats');
const errorPanel = document.getElementById('playerError');

const statsLabels =
  pageLang === 'en-US'
    ? { line: '{plays} plays · {online} listening' }
    : pageLang === 'zh-TW'
      ? { line: '播放 {plays} 次 · 正在收聽 {online} 人' }
      : { line: '播放 {plays} 次 · 正在收听 {online} 人' };
let currentPlays = 0;

function renderPlayerStats(online) {
  if (!playerStats || !trackId) return;
  playerStats.textContent = statsLabels.line
    .replace(/\{plays\}/g, String(currentPlays))
    .replace(/\{online\}/g, String(Number(online) || 0));
}

async function refreshPlayerStats() {
  if (!trackId) return;
  const data = await fetchStats({
    keys: [`music:${trackId}`],
    music: trackId,
  });
  if (!data) return;
  currentPlays = Number(data.counts?.[`music:${trackId}`] || 0);
  renderPlayerStats(data.musicOnline);
}

function bindMedia(element) {
  if (!trackId) return;
  element.addEventListener('play', () => {
    trackMusicPlay(trackId);
    refreshPlayerStats();
    window.setTimeout(refreshPlayerStats, 700);
  });
  element.addEventListener('pause', () => {
    setMusic('');
  });
  element.addEventListener('ended', () => {
    setMusic('');
  });
}

document.addEventListener('stats:heartbeat', (event) => {
  if (trackId && event.detail?.musicOnline !== undefined) {
    renderPlayerStats(event.detail.musicOnline);
  }
});

initStats({ lang: pageLang });
if (trackId) {
  refreshPlayerStats();
}

function safeMediaUrl(value) {
  try {
    const url = new URL(value, document.baseURI);
    const mediaBase = new URL('media/', document.baseURI);
    if (url.origin !== window.location.origin) {
      return '';
    }
    if (!url.pathname.startsWith(mediaBase.pathname)) {
      return '';
    }
    return url.href;
  } catch {
    return '';
  }
}

function safePosterUrl(value) {
  if (!value) {
    return '';
  }
  try {
    const url = new URL(value, document.baseURI);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function showError() {
  panel.hidden = true;
  errorPanel.hidden = false;
}

function createArtwork(posterUrl) {
  const artwork = document.createElement('div');
  artwork.className = 'player-art';

  if (posterUrl) {
    const image = document.createElement('img');
    image.alt = '';
    image.src = posterUrl;
    image.addEventListener('error', () => {
      image.remove();
      artwork.classList.add('is-missing');
    });
    artwork.append(image);
  } else {
    artwork.classList.add('is-missing');
  }

  const note = document.createElement('span');
  note.className = 'player-art__note';
  note.setAttribute('aria-hidden', 'true');
  note.textContent = '♪';
  artwork.append(note);
  return artwork;
}

function createAudio(mediaUrl, posterUrl) {
  panel.classList.add('player-panel--audio');
  typeLabel.textContent = '音频';
  note.textContent = '使用浏览器标准音频播放控件。';
  media.append(createArtwork(posterUrl));

  const audio = document.createElement('audio');
  audio.controls = true;
  audio.autoplay = true;
  audio.preload = 'metadata';
  audio.src = mediaUrl;
  audio.setAttribute('aria-label', title);
  bindMedia(audio);
  media.append(audio);
}

function createVideo(mediaUrl, posterUrl) {
  panel.classList.add('player-panel--video');
  typeLabel.textContent = 'MV';
  note.textContent = 'MV 只显示播放画面，不显示播放控件；点击画面播放或暂停。';

  const frame = document.createElement('div');
  frame.className = 'player-video-frame';

  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'metadata';
  video.tabIndex = 0;
  video.autoplay = true;
  video.src = mediaUrl;
  if (posterUrl) {
    video.poster = posterUrl;
  }
  video.setAttribute('aria-label', `${title}，点击播放或暂停`);
  bindMedia(video);

  const toggle = () => {
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  video.addEventListener('click', toggle);
  video.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle();
    }
  });
  video.addEventListener('play', () => frame.classList.add('is-playing'));
  video.addEventListener('pause', () => frame.classList.remove('is-playing'));

  frame.append(video);
  media.append(frame);
  video.play().catch(() => {});
}

const mediaUrl = safeMediaUrl(rawSrc);
if (!mediaUrl) {
  showError();
} else {
  titleElement.textContent = title;
  document.title = `${title} · 站内播放`;
  const posterUrl = safePosterUrl(rawPoster);
  if (mediaType === 'video') {
    createVideo(mediaUrl, posterUrl);
  } else {
    createAudio(mediaUrl, posterUrl);
  }
}
