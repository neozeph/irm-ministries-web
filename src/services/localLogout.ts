// A failed provider logout must not reopen a private view on reload.
const key = 'irm:logout-required';
let inProgress = false;
export function logoutStatus() { return localStorage.getItem(key); }
export function isLogoutPending() { return inProgress; }
export function setLogoutStatus(status: 'pending' | 'complete' | 'failed') {
  inProgress = status === 'pending';
  localStorage.setItem(key, status);
  window.dispatchEvent(new Event('irm:local-logout'));
}
export function allowExplicitLogin() {
  localStorage.removeItem(key);
}
