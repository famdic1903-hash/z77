import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// YAML 会把 2026-11-29 解析成 Date，统一转回 YYYY-MM-DD 字符串
const dateStr = z
  .union([z.string(), z.date()])
  .transform((v) => (typeof v === 'string' ? v : v.toISOString().slice(0, 10)));

const verdict = z.object({
  date: dateStr,
  // hard = 客观、可复现（吸水率、夹生边界、粘连数）
  // soft = 主观偏好，会随年龄/季节/身体状况漂移
  type: z.enum(['hard', 'soft']),
  confidence: z.enum(['低', '中', '高']).default('低'),
  claim: z.string(),
  basis: z.string().optional(),
});

const research = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    // ongoing 进行中 / observing 长期观察 / frozen 已冻结
    status: z.enum(['ongoing', 'observing', 'frozen']),
    started: dateStr,
    updated: dateStr,
    version: z.number().default(1),
    tags: z.array(z.string()).default([]),
    // 评价者本身也是变量：年龄、体重、阶段、季节都会改变"好吃"的标准
    observer: z
      .object({
        age: z.number().optional(),
        weight: z.string().optional(),
        phase: z.string().optional(),
        season: z.string().optional(),
      })
      .optional(),
    verdicts: z.array(verdict).default([]),
    openQuestions: z
      .array(z.object({ q: z.string(), why: z.string().optional() }))
      .default([]),
  }),
});

export const collections = { research };
