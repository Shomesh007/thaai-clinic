/**
 * Patient detail checks shared by the booking form (src/) and the Worker
 * (worker/src/), so the browser and the server accept exactly the same input.
 */

/** The clinic's own line: a booking under this number can't be traced to a patient. */
const CLINIC_MOBILE = '8610448427';

/**
 * Normalises an Indian mobile number to "+91 98765 43210".
 * Accepts spaces, dashes, dots and brackets, and an optional +91, 91 or 0 prefix.
 * Returns null if it isn't a 10-digit mobile starting with 6–9.
 */
export function normalizeIndianMobile(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+')) {
    if (!digits.startsWith('+91')) return null;
    digits = digits.slice(3);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** Returns an error message for the patient's phone number, or null if it is fine. */
export function patientPhoneError(input: string): string | null {
  if (!input.trim()) return 'Please enter your mobile number.';
  const phone = normalizeIndianMobile(input);
  if (!phone) return 'Please enter a valid 10-digit Indian mobile number.';
  if (phone.replace(/\D/g, '').endsWith(CLINIC_MOBILE)) {
    return "That's the clinic's number. Please enter your own mobile number.";
  }
  return null;
}

/** Returns an error message for the patient's name, or null if it is fine. */
export function patientNameError(input: string): string | null {
  const name = input.trim();
  if (!name) return 'Please enter the patient’s name.';
  if (name.length < 2 || name.length > 120) return 'Name must be 2–120 characters.';
  if (!/\p{L}/u.test(name)) return 'Please enter a real name.';
  return null;
}
