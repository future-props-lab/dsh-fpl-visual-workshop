import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../lib',import.meta.url));
await writeFile(new URL('../dev/cordis.patch.yml',import.meta.url),'- id: hmr\n  disabled: false\n  config:\n    root:\n      - '+JSON.stringify(root)+'\n');
console.log('Prepared narrow Host watch root:',root);
