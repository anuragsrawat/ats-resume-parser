export interface PdfLine {
  text: string
  page: number
  /** x of the first character, in PDF points */
  x: number
  y: number
  fontSize: number
}

export interface ParsedResume {
  pageCount: number
  pageWidth: number
  lines: PdfLine[]
  text: string
  /** URLs from clickable links inside the PDF */
  links: string[]
  imageCount: number
  multiColumn: boolean
  medianFontSize: number
}
