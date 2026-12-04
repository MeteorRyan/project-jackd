/** "Upper B — Shoulders & Torso" → ["Upper B", "Shoulders & Torso"] */
export function splitName(name: string): [string, string] {
  const [a, ...rest] = name.split(/\s+[—–-]\s+/);
  return [a, rest.join(' — ')];
}
