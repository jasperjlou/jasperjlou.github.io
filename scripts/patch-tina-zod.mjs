import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const sha256 = (source) => createHash('sha256').update(source).digest('hex');

// Tina still uses these Zod 3 APIs. Keep the audited Zod 4 dependency and
// adapt the exact reviewed upstream artifacts until Tina ships Zod 4 support.
const changes = [
  {
    file: '@tinacms/schema-tools/dist/index.js',
    sourceSha: '981327d3aab0e69c40b8cac892cc09995e7f109131ebacc2092414481214d538',
    replacements: [
      [
        'z.function().args(z.any()).returns(z.string()).optional()',
        'z.custom((value) => typeof value === "function").transform((callback) => z.function({ input: [z.any()], output: z.string() }).implement(callback)).optional()',
      ],
      [
        'issue.unionErrors.map((unionError) => {\n        moreInfo.push(parseZodError({ zodError: unionError }));',
        'issue.errors.forEach((issues) => {\n        moreInfo.push(parseZodError({ zodError: new ZodError(issues) }));',
      ],
    ],
  },
  {
    file: 'tinacms/dist/index.js',
    sourceSha: 'bbc676226ae28f15d45edc82608d8364d492d4fab3991aacfa29132811c3806a',
    replacements: [['return e.errors[0].message;', 'return e.issues[0].message;']],
  },
];

for (const { file, sourceSha, replacements } of changes) {
  const installed = resolve('node_modules', file);
  const current = readFileSync(installed, 'utf8');
  const original = replacements.reduce((source, [before, after]) => source.replace(after, before), current);
  if (sha256(original) !== sourceSha || replacements.some(([before]) => original.split(before).length !== 2)) {
    throw new Error(`Review the Zod compatibility patch for changed Tina source: ${file}`);
  }
  const updated = replacements.reduce((source, [before, after]) => source.replace(before, after), original);
  if (current !== updated) writeFileSync(installed, updated);
}
