import test from 'node:test';
import assert from 'node:assert/strict';
import { fromGitHub, validateRelease, downloadURL, SOURCES } from '../site/release.mjs';

const asset = { name: 'HuangGuo-1.0.0-paid-arm64-fixed.apk', state: 'uploaded', size: 9828416,
  browser_download_url: 'https://github.com/zulongv/hg-app/releases/download/v1.0.0/HuangGuo-1.0.0-paid-arm64-fixed.apk',
  digest: 'sha256:' + 'a'.repeat(64), updated_at: '2026-12-02T09:00:00Z' };
const data = { tag_name: 'v1.0.0', draft: false, prerelease: false, assets: [asset] };

test('正式版本解析，并复用 App 的全部下载前缀', () => {
  const release = fromGitHub(data);
  assert.equal(release.tag, 'v1.0.0');
  assert.equal(release.sha256, 'a'.repeat(64));
  assert.deepEqual(SOURCES.map(source => downloadURL(release, source.id)), [
    'https://gh-proxy.com/' + asset.browser_download_url,
    'https://ghfast.top/' + asset.browser_download_url,
    'https://ghproxy.net/' + asset.browser_download_url,
    asset.browser_download_url,
  ]);
  assert.throws(() => downloadURL(release, 'unknown'));
});

test('拒绝草稿、预发布、缺失或重复安装包、缺失校验值', () => {
  for (const change of [{ draft: true }, { prerelease: true }, { tag_name: 'bad' },
    { assets: [] }, { assets: [asset, asset] }, { assets: [{ ...asset, digest: null }] }]) {
    assert.throws(() => fromGitHub({ ...data, ...change }));
  }
});

test('拒绝外站、其他仓库、查询注入、路径穿越和异常文件', () => {
  const good = fromGitHub(data);
  for (const url of [
    'javascript:alert(1)', 'https://evil.com/app-arm64.apk',
    asset.browser_download_url.replace('/hg-app/', '/hg/'),
    asset.browser_download_url + '?redirect=evil', asset.browser_download_url + '#anything',
    asset.browser_download_url.replace('HuangGuo-', '../HuangGuo-'),
    asset.browser_download_url.replace('arm64', 'x86'),
    asset.browser_download_url.replace('github.com', 'user:pass@github.com'),
  ]) assert.throws(() => validateRelease({ ...good, url }));
  for (const change of [{ size: 0 }, { size: 201 * 1024 * 1024 }, { size: 1.1 },
    { sha256: '<script>' }, { updatedAt: 'invalid' }]) assert.throws(() => validateRelease({ ...good, ...change }));
});

test('同版本替换附件时使用新 SHA256 和更新时间', () => {
  const before = fromGitHub(data);
  const after = fromGitHub({ ...data, assets: [{ ...asset, digest: 'sha256:' + 'b'.repeat(64), updated_at: '2026-12-03T00:00:00Z' }] });
  assert.equal(before.tag, after.tag);
  assert.notEqual(before.sha256, after.sha256);
  assert.notEqual(before.updatedAt, after.updatedAt);
});
