// Copies parts of the Level config as JSON, ready to paste into src/levels/<level>.json.

const DecimalFactor = 100
/** A JSON array holding only numbers, e.g. one rail point. */
const NumberArrayPattern = /\[\s*(-?[\d.]+(?:,\s*-?[\d.]+)*)\s*\]/g

const roundNumbers = (_key: string, value: unknown) =>
  typeof value === 'number' ? Math.round(value * DecimalFactor) / DecimalFactor : value

/** `value` as indented JSON, numbers rounded to 2 decimals and number arrays kept on one line. */
export const formatJsonValue = (value: unknown) =>
  JSON.stringify(value, roundNumbers, 2).replace(
    NumberArrayPattern,
    (_match, numbers: string) => `[${numbers.split(/,\s*/).join(', ')}]`,
  )

/** `"key": value`, formatted as `formatJsonValue`. */
export const formatJsonProperty = (key: string, value: unknown) => `${JSON.stringify(key)}: ${formatJsonValue(value)}`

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
