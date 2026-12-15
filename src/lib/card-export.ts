import { cardFilename } from './card-model';

export async function exportCard(front: HTMLElement, back: HTMLElement, id: string, format: 'pdf' | 'png', side: 'front' | 'back') {
  const { default: html2canvas } = await import('html2canvas-pro');
  const render = async (node: HTMLElement) => {
    await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.decode()));
    return html2canvas(node, { scale: 3, useCORS: true, backgroundColor: null });
  };
  let blob: Blob;
  if (format === 'pdf') {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    for (const node of [front, back]) {
      const canvas = await render(node);
      const image = await pdf.embedPng(canvas.toDataURL('image/png'));
      const page = pdf.addPage([85.6 * 72 / 25.4, 54 * 72 / 25.4]);
      page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
    }
    const bytes = await pdf.save();
    blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  } else {
    const canvas = await render(side === 'front' ? front : back);
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Could not create image')), 'image/png'));
  }
  const filename = `${cardFilename(id)}${format === 'png' ? `-${side}` : ''}.${format}`;
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if ((error as DOMException).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
