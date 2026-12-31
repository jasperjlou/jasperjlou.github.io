import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const sha256 = (source) => createHash('sha256').update(source).digest('hex');

// Tina still uses these Zod 3 APIs. Keep the audited Zod 4 dependency and
// adapt the exact reviewed upstream artifacts until Tina ships Zod 4 support.
const changes = [
  {
    file: '@tinacms/schema-tools/dist/index.js',
    sourceSha: '6cd31fc5e3ce28342e76ef41278bc90548dfed96fdc8986fe9cd68b4deebe210',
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
    sourceSha: '341284383c4128c09a4d696e5e0ead36b402c29538514f79b9e4ab75bcc5d1f4',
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
