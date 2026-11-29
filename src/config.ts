export const site = {
  title: 'z77 生活实验档案',
  tagline: '把生活里那些没人研究的琐事，当成可以记录、可以复现、可以推翻的小研究',
  email: 'famdic1903@gmail.com',
  repo: 'https://github.com/famdic1903-hash/z77',
};

// 评论系统：Waline（匿名可留言，不需要 GitHub 账号）
// serverURL 填 Vercel 部署后拿到的域名，例如 https://z77-comments.vercel.app
// 换独立域名时，只改这一个字段
export const waline = {
  serverURL: 'https://z77-waline.vercel.app',
  lang: 'zh-CN',
  requiredMeta: ['nick'] as const,
  login: 'disable' as const,
};
