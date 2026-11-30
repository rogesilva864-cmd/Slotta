const SKIP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'dra', 'dr']);

/** "Jordânia Martins Estética" → "JM"; usado no lugar da foto enquanto ela não existe. */
export function companyInitials(name: string) {
  const words = name
    .normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !SKIP.has(word.toLocaleLowerCase('pt-BR')));
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toLocaleUpperCase('pt-BR'))
    .join('');
}
