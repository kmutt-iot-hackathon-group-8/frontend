// A box trusts this number, so it stays hidden until its owner asks for it.
export const hideNumber = (number: string) => {
  const parts = number.split(":");
  return parts.map((part, index) => (index === parts.length - 1 ? part : "••")).join(" ");
};
