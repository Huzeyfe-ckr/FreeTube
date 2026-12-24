/** Assemble des classes en ignorant les valeurs vides. */
export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ');
