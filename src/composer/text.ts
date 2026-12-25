const STOPWORDS = new Set(
  "a al algo como con cual cuales cuando cuanto cuanta cuantos de del el ella en es esta este esto hay la las le lo los me mi mis o para por puedo que se si sin sirve son su sus te tengo tu tus un una uno unos unas y ya yo quiero necesito vendo hacer hago".split(
    " ",
  ),
);

const SYNONYMS: Record<string, string> = {
  cuesta: "precio",
  cuestan: "precio",
  precios: "precio",
  vale: "precio",
  valen: "precio",
  valor: "precio",
  cobran: "precio",
  planes: "plan",
  cotizar: "cotizacion",
  cotizaciones: "cotizacion",
  facturas: "factura",
  facturar: "factura",
  pagos: "pago",
  pagar: "pago",
};

export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function words(value: string): string[] {
  return fold(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => SYNONYMS[word] ?? word);
}

export function terms(query: string): string[] {
  const all = words(query);
  const useful = all.filter((word) => !STOPWORDS.has(word) && word.length > 1);
  return useful.length ? useful : all;
}

export function isFirstPerson(query: string): boolean {
  return /^(tengo|vendo|necesito|quiero|soy|mi |manejo|trabajo|hago|doy)\b/.test(fold(query).trim());
}

export function formatPesos(value: number): string {
  return `$\u00a0${String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
