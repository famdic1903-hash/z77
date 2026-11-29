# z77 生活实验档案

把生活里那些没人研究的琐事，当成可以记录、可以复现、可以推翻的小研究。

- 预览：`http://127.0.0.1:8787/z77/`（本地）
- 线上（待发布）：`https://famdic1903-hash.github.io/z77/`

## 这个站的设计前提

"好吃"没有终态，评价者在变。所以每篇研究不是"一篇论文"，而是**持续更新的档案**：

- 顶部是「截至今天的看法」，带日期、带置信度，不是定论；
- 结论分**硬结论**（客观、可复现）和**软结论**（偏好、会漂）；
- 结论变迁只追加不覆盖，改主意也要留痕；
- 观察者（年龄、体重、阶段、季节）也当变量记录；
- 状态：进行中 / 长期观察 / 已冻结。冻结不是失败。

## 本地开发

```bash
npm install
npm run dev        # 开发服务器
npm run build      # 构建到 dist/
npm run serve      # 用 dist/ 起静态服务（模拟"拿到包就能跑"）
```

> 本机注意：npm 缓存要指到工作区，且 Astro 遥测要关：
> `$env:npm_config_cache='K:\workdata\_临时\npm-cache'; $env:ASTRO_TELEMETRY_DISABLED='1'`
> 访问 GitHub 要用 openssl 后端：`git -c http.sslBackend=openssl ...`

## 发布到 GitHub Pages

已配置为 **deploy 分支发布**（构建产物进 Git，正好当备份）：

```bash
powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1
```

脚本会 `npm run build`，把 `dist/` 推到 `deploy` 分支（force 覆盖），Pages 自动重建，1–2 分钟生效。

仓库 Settings → Pages 当前设置：源 = `deploy` 分支 · `/` 根目录。

> 为什么不用 GitHub Actions：首次推送用的 token 没有 `workflow` 权限，推不了 workflow 文件。
> 以后如果拿到带 `workflow` scope 的 token，可以换回 Actions（`.github/workflows/deploy.yml` 在历史提交里）。

## 凭证

写权限用 fine-grained token，只授权本仓库的 `Contents: Read and write`，存在本机、不在仓库里：

```
K:\workdata\生其他\个人配置\密钥\github-z77.token
```

发布前读进环境变量：

```powershell
$env:GH_TOKEN = (Get-Content -Raw 'K:\workdata\生其他\个人配置\密钥\github-z77.token').Trim()
powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1
```

token 到期后重新生成，覆盖这个文件即可，脚本不用改。



## 备份与复活

三份备份：

1. 本地这份工作副本；
2. GitHub 仓库（public，本身就是异地备份）；
3. `scripts/backup.ps1` 生成的 zip（含源码 + dist + git bundle），建议每周跑一次，存到移动硬盘。

**复活（30 分钟）**：

```bash
git clone -b deploy https://github.com/famdic1903-hash/z77.git site
# 或解压 backup.zip 里的 dist/
# 任意一台装 nginx 的机器：
#   cp -r site/* /var/www/site && nginx -c deploy/nginx.conf
```

没有数据库、没有服务端逻辑，所以克隆即得、解压即活。

## 目录

```
src/content/research/   每篇研究一个 md（frontmatter 承载状态、结论、开放问题）
src/pages/              首页 / 单篇 / 方法 / 数据 / 关于
src/components/         状态徽章、结论时间线、评论区
public/data/            公开的原始数据 CSV
deploy/                 nginx 配置
scripts/                serve.mjs（本地静态服务）、backup.ps1（备份）
```

## 新增一篇研究

复制 `src/content/research/rice.md`，改 frontmatter：

```yaml
title: 标题
summary: 一句话摘要
status: ongoing
started: 2026-11-29
updated: 2026-11-29
verdicts:
  - date: 2026-12-01
    type: soft
    confidence: 低
    claim: 当下怎么看
openQuestions:
  - q: 还不知道什么
    why: 为什么可能一直不知道
```

正文用 Markdown 写过程与数据。
