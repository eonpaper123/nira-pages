// Run from a clean checkout of main. Never stage files or store credentials.
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const repo = 'eonpaper123/nira-pages';
const api = 'repos/' + repo;
const workflow = api + '/actions/workflows/pages.yml';
const version = 'https://eonpaper123.github.io/nira-pages/pages-version.txt';
const run = (command, ...args) => execFileSync(command, args, {
  encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'inherit'],
}).trim();
const git = (...args) => run('git', ...args);
const gh = (...args) => run('gh', 'api', '--hostname', 'github.com', ...args);
const head = () => gh(api + '/git/ref/heads/main', '--jq', '.object.sha');
const revision = /^[0-9a-f]{40}$/;

async function live() {
  try {
    const res = await fetch(version + '?verify=' + Date.now(), {signal: AbortSignal.timeout(10000)});
    if (res.ok) return (await res.text()).trim();
  } catch { /* Retry transient CDN errors within the time limit below. */ }
  return '';
}

async function publish() {
  const verifyOnly = process.argv[2] === '--verify';
  if (process.argv.length > (verifyOnly ? 3 : 2)) throw Error('Usage: node scripts/publish.mjs [--verify]');
  const valid = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)eonpaper123\/nira-pages(?:\.git)?\/?$/i;
  for (const urls of [git('remote','get-url','--all','origin'), git('remote','get-url','--push','--all','origin')]) {
    if (!valid.test(urls)) throw Error('请确认 origin 指向 ' + repo);
  }
  if (!verifyOnly && (git('branch','--show-current') !== 'main' || git('status','--porcelain'))) {
    throw Error('请在 main 上提交自己的改动，工作区干净后再发布。');
  }
  if (gh(api, '--jq', '.permissions.push') !== 'true') throw Error('请使用有仓库写入权限的 GitHub CLI 账号。');
  if (!verifyOnly) git('push','origin','refs/heads/main:refs/heads/main');
  const started = Date.now();
  const dispatched = new Set();
  let previous = '', seenAt = started;
  while (Date.now() - started < 360000) {
    const target = head();
    if (!revision.test(target)) throw Error('无法读取 main 的提交号。');
    if (previous !== target) {
      previous = target;
      seenAt = Date.now();
      console.log('等待线上版本', target);
    }
    if (await live() === target) {
      const current = head();
      if (current === target) {
        console.log('线上版本已确认', target);
        return;
      }
      continue;
    }
    const age = Date.now() - seenAt;
    if (!dispatched.has(target) && age >= 15000) {
      const runs = JSON.parse(gh(workflow + '/runs?head_sha=' + target + '&per_page=10')).workflow_runs;
      const active = runs.find(r => r.status !== 'completed' && Date.now() - Date.parse(r.created_at) < 120000);
      if (!active || age >= 120000) {
        console.log('尚未确认上线，启动一次新的 main 发布任务。');
        const result = gh(workflow + '/dispatches', '--method', 'POST', '-f', 'ref=main');
        dispatched.add(target);
        if (result) console.log(JSON.parse(result).html_url || '已触发');
      }
    }
    await wait(6000);
  }
  throw Error('未确认线上版本，请检查 https://github.com/' + repo + '/actions/workflows/pages.yml');
}

publish().catch(error => {
  console.error(error.code === 'ENOENT' ? '请安装 Git 和 GitHub CLI，并确认它们在 PATH 中。' : error.message);
  process.exitCode = 1;
});
