const LONGEST_SIDE = 1600;
const MAX_BYTES = 5 * 1024 * 1024;

// Phone photos are several megabytes. This makes them quick to upload and to show.
export async function shrinkPicture(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That file can't be opened as a picture. Use a JPG, PNG or WebP.");
  });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  context?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const save = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  let blob = await save("image/webp");
  if (context && blob?.type !== "image/webp") {
    // Safari can't write WebP and gives a big PNG. JPG has no see-through parts, so those turn white.
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await save("image/jpeg");
  }
  const accepted = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
  const picture = blob && (blob.size < file.size || !accepted) ? new File([blob], "picture", { type: blob.type }) : file;
  if (picture.size > MAX_BYTES) throw new Error("That picture is too big. The limit is 5 MB.");
  return picture;
}
