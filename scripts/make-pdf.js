// Simple PDF generator using Puppeteer to render the LaTeX source via an online renderer is not ideal offline.
// Instead this script will convert the local LaTeX file to a very basic HTML then print to PDF using Puppeteer.
// This is a lightweight fallback; for production use install a TeX distribution and run pdflatex.

import fs from 'fs'
import path from 'path'
import puppeteer from 'puppeteer'

const __dirname = path.dirname(new URL(import.meta.url).pathname)

async function run(){
  const tex = fs.readFileSync(path.join(__dirname,'..','paper','paper.tex'),'utf8')
  // Very naive: extract title and abstract and sections to build an HTML preview
  const titleMatch = tex.match(/\\title\{([^}]*)\}/)
  const title = titleMatch ? titleMatch[1] : 'Paper'
  const authorMatch = tex.match(/\\author\{([^}]*)\}/)
  const author = authorMatch ? authorMatch[1] : ''
  const body = tex.replace(/\\\w+\{[^}]*\}/g,'').replace(/\\begin\{.*?\}|\\end\{.*?\}/g,'').replace(/\$|\{|\}/g,'')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Inter,Arial;background:#0b1220;color:#e6eef8;padding:40px}h1{color:#fff}pre{white-space:pre-wrap}</style></head><body><h1>${title}</h1><h3>${author}</h3><pre>${body}</pre></body></html>`
  const out = path.join(__dirname,'..','paper','paper.html')
  fs.writeFileSync(out, html)
  const browser = await puppeteer.launch({args:['--no-sandbox','--disable-setuid-sandbox']})
  const page = await browser.newPage()
  await page.goto('file://'+out)
  await page.pdf({path:path.join(__dirname,'..','paper','paper.pdf'), format:'A4'})
  await browser.close()
  console.log('Generated paper/paper.pdf')
}

run().catch(err=>{ console.error(err); process.exit(1) })
