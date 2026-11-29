# Waline 评论部署（匿名留言）

前端已经换成 Waline，但评论服务要单独部署。全程免费，两步账号：**LeanCloud（存评论）** + **Vercel（跑服务）**。

---

## 第一步：LeanCloud 建数据库（约 5 分钟）

1. 打开 https://console.leancloud.app/ ，用 GitHub 或邮箱注册（选**国际版**，不需要备案）
2. 创建应用 → 名字随便（如 `z77-comments`）→ 选 **开发版**（免费）
3. 进应用 → 左下 **设置** → **应用凭证**
4. 复制三样东西：
   - **AppID**（形如 `AbCd1234...`）
   - **AppKey**
   - **MasterKey**

---

## 第二步：Vercel 部署 Waline（约 5 分钟）

1. 打开这个一键部署链接：

   https://vercel.com/new/clone?repository-url=https://github.com/walinejs/waline/tree/main/example

2. 用 GitHub 登录 Vercel
3. 在 Environment Variables 里填三个：

   | 变量名 | 值 |
   |---|---|
   | `LEAN_ID` | 第一步的 AppID |
   | `LEAN_KEY` | 第一步的 AppKey |
   | `LEAN_MASTER_KEY` | 第一步的 MasterKey |

4. 点 **Deploy**，等 1 分钟
5. 拿到域名，形如 `https://z77-comments-xxxx.vercel.app`

---

## 第三步：设管理员

1. 浏览器打开 `https://你的域名/ui/register`，注册第一个账号——**第一个注册的就是管理员**
2. 后台地址：`https://你的域名/ui`（审核、删评论、导出数据都在这里）

---

## 第四步：告诉我域名

把 `https://xxx.vercel.app` 发我，我改 `src/config.ts` 里一行 `serverURL`，重新发布，评论区就通了。

---

## 以后换独立域名怎么迁

Waline 的好处是：**前端只认一个 serverURL，数据全在 LeanCloud**。

1. Vercel 项目 → Settings → Domains → 加 `comment.你的域名`（Vercel 免费支持自定义域名）
2. `src/config.ts` 的 `serverURL` 改成新域名 → 重新发布
3. 评论数据不用动，还在 LeanCloud 里
4. 如果以后换数据库：LeanCloud 控制台能导出 JSON，Waline 后台也能导出评论

站点本身（z77 主站）换域名时：改 `astro.config.mjs` 的 `site` 和 `base`，再加一个 GitHub Pages 的 CNAME 文件。两件事互不影响。

---

## 免费额度够不够

- **LeanCloud 开发版**：每日 API 请求有限额（个人站几百条评论完全够）
- **Vercel**：免费层 100GB 带宽/月，静态评论组件用不到零头

## 注意

- 匿名必然招垃圾，`/ui` 后台可以开审核、设敏感词，也可以拉黑 IP
- 评论数据不在 Git 里，定期去后台导出一份 JSON，存到 `备份/` 下
