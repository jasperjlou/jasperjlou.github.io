import type { APIRoute } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { requestWithMetadata } from '@tinacms/astro/data';
import HomeBody from '@/components/tina/HomeBody.astro';
import HomeHeroFacts from '@/components/tina/HomeHeroFacts.astro';
import { getHome } from '@/lib/tina/data';
import { homeCollection } from '../../../tina/collections/home';

export const prerender = true;

export const GET: APIRoute = async () => {
  const form = await getHome();
  const home = form.data.home;
  const sections = homeCollection.fields?.find((field) => field.name === 'sections');
  if (!home || !form.query || sections?.type !== 'object' || !sections.templates) {
    throw new Error('Home preview requires the public Home query and section templates');
  }

  const container = await AstroContainer.create();
  const templateValues = (fields: { name: string; type: string }[]) => Object.fromEntries(
    fields.filter((field) => field.type === 'string').map(({ name }) => [name, `__TINA_value:${name}__`]),
  );
  const compileFields = (markup: string) => markup.replace(
    /data-tina-field="([a-z0-9]+---home\.sections\.)0(\.facts\.0)?(?=[."])/g,
    (_, path: string, fact: string | undefined) => `data-tina-field="${path}__TINA_section__${fact ? '.facts.__TINA_fact__' : ''}`,
  );

  const templates: Record<string, string> = {};
  let factTemplate = '';
  for (const template of sections.templates) {
    const fields = template.fields;
    const facts = fields.find((field) => field.name === 'facts');
    const fact = facts?.type === 'object' && facts.fields ? templateValues(facts.fields) : null;
    const mock = await requestWithMetadata({
      query: form.query,
      variables: form.variables,
      data: { home: { ...home, sections: [{ ...templateValues(fields), _template: template.name, facts: fact ? [fact] : undefined }] } },
    });
    const html = await container.renderToString(HomeBody, {
      props: { data: mock.data.home, previewFactsSlot: fact ? '__TINA_facts__' : undefined },
    });
    templates[template.name] = compileFields(html);
    if (fact) {
      factTemplate = compileFields(await container.renderToString(HomeHeroFacts, {
        props: { facts: mock.data.home.sections[0].facts },
      }));
    }
  }

  return Response.json({ version: 1, form, templates, factTemplate });
};
