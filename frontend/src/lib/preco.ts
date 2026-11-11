export function precoNumerico(preco: string): number {
  const digitos = preco.replace(/\D/g, "");
  const valor = Number(digitos) / 100;
  return Number.isFinite(valor) ? valor : 0;
}

export function formatarBRL(preco: number): string {
  return preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
