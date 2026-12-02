import { writeFile } from 'node:fs/promises';
import { API_URL, fromGitHub } from '../site/release.mjs';

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'HuangGuo-Downloads' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const response = await fetch(API_URL, { headers, signal: AbortSignal.timeout(20000) });
if (!response.ok) throw new Error(`GitHub Release: HTTP ${response.status}`);
const release = fromGitHub(await response.json());
await writeFile(new URL('../site/release.json', import.meta.url), JSON.stringify(release, null, 2) + '\n');
console.log(`已同步 ${release.tag} · ${release.size} 字节 · SHA256 ${release.sha256}`);
