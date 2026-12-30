// 只读验证真实 PDF；依赖从参数给定的现成 PDF.js，不写回附件。
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import study from "./reader-study.js";
const [pdfPath, processorPath] = process.argv.slice(2);
if (!pdfPath || !processorPath) throw Error("Usage: node verify-study-pdf.mjs <PDF> <processor directory>");
const canvas = await import(pathToFileURL(path.join(processorPath, "node_modules/@napi-rs/canvas/index.js")));
Object.assign(globalThis, { DOMMatrix: canvas.DOMMatrix, ImageData: canvas.ImageData, Path2D: canvas.Path2D });
const pdfjs = await import(pathToFileURL(path.join(processorPath, "node_modules/pdfjs-dist/legacy/build/pdf.mjs")));
const loading = pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(pdfPath)), useSystemFonts: true });
const pdf = await loading.promise;
try {
  const result = await study.parseDocument(pdf, () => {});
  const perPage = Array.from({ length: pdf.numPages }, (_, i) => result.paragraphs.filter(b => b.pageNumber === i + 1).length);
  if (perPage.some(n => n === 0)) throw Error("Some pages have no parsed text");
  if (!result.paragraphs.every(b => Number.isFinite(b.box.top) && b.box.top >= -0.02 && b.box.top < 1.02)) throw Error("Invalid page anchor");
  console.log(JSON.stringify({ pages: pdf.numPages, paragraphs: result.paragraphs.length,
    tables: result.paragraphs.filter(b=>b.kind==="table").map(b=>({page:b.pageNumber,caption:b.assetLabel,rows:b.cells.length,columns:b.cells[0]?.length,firstRow:b.cells[0]?.map(c=>c.text),lastRow:b.cells.at(-1)?.map(c=>c.text)})),
    figures: result.paragraphs.filter(b=>b.kind==="figure").map(b=>({page:b.pageNumber,label:b.assetLabel})),
    headings: result.paragraphs.filter(b => b.kind === "heading").length,
    maxParagraphCharacters: Math.max(...result.paragraphs.map(b => b.text.length)),
    paragraphCounts: perPage, emptyPages: result.emptyPages }, null, 2));
} finally { await loading.destroy(); }
