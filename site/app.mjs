import { API_URL, SOURCES, validateRelease, fromGitHub, downloadURL } from './release.mjs';

const $ = id => document.getElementById(id);
let release;
let source = SOURCES[0].id;
for (const item of SOURCES) {
  const label = document.createElement('label');
  label.className = 'source';
  const radio = document.createElement('input');
  radio.type = 'radio'; radio.name = 'source'; radio.value = item.id;
  radio.checked = item.id === source;
  const text = document.createElement('span');
  text.append(document.createTextNode(item.label));
  const host = document.createElement('small'); host.textContent = item.host;
  text.append(host); label.append(radio, text);
  radio.addEventListener('change', () => { source = item.id; updateLink(); });
  document.querySelector('.source-grid').append(label);
}

function updateLink() {
  if (!release) return;
  $('download').href = downloadURL(release, source);
  $('download').setAttribute('aria-disabled', 'false');
}

function render(value) {
  release = value;
  $('version').textContent = value.tag;
  $('size').textContent = `${(value.size / 1024 / 1024).toFixed(2)} MB`;
  $('updated').textContent = new Date(value.updatedAt).toLocaleDateString('zh-CN');
  $('sha256').textContent = value.sha256;
  $('package-details').hidden = false;
  updateLink();
}

async function getJSON(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally { clearTimeout(timer); }
}

async function refresh() {
  $('refresh').disabled = true;
  $('status').textContent = '正在检查最新版本…';
  let live = false;
  const fallback = getJSON('./release.json').then(data => {
    const saved = validateRelease(data);
    if (!live && !release) {
      render(saved);
      $('status').textContent = '已载入同步版本，正在检查更新…';
    }
  }).catch(() => {});
  try {
    const latest = fromGitHub(await getJSON(API_URL));
    live = true;
    render(latest);
    $('status').textContent = '已核对 GitHub 最新正式版本';
  } catch {
    await fallback;
    $('status').textContent = release
      ? '暂时无法检查更新，保留上次获取的版本。可稍后刷新。'
      : '版本信息暂不可用，请前往 GitHub 发布页下载。';
  } finally { $('refresh').disabled = false; }
}

$('refresh').addEventListener('click', refresh);
refresh();
