/** Reduz a foto no próprio aparelho antes do envio (máx. 1600 px; WebP, ou JPEG onde não há suporte). */
export async function shrink(file: File, max = 1600): Promise<{ blob: Blob; ext: string }> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!;
  const make = (type: string) => new Promise<Blob | null>((r) => c.toBlob(r, type, 0.84));
  g.drawImage(img, 0, 0, c.width, c.height);
  const webp = await make('image/webp');
  if (webp?.type === 'image/webp') return { blob: webp, ext: 'webp' };
  g.globalCompositeOperation = 'destination-over'; // JPEG não tem transparência
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  const jpg = await make('image/jpeg');
  if (!jpg) throw new Error('imagem');
  return { blob: jpg, ext: 'jpg' };
}
