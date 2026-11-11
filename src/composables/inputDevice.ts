/**
 * Phones and tablets of any size: touch is the device's main input. They get
 * the Fire and Reload buttons and the touch time bonus (ADR 0009). Read once;
 * a device doesn't change its main input mid-session.
 */
export const IsTouchPrimary = window.matchMedia('(pointer: coarse)').matches
