import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../site/', import.meta.url));
const output = fileURLToPath(new URL('../dist/', import.meta.url));
cpSync(site, output, { recursive: true });
console.log('Built Contour Press in dist/');
