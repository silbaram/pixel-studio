if (Number(process.versions.node.split('.')[0]) < 20) {
  console.error('Pixel Studio requires Node.js 20 or later. Current version: ' + process.version);
  console.error('Install Node.js from https://nodejs.org/ and run the launcher again.');
  process.exit(1);
}
import('./serve.mjs');
