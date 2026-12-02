export const REPOSITORY = 'zulongv/hg-app';
export const RELEASES_URL = `https://github.com/${REPOSITORY}/releases/latest`;
export const API_URL = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;
export const SOURCES = [
  { id: 'gh-proxy', label: '加速 1', host: 'gh-proxy.com', prefix: 'https://gh-proxy.com/' },
  { id: 'ghfast', label: '加速 2', host: 'ghfast.top', prefix: 'https://ghfast.top/' },
  { id: 'ghproxy', label: '加速 3', host: 'ghproxy.net', prefix: 'https://ghproxy.net/' },
  { id: 'direct', label: 'GitHub 直连', host: 'github.com', prefix: '' },
];

export function validateRelease(value) {
  if (!value || !/^v\d+\.\d+\.\d+$/.test(value.tag)) throw new Error('版本号无效');
  const expected = `https://github.com/${REPOSITORY}/releases/download/${value.tag}/`;
  const url = new URL(value.url);
  const filename = url.pathname.split('/').pop();
  if (url.origin !== 'https://github.com' || url.username || url.password || url.search || url.hash
      || !value.url.startsWith(expected) || !/^[\w.-]*arm64[\w.-]*\.apk$/.test(filename)
      || url.pathname !== new URL(expected).pathname + filename) throw new Error('安装包来源无效');
  if (!Number.isSafeInteger(value.size) || value.size < 1 || value.size > 200 * 1024 * 1024) throw new Error('安装包大小无效');
  if (!/^[a-f0-9]{64}$/.test(value.sha256)) throw new Error('安装包校验值无效');
  if (!Number.isFinite(Date.parse(value.updatedAt))) throw new Error('更新时间无效');
  return { tag: value.tag, url: value.url, size: value.size, sha256: value.sha256, updatedAt: value.updatedAt };
}

export function fromGitHub(data) {
  if (!data || data.draft !== false || data.prerelease !== false || !Array.isArray(data.assets)) throw new Error('没有正式版本');
  const apks = data.assets.filter(asset => /arm64.*\.apk$/i.test(asset.name) && asset.state === 'uploaded');
  if (apks.length !== 1) throw new Error('未找到唯一的 arm64 安装包');
  const asset = apks[0];
  if (!/^sha256:[a-f0-9]{64}$/.test(asset.digest)) throw new Error('缺少 GitHub SHA256');
  return validateRelease({ tag: data.tag_name, url: asset.browser_download_url, size: asset.size,
    sha256: asset.digest.slice(7), updatedAt: asset.updated_at });
}

export function downloadURL(release, sourceId) {
  const source = SOURCES.find(item => item.id === sourceId);
  if (!source) throw new Error('下载线路无效');
  return source.prefix + validateRelease(release).url;
}
