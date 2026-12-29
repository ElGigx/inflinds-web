export const DELIVERY_DAYS = { landing: 5, "sitio-informativo": 10, ecommerce: 15 } as const;

export const REVISION_ROUNDS = 2;

export const promises = {
  start: "El plazo corre desde tu pago y tus materiales completos.",
  rounds: `Cada entrega trae ${REVISION_ROUNDS} rondas de cambios.`,
  hours: "Atendemos de lunes a viernes, de 8 a. m. a 6 p. m., y respondemos el mismo día hábil.",
};

export function deliveryNote(slug: string): string | undefined {
  const days = (DELIVERY_DAYS as Record<string, number>)[slug];
  return days ? `Listo en ${days} días hábiles.` : undefined;
}
