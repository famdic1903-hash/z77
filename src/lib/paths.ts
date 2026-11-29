// Astro 的 import.meta.env.BASE_URL 不带结尾斜杠（如 /z77），
// 直接拼 `base + 'styles/x.css'` 会得到 /z77styles/x.css —— 少一个斜杠。
const raw = import.meta.env.BASE_URL || '/';
export const baseUrl = raw.endsWith('/') ? raw : raw + '/';
