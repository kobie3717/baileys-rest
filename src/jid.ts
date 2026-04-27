/**
 * Normalizes a phone number or JID to a valid WhatsApp JID format.
 *
 * @param input - Phone number (e.g., "27821234567") or JID (e.g., "27821234567@s.whatsapp.net")
 * @returns Normalized JID (e.g., "27821234567@s.whatsapp.net")
 */
export function normalizeJid(input: string): string {
  // Already a JID
  if (input.includes('@')) {
    return input;
  }

  // Plain phone number - add @s.whatsapp.net suffix
  return `${input}@s.whatsapp.net`;
}

/**
 * Extracts the phone number from a JID.
 *
 * @param jid - WhatsApp JID (e.g., "27821234567@s.whatsapp.net")
 * @returns Phone number (e.g., "27821234567")
 */
export function jidToPhone(jid: string): string {
  return jid.split('@')[0];
}
