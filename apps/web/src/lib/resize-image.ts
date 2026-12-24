/** Recadre une image au centre et la compresse, dans le navigateur, avant l'envoi. */
export async function resizeImage(file: Blob, width: number, height: number): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Cette image n'est pas lisible. Essaie un fichier JPEG, PNG ou WebP.");
  });
  const scale = Math.max(width / image.width, height / image.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas
    .getContext('2d')!
    .drawImage(
      image,
      (width - image.width * scale) / 2,
      (height - image.height * scale) / 2,
      image.width * scale,
      image.height * scale,
    );
  image.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  let blob = await encode('image/webp');
  // Safari ne sait pas encoder le WebP et renvoie un PNG, bien plus lourd.
  if (blob?.type !== 'image/webp') blob = await encode('image/jpeg');
  if (!blob) throw new Error("L'image n'a pas pu être convertie.");
  return blob;
}
