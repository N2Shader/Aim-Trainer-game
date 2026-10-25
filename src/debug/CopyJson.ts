// Copies parts of the Level config as JSON, ready to paste into src/levels/<level>.json.

const DecimalFactor = 100
/** A JSON array holding only numbers, e.g. one rail point. */
const NumberArrayPattern = /\[\s*(-?[\d.]+(?:,\s*-?[\d.]+)*)\s*\]/g

const roundNumbers = (_key: string, value: unknown) =>
  typeof value === 'number' ? Math.round(value * DecimalFactor) / DecimalFactor : value

/** `"key": value` as indented JSON, numbers rounded to 2 decimals and number arrays kept on one line. */
export const formatJsonProperty = (key: string, value: unknown) => {
  const json = JSON.stringify(value, roundNumbers, 2).replace(
    NumberArrayPattern,
    (_match, numbers: string) => `[${numbers.split(/,\s*/).join(', ')}]`,
  )
  return `${JSON.stringify(key)}: ${json}`
}

/** Copies to the clipboard and logs it too, so it's never lost. Resolves false if the clipboard refused. */
export const copyTextToClipboard = async (text: string) => {
  console.info(text)
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
