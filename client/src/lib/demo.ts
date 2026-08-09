const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateHealthId(): string {
  const chars: string[] = [];
  for (let i = 0; i < 8; i++) chars.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
  return `OSH-IND-${chars.join('')}`;
}
