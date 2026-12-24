// Espera a la letra de los rótulos antes de pintarla en un lienzo.
export async function letra(text: string) {
  const font = getComputedStyle(document.documentElement).getPropertyValue('--font-sansita')
  // Solo la primera familia: la de reserva usa Arial, y sin Arial (Android, Linux) la carga falla.
  const [first] = font.split(',')
  // Si la letra no llega, se pinta con otra.
  await document.fonts.load(`900 100px ${first}`, text).catch(() => {})
  return font
}
