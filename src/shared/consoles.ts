/** The first console is the primary one. A shared port can list more with " / ". */
export function consoleNames(value: string): string[] {
  return [...new Set(value.split(' / ').map((name) => name.trim()).filter(Boolean))];
}

export function primaryConsole(value: string): string {
  return consoleNames(value)[0] ?? value;
}
