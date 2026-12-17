// Zmniejszenie zdjęcia w przeglądarce przed wysłaniem. Zdjęcie z telefonu ma
// kilka MB, a akcja serwerowa przyjmuje domyślnie najwyżej 1 MB. Zapis od nowa
// jako JPEG usuwa też dane ukryte w pliku, np. miejsce zrobienia zdjęcia.

const MAX_SIDE = 1280; // px
const MAX_BYTES = 900_000;

export async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // błąd, gdy plik nie jest zdjęciem

    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // tło dla przezroczystych plików PNG
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.8, 0.6, 0.4]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    throw new Error("Zdjęcie jest za duże.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
