export function normalizeScannedCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function isMemberCode(code: string): boolean {
  return /^LIB-M\d{6,}$/.test(normalizeScannedCode(code));
}

export function isInventoryCode(code: string): boolean {
  return /^LIB-\d{6,}$/.test(normalizeScannedCode(code));
}

export function formatMemberTypeLabel(type: string): string {
  switch (type) {
    case "pelajar":
      return "Pelajar";
    case "mahasiswa":
      return "Mahasiswa";
    default:
      return "Umum";
  }
}

export function downloadSvgElementAsPng(
  svgElement: SVGSVGElement,
  filename: string,
  scale = 3
): void {
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgElement);
  const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  const img = new window.Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    const width = Math.max(svgElement.clientWidth || img.width || 300, 1);
    const height = Math.max(svgElement.clientHeight || img.height || 100, 1);
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = filename;
      link.click();
    }
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
