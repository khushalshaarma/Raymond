import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function escapePdfText(s){
  return s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')
}

function makePdf(textLines){
  const objs = []
  // Header
  let pdf = '%PDF-1.1\n%\u00E2\u00E3\u00CF\u00D3\n'
  // objects will be appended; we need offsets
  // 1 Catalog
  objs.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  // 2 Pages
  objs.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n')
  // 3 Page
  objs.push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n')
  // 4 Font
  objs.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n')

  // build content stream
  // start text at y=740, move down by 16 per line
  let y = 740
  let content = 'BT /F1 12 Tf 50 ' + y + ' Td\n'
  for(let i=0;i<textLines.length;i++){
    const line = escapePdfText(textLines[i])
    content += '(' + line + ') Tj\n'
    if(i < textLines.length-1) content += '0 -16 Td\n'
  }
  content += 'ET\n'

  const contentStream = `5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`
  objs.push(contentStream)

  // compute offsets
  const offsets = []
  let cur = pdf.length
  for(const o of objs){ offsets.push(cur); cur += o.length }

  // append objects
  for(const o of objs) pdf += o

  // xref
  const xrefStart = pdf.length
  pdf += 'xref\n0 ' + (objs.length+1) + '\n'
  pdf += '0000000000 65535 f \n'
  for(const off of offsets){
    pdf += String(off).padStart(10,'0') + ' 00000 n \n'
  }

  pdf += 'trailer\n<< /Size ' + (objs.length+1) + ' /Root 1 0 R >>\n'
  pdf += 'startxref\n' + xrefStart + '\n%%EOF\n'
  return Buffer.from(pdf, 'binary')
}

// Read paper text from HTML or fallback to tex
const paperTexPath = path.join(__dirname,'..','paper','paper.tex')
const paperHtmlPath = path.join(__dirname,'..','paper','paper.html')
let lines = []
if(fs.existsSync(paperHtmlPath)){
  const html = fs.readFileSync(paperHtmlPath,'utf8')
  // extract title and paragraphs naively
  const titleMatch = html.match(/<h1>(.*?)<\/h1>/i)
  if(titleMatch) lines.push(titleMatch[1])
  const ps = Array.from(html.matchAll(/<p>(.*?)<\/p>/gis)).map(m=>m[1].replace(/<[^>]+>/g,''))
  lines.push('',...ps.slice(0,40))
} else if(fs.existsSync(paperTexPath)){
  const tex = fs.readFileSync(paperTexPath,'utf8')
  lines = tex.split(/\\n|\n/).slice(0,80)
} else {
  lines = ['Raymond Simulator Paper','No source found']
}

const pdfBuf = makePdf(lines)
const outPath = path.join(__dirname,'..','paper','paper.pdf')
fs.writeFileSync(outPath, pdfBuf)
console.log('Wrote', outPath)
