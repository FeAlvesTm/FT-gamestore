export class BloqueadoError extends Error {
  constructor(public status: number) {
    super(`Steam bloqueou (HTTP ${status})`);
    this.name = "BloqueadoError";
  }
}
