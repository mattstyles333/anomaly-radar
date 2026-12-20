export function clip(text: string, limit: number) {
  if (text.length <= limit) return text;
  const prefix = text.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/, "");
  const space = prefix.lastIndexOf(" ");
  return (space > limit * 0.75 ? prefix.slice(0, space) : prefix).trimEnd() + "…";
}
