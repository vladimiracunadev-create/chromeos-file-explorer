// Piezas de interfaz compartidas por la ventana principal y los módulos opcionales.
import { icon } from './icons.js';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const input = (id: string) => $<HTMLInputElement>(id);
const dialog = () => $<HTMLDialogElement>('dialog');
export const dialogOpen = () => dialog().open;

export function restore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible: la preferencia solo dura la sesión */
  }
}

export function button(label: string, onClick: () => void, iconName?: string, className?: string) {
  const b = document.createElement('button');
  b.type = 'button';
  if (iconName) b.append(icon(iconName));
  if (label) b.append(span(label, 'label'));
  if (className) b.className = className;
  b.onclick = onClick;
  return b;
}

export function span(value: string, className?: string) {
  const e = document.createElement('span');
  e.textContent = value;
  if (className) e.className = className;
  return e;
}

// Un único formateador: crear uno por fila era muy caro en carpetas grandes.
const dateFormat = new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' });
export const whenDate = (seconds: number) => (seconds ? dateFormat.format(new Date(seconds * 1000)) : '—');

type Options = { initial?: string; body?: HTMLElement; wide?: boolean };

function show(title: string, text: string, buttons: [string, string][], options: Options = {}): Promise<{ answer: string; value: string }> {
  const d = dialog();
  $('dialogTitle').textContent = title;
  $('dialogText').textContent = text;
  $('dialogText').hidden = !text;
  const field = input('dialogInput');
  field.hidden = options.initial === undefined;
  field.value = options.initial ?? '';
  $('dialogBody').replaceChildren(...(options.body ? [options.body] : []));
  d.classList.toggle('wide', Boolean(options.wide));
  $('dialogButtons').replaceChildren(
    ...buttons.map(([value, label], i) => {
      const b = document.createElement('button');
      b.value = value || 'cancel';
      b.textContent = label;
      if (i === 0) b.className = 'primary';
      return b;
    }),
  );
  return new Promise((resolve) => {
    d.returnValue = 'cancel';
    d.addEventListener('close', () => {
      $('dialogBody').replaceChildren();
      resolve({ answer: d.returnValue === 'cancel' ? '' : d.returnValue, value: field.value });
    }, { once: true });
    d.showModal();
    if (!field.hidden) {
      field.focus();
      field.select();
    }
  });
}

export function closeDialog() {
  dialog().close('cancel');
}

export async function prompt(title: string, text: string, initial: string): Promise<string | null> {
  const r = await show(title, text, [['ok', 'Aceptar'], ['', 'Cancelar']], { initial });
  return r.answer ? r.value : null;
}

export async function confirmBox(title: string, text: string, body?: HTMLElement, wide = false): Promise<boolean> {
  return Boolean((await show(title, text, [['ok', 'Aceptar'], ['', 'Cancelar']], { body, wide })).answer);
}

export async function choose(title: string, text: string, buttons: [string, string][], body?: HTMLElement): Promise<string> {
  return (await show(title, text, buttons, { body, wide: Boolean(body) })).answer;
}
