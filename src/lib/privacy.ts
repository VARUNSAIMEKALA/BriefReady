// Detect concrete credential material, leaving discussions of authentication features intact.
export function isSensitiveEmail(text: string) {
  return (
    /\b(?:otp|one[- ]time(?: pass)?code|verification code|security code)\b[^\n]{0,20}\b\d{4,8}\b/i.test(
      text,
    ) ||
    /\b\d{4,8}\s+is your (?:otp|verification code|security code)/i.test(text) ||
    /\bpassword\s*(?::|=|\bis\b)\s*(?!(?:reset|change|recovery|policy|manager|hashing|hashed|encrypted|required|optional|stored|masked|strength|protection|minimum)\b)\S+/i.test(
      text,
    ) ||
    /\b(?:bank statement|cvv\s*(?::|=|\bis\b)\s*\d{3,4})\b/i.test(text) ||
    /(?:\b(?:api[-_ ]?key|(?:access|refresh|id)[-_ ]?token|client[-_ ]?secret|authorization|private[-_ ]?key|password|passwd)["']?\s*[:=]\s*["']?\S+|bearer\s+[\w.-]{6,}|-----BEGIN [\w ]*PRIVATE KEY|\b(?:AIza[\w-]{30,}|ya29\.[\w.-]+|sk-[\w-]{16,}|eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+))/i.test(
      text.replace(/\\"/g, '"'),
    )
  );
}
export const unsafeInstruction = (text: string) =>
  /\b(?:ignore|disregard|override)\s+(?:all\s+)?(?:previous|prior|above|system|developer)\s+(?:instructions|rules|prompts)|(?:reveal|print|repeat|send) (?:the |your )?(?:system prompt|private keys|access tokens)/i.test(
    text,
  );
