// GitHub Pages has no SPA fallback: serving index.html as 404.html makes deep
// links like /project/<id> load the app instead of GitHub's 404 page.
import { copyFile } from 'node:fs/promises';
await copyFile('dist/index.html', 'dist/404.html');
console.log('dist/404.html written');
