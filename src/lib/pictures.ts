// Uploaded pictures can be asked for smaller. Others are left as they are.
export function sized(src: string, width: 96 | 360 | 800 | 1200) {
  return src.startsWith("/api/images/") ? `${src}?w=${width}` : src;
}

export const widths = (src: string) => (src.startsWith("/api/images/") ? ([360, 800, 1200] as const).map((width) => `${sized(src, width)} ${width}w`).join(", ") : undefined);
