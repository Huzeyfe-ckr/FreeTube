/**
 * Erreur due au fichier lui-même : réessayer ne servirait à rien.
 * `userMessage` est affiché à l'auteur dans le studio.
 */
export class InvalidMediaError extends Error {
  readonly userMessage: string;

  constructor(userMessage: string, detail?: string) {
    super(detail ? `${userMessage} (${detail})` : userMessage);
    this.name = 'InvalidMediaError';
    this.userMessage = userMessage;
  }
}

/** Le job ne nous appartient plus : vidéo supprimée, bail repris ou arrêt du worker. */
export class JobAbortedError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'JobAbortedError';
  }
}
