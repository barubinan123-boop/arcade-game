// serve.ts — a tiny static server for game/ (Node 22, standard library
// only): `node serve.ts` serves the game at http://localhost:8080.
// A development convenience, not part of the game itself.
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)))
const port = Number(process.argv[2] || 8080)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
  const target = resolve(join(root, normalize(urlPath).replace(/^(\.\.[/\\])+/, '')))
  if (!target.startsWith(root + sep) && target !== root) {
    res.writeHead(403)
    res.end('forbidden')
    return
  }
  const file = target === root ? join(root, 'index.html') : target
  try {
    const st = statSync(file)
    if (!st.isFile()) throw new Error('not a file')
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404)
    res.end('not found')
  }
}).listen(port, () => {
  console.log(`serving game/ at http://localhost:${port}`)
})
