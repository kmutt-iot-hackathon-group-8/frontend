export const formatName = (text: string) => (text.length > 60 ? `${text.slice(0, 57).trimEnd()}...` : text);
