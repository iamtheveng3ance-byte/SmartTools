import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';

const asBytes = (input) => (input instanceof Uint8Array ? input : new Uint8Array(input));

async function loadPdf(input) {
  try {
    return await PDFDocument.load(asBytes(input));
  } catch (error) {
    throw new Error(`Could not read PDF: ${error.message || error}`);
  }
}

export function parsePageRanges(value, pageCount) {
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    throw new Error('The PDF has no pages.');
  }
  const tokens = String(value || '').split(',').map((part) => part.trim()).filter(Boolean);
  if (!tokens.length) throw new Error('Enter one or more page numbers or ranges.');

  const selected = [];
  const seen = new Set();
  for (const token of tokens) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(token);
    if (!match) throw new Error(`Invalid page range: ${token}`);
    const first = Number(match[1]);
    const last = Number(match[2] || match[1]);
    if (first < 1 || last < first || last > pageCount) {
      throw new Error(`Page range must be between 1 and ${pageCount}: ${token}`);
    }
    for (let page = first; page <= last; page += 1) {
      if (!seen.has(page)) {
        seen.add(page);
        selected.push(page - 1);
      }
    }
  }
  return selected;
}

export async function inspectPdf(input) {
  const pdf = await loadPdf(input);
  return {
    pageCount: pdf.getPageCount(),
    title: pdf.getTitle() || '',
  };
}

export async function mergePdfs(inputs) {
  if (!Array.isArray(inputs) || inputs.length < 2) {
    throw new Error('Select at least two PDF files to merge.');
  }
  const output = await PDFDocument.create();
  for (const input of inputs) {
    const source = await loadPdf(input);
    if (!source.getPageCount()) throw new Error('A selected PDF has no pages.');
    const copied = await output.copyPages(source, source.getPageIndices());
    copied.forEach((page) => output.addPage(page));
  }
  return output.save();
}

export async function extractPdfPages(input, pageRange) {
  const source = await loadPdf(input);
  const indices = parsePageRanges(pageRange, source.getPageCount());
  const output = await PDFDocument.create();
  const copied = await output.copyPages(source, indices);
  copied.forEach((page) => output.addPage(page));
  return output.save();
}

export async function rotatePdfPages(input, rotation) {
  const normalized = ((Number(rotation) % 360) + 360) % 360;
  if (![90, 180, 270].includes(normalized)) {
    throw new Error('Rotation must be 90, 180, or 270 degrees.');
  }
  const pdf = await loadPdf(input);
  pdf.getPages().forEach((page) => {
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + normalized) % 360));
  });
  return pdf.save();
}

export async function addPdfPageNumbers(input, options = {}) {
  const pdf = await loadPdf(input);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const { startAt = 1, prefix = '', fontSize = 10 } = options;
  if (!Number.isInteger(startAt) || startAt < 1) throw new Error('Starting page number must be positive.');
  pdf.getPages().forEach((page, index) => {
    const { width } = page.getSize();
    const text = `${prefix}${startAt + index}`;
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: Math.max(12, (width - textWidth) / 2),
      y: 14,
      size: fontSize,
      font,
      color: rgb(0.35, 0.38, 0.43),
    });
  });
  return pdf.save();
}
