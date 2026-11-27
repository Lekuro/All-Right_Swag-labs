const CENTS = 100;

/** Reads the dollar amount from text like "$29.99" or "Item total: $39.98". */
export function parseMoney(text: string): number {
  const match = text.match(/\$(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`No dollar amount in "${text}"`);
  return Number(match[1]);
}

export const roundToCents = (amount: number) => Math.round(amount * CENTS) / CENTS;

export const sum = (amounts: readonly number[]) => roundToCents(amounts.reduce((a, b) => a + b, 0));
