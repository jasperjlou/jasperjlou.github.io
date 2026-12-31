// Existing articles have Chinese URLs. Other unprefixed pages have always been English.
export const isArticle = (path: string) => /^\/\d{4}\/\d{2}\/\d{2}\//.test(path);
export const basePath = (path: string) => path.replace(/^\/(zh|en)\//, '/');
export const isChinese = (path: string) => path.startsWith('/zh/') || isArticle(path);

export function localizedPath(path: string, zh: boolean) {
  const base = basePath(path);
  if (isArticle(base)) return zh ? base : '/en' + base;
  return zh ? '/zh' + base : base;
}

export const locales = () => [{ params: { locale: undefined } }, { params: { locale: 'zh' } }];

export function topicName(topic: string, zh: boolean) {
  const names: Record<string, string> = {
    'Technical Case Study': '技术复盘', 'Holistic Assistant': '全人助手', Projects: '项目',
    Diary: '随笔', Reflection: '反思', Prototype: '原型', 'System Design': '系统设计',
    'Information Retrieval': '信息检索', 'CUHK-SZ': '港中深',
  };
  return zh ? names[topic] ?? topic : topic;
}
