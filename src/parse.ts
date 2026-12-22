import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { extractResume } from './extract.ts'
import type { ParsedResume } from './types.ts'

/**
 * Parse a resume PDF (bytes) into lines, text and layout facts.
 * Works in Node. In the browser you can also call `extractResume`
 * with your own pdf.js document.
 */
export async function parseResume(data: Uint8Array | ArrayBuffer): Promise<ParsedResume> {
  // pdf.js takes ownership of the buffer, so pass a copy
  const bytes = new Uint8Array(data instanceof Uint8Array ? data : new Uint8Array(data)).slice()
  const task = pdfjs.getDocument({ data: bytes, verbosity: 0 })
  try {
    const doc = await task.promise
    return await extractResume(doc as never, pdfjs.OPS)
  } finally {
    await task.destroy()
  }
}
