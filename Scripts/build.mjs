import { compile } from 'sass';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { basename, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'Dist/Css');
await mkdir(output, { recursive: true });

for (const name of ['EnderStyle', 'EnderStyle-Construction']) {
  for (const [style, suffix] of [['expanded', ''], ['compressed', '.min']]) {
    const target = resolve(output, name + suffix + '.css');
    const result = compile(resolve(root, 'Src', name + '.scss'), {
      style, sourceMap: true, sourceMapIncludeSources: true,
      fatalDeprecations: ['import', 'global-builtin']
    });
    const map = result.sourceMap;
    map.file = basename(target);
    map.sources = map.sources.map((url) => relative(dirname(target), fileURLToPath(url)).replaceAll('\\', '/'));
    await writeFile(target + '.map', JSON.stringify(map) + '\n');
    await writeFile(target, result.css + '\n/*# sourceMappingURL=' + basename(target) + '.map */\n');
    console.log('Built ' + relative(root, target));
  }
}
const jsOutput = resolve(root, 'Dist/Js');
await mkdir(jsOutput, { recursive: true });
const modules = await Promise.all(['Theme.js', 'Navigation.js', 'Dialog.js', 'Tabs.js', 'Status.js'].map(file => readFile(resolve(root, 'Src/Js', file), 'utf8')));
await writeFile(resolve(jsOutput, 'EnderStyle.js'), modules.join('\n;\n') + '\n');
console.log('Built Dist/Js/EnderStyle.js');