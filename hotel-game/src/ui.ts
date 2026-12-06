export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const value = document.getElementById(id);
  if (!value) throw new Error(`Missing element: ${id}`);
  return value as T;
}
let messageTimer: ReturnType<typeof setTimeout> | undefined;
export function message(text: string, duration = 2400): void {
  const toast = element('message');
  toast.textContent = text;
  toast.classList.remove('hidden');
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => toast.classList.add('hidden'), duration);
}
export function failure(text: string): void {
  element('loading').hidden = false;
  element('load-detail').textContent = text;
  element('load-detail').style.cssText = 'max-width:80%;line-height:1.9;text-align:center';
}
