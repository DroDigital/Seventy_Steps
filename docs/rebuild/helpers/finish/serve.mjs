// serve.mjs <root> <port>: the game's dev server that neither watches nor reloads: a picture being taken is not spoiled by an edit.
const [root, port] = process.argv.slice(2);
process.chdir(root);
const { createServer } = await import(`${root}/node_modules/vite/dist/node/index.js`);
const s = await createServer({ root, server: { port: Number(port), strictPort: true, hmr: false, watch: null } });
await s.listen();
console.log('up', port);
