function luminance(hex: string) {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) return null;
  const [red, green, blue] = [1,3,5].map(start => {
    const value = Number.parseInt(hex.slice(start,start+2),16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

export function readableInk(background: string, ink: string) {
  const paper = luminance(background);
  const color = luminance(ink);
  if (paper === null || color === null) return ink;
  const ratio = (Math.max(paper,color) + 0.05) / (Math.min(paper,color) + 0.05);
  if (ratio >= 4.5) return ink;
  if (paper <= 0.18) return paper < 0.13 ? "#FFF6DD" : "#FFFFFF";
  return paper > 0.32 ? "#352520" : "#000000";
}
