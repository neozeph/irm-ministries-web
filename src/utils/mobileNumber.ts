export function mobileDigits(value: string) {
  return value.replace(/[\s()-]/g, "");
}
export function validMobile(value: string) {
  return /^09\d{9}$/.test(mobileDigits(value));
}
export function formatMobile(value: string) {
  const digits = mobileDigits(value);
  if (!/^\d{0,11}$/.test(digits)) return value;
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)]
    .filter(Boolean)
    .join("-");
}
