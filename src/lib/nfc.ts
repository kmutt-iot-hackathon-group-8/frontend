// Why this phone can't read a card, and what to do instead. `reason` is the name of the browser's error, or "missing" when it has no card reading at all.
export function nfcProblem(reason: string, userAgent: string) {
  switch (reason) {
    case "missing":
      return /Android/.test(userAgent)
        ? "This browser can't read cards. Open this page in Chrome, or scan the box's code."
        : "iPhones can't read cards on a website. Scan the box's code instead.";
    case "NotAllowedError":
      return "Card reading is blocked. Allow NFC for this site in your browser's settings, then try again.";
    case "NotReadableError":
      return "Turn on NFC in your phone's settings, then try again.";
    case "NotSupportedError":
      return "This phone doesn't have NFC. Scan the box's code instead.";
    default:
      return "Card reading didn't start. Please try again.";
  }
}
