import type { Collection } from 'tinacms';

export const homeCollection: Collection = {
  name: 'home',
  label: '首页',
  path: 'src/content/home',
  format: 'json',
  ui: {
    allowedActions: { create: false, delete: false },
    router: ({ document }) => document._sys.filename === 'home' ? '/' : undefined,
  },
  fields: [
    {
      name: 'seoTitle',
      label: '浏览器标题',
      type: 'string',
      isTitle: true,
      required: true,
    },
    {
      name: 'seoDescription',
      label: '搜索摘要',
      type: 'string',
      required: true,
      ui: { component: 'textarea' },
    },
    {
      name: 'sections',
      label: '首页区块',
      type: 'object',
      list: true,
      ui: { visualSelector: true },
      templates: [
        {
          name: 'hero',
          label: '首页开场',
          fields: [
            { name: 'eyebrow', label: '主要研究领域', type: 'string', required: true },
            { name: 'titleFirst', label: '英文名', type: 'string', required: true },
            { name: 'titleAccent', label: '姓氏', type: 'string', required: true },
            { name: 'titleLast', label: '中文姓名', type: 'string', required: true },
            { name: 'lead', label: '简介第一段', type: 'string', required: true, ui: { component: 'textarea' } },
            { name: 'aside', label: '简介第二段', type: 'string', required: true, ui: { component: 'textarea' } },
            {
              name: 'facts',
              label: '研究方向和相关工作',
              type: 'object',
              list: true,
              fields: [
                { name: 'label', label: '方向', type: 'string', required: true },
                { name: 'value', label: '我做了什么', type: 'string', required: true, ui: { component: 'textarea' } },
                {
                  name: 'topic', label: '研究页对应段落', type: 'string',
                  options: [
                    { value: 'feedback', label: '强化学习与人类反馈' },
                    { value: 'agents', label: '智能体推理与评估' },
                    { value: 'perception', label: '三维感知与空间指代' },
                    { value: 'retrieval', label: '检索增强生成' },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'featuredProject',
          label: '近况与项目链接',
          fields: [
            { name: 'eyebrow', label: '项目列表链接', type: 'string', required: true },
            { name: 'titleFirst', label: '标题前半', type: 'string', required: true },
            { name: 'titleLast', label: '标题后半', type: 'string', required: true },
            { name: 'intro', label: '近况', type: 'string', required: true, ui: { component: 'textarea' } },
          ],
        },
        {
          name: 'latestNotes',
          label: '最近文章',
          fields: [
            { name: 'eyebrow', label: 'RSS 链接', type: 'string', required: true },
            { name: 'titleFirst', label: '标题前半', type: 'string', required: true },
            { name: 'titleLast', label: '标题后半', type: 'string', required: true },
            { name: 'intro', label: '文章区介绍', type: 'string', required: true, ui: { component: 'textarea' } },
            { name: 'linkLabel', label: '文章列表链接', type: 'string', required: true },
          ],
        },
      ],
    },
  ],
};
