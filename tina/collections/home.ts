import type { Collection } from 'tinacms';

export const homeCollection: Collection = {
  name: 'home',
  label: '首页',
  path: 'src/content/home',
  format: 'json',
  ui: {
    allowedActions: { create: false, delete: false },
    router: () => '/',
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
            { name: 'eyebrow', label: '专业和学校', type: 'string', required: true },
            { name: 'titleFirst', label: '英文名', type: 'string', required: true },
            { name: 'titleAccent', label: '姓氏', type: 'string', required: true },
            { name: 'titleLast', label: '中文姓名', type: 'string', required: true },
            { name: 'lead', label: '简介第一段', type: 'string', required: true, ui: { component: 'textarea' } },
            { name: 'aside', label: '简介第二段', type: 'string', required: true, ui: { component: 'textarea' } },
            {
              name: 'facts',
              label: '附加信息',
              type: 'object',
              list: true,
              fields: [
                { name: 'label', label: '标签', type: 'string', required: true },
                { name: 'value', label: '内容', type: 'string', required: true },
              ],
            },
          ],
        },
        {
          name: 'featuredProject',
          label: '推荐项目',
          fields: [
            { name: 'eyebrow', label: '项目列表链接', type: 'string', required: true },
            { name: 'titleFirst', label: '标题前半', type: 'string', required: true },
            { name: 'titleLast', label: '标题后半', type: 'string', required: true },
            { name: 'intro', label: '全人助手简介', type: 'string', required: true, ui: { component: 'textarea' } },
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
