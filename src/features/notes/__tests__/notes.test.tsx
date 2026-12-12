import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { db } from '../../../db/db';
import { seedDatabase } from '../../../db/seed';
import { AppShell } from '../../../app/AppShell';
import { useUi } from '../../../store/uiStore';
import { useToastStore } from '../../../store/toastStore';

if (!Element.prototype.scrollTo) Element.prototype.scrollTo = function () {} as typeof Element.prototype.scrollTo;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;

async function until(fn: () => boolean, ms = 2000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) throw new Error('timeout');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
  }
}
const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
const $$ = (s: string) => Array.from(document.querySelectorAll(s)) as HTMLElement[];
const click = async (el: Element | null) => {
  if (!el) throw new Error('no element');
  await act(async () => {
    (el as HTMLElement).click();
  });
};
const menuLabels = () => $$('.menu button').map((b) => b.textContent);
const menuPick = async (label: string) => click($$('.menu button').find((b) => b.textContent === label) ?? null);
const toastMsg = () => useToastStore.getState().msg;
const ids = () => $$('.notes .nc').map((n) => n.dataset.note);
const setVal = async (el: HTMLTextAreaElement | HTMLInputElement, v: string) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, new Date());
  useUi.setState({ nsort: 'new', folder: null, sheet: null, draft: null, menu: null, intro: true, from: null });
  window.location.hash = '#/notes';
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root!.render(<HashRouter><AppShell /></HashRouter>));
  await until(() => $$('.fld').length === 3);
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  document.querySelectorAll('.menu, .overlay').forEach((m) => m.remove());
});

describe('Notes', () => {
  it('root: folder row + note tanpa folder, pin di atas, sort', async () => {
    expect($$('.fld strong').map((s) => s.textContent)).toEqual(['Personal', 'Work', 'Shared']);
    expect($$('.fld small').map((s) => s.textContent)).toEqual(['2', '1', '0']);
    expect(ids()).toEqual(['n0', 'n3', 'n4']);
    expect($('[data-note="n0"] .nf svg.ic')).not.toBeNull();
    await click($('#b-nsort'));
    expect(menuLabels()).toEqual(['Newest first', 'Oldest first', 'Title A\u2013Z']);
    await menuPick('Oldest first');
    expect(ids()).toEqual(['n0', 'n4', 'n3']);
  });

  it('folder: tinted, sub header, add langsung membuat note di folder', async () => {
    await click($('[data-fld="f0"]'));
    await until(() => ids().length === 2 && $('.tback .ttl')?.textContent === 'Personal');
    expect($('.tback .ttl')!.textContent).toBe('Personal');
    expect($$('.nc.tinted').length).toBe(2);
    expect(document.body.classList.contains('nodock')).toBe(true);
    await click($('#b-addnote'));
    await until(() => !!$('#n-title'));
    expect(document.activeElement?.id).toBe('n-title');
    expect($('.tback .ttl')!.textContent).toBe('Personal');
    await setVal($('#n-title') as HTMLTextAreaElement, 'Fresh');
    await wait(50);
    const saved = (await db.notes.toArray()).find((n) => n.title === 'Fresh');
    expect(saved?.folderId).toBe('f0');
    await click($('#b-back'));
    await until(() => ids().length === 3);
    expect(window.location.hash).toBe('#/notes/folder/f0');
  });

  it('menu note: pin, move, delete', async () => {
    await click($('[data-nm="n3"]'));
    expect(menuLabels()).toEqual(['Pin to top', 'Edit', 'Move to folder', 'Delete']);
    await menuPick('Pin to top');
    await until(() => ids()[0] === 'n0' && !!$('[data-note="n3"] .nf svg.ic'));
    expect(toastMsg()).toBe('Pinned');
    await click($('[data-nm="n3"]'));
    await menuPick('Move to folder');
    await wait(30);
    expect(menuLabels()).toEqual(['No folder', 'Personal', 'Work', 'Shared']);
    await menuPick('Work');
    await until(() => !ids().includes('n3'));
    expect(toastMsg()).toBe('Moved to Work');
    await click($('[data-nm="n4"]'));
    await menuPick('Delete');
    await until(() => !ids().includes('n4'));
    expect(toastMsg()).toBe('Note deleted');
  });

  it('folder sheet: new folder, rename, delete (notes kept)', async () => {
    await click($('#b-addnote'));
    expect(menuLabels()).toEqual(['New note', 'New folder']);
    await menuPick('New folder');
    await until(() => !!$('#fo-name'));
    expect($('.shead h3')!.textContent).toBe('New folder');
    expect(($('#fo-save') as HTMLButtonElement).disabled).toBe(true);
    await setVal($('#fo-name') as HTMLInputElement, '  Ideas ');
    await click($('#fo-save'));
    await until(() => $$('.fld').length === 4);
    expect($$('.fld strong')[3].textContent).toBe('Ideas');
    expect(toastMsg()).toBe('Folder added');
    await click($('[data-fm="f0"]'));
    expect(menuLabels()).toEqual(['Rename or recolor', 'New note here', 'Delete folder']);
    await menuPick('Delete folder');
    await until(() => $$('.fld').length === 3);
    expect(toastMsg()).toBe('Folder deleted \u00b7 notes kept');
    expect(ids().sort()).toEqual(['n0', 'n1', 'n2', 'n3', 'n4']);
  });

  it('editor: kosong tidak disimpan, dikosongkan dihapus, pin, delete', async () => {
    await click($('#b-addnote'));
    await menuPick('New note');
    await until(() => !!$('#n-title'));
    await click($('#b-back'));
    await until(() => ids().length === 3);
    expect(await db.notes.count()).toBe(6);

    await click($('[data-note="n3"]'));
    await until(() => !!$('#n-body'));
    expect(($('#n-title') as HTMLTextAreaElement).value).toBe('Sleep experiment');
    await setVal($('#n-title') as HTMLTextAreaElement, '');
    await setVal($('#n-body') as HTMLTextAreaElement, '');
    await wait(50);
    expect(await db.notes.get('n3')).toBeUndefined();
    await click($('#b-back'));
    await until(() => ids().length === 2);

    await click($('[data-note="n4"]'));
    await until(() => !!$('#n-title'));
    await click($('#b-npin'));
    expect($('#b-npin')!.getAttribute('aria-pressed')).toBe('true');
    expect(toastMsg()).toBe('Pinned');
    await click($('#b-nmore'));
    expect(menuLabels()).toEqual(['No folder', 'Personal', 'Work', 'Shared', 'Delete note']);
    await menuPick('Work');
    await until(() => $('.tback .ttl')!.textContent === 'Work');
    await click($('#b-nmore'));
    await menuPick('Delete note');
    await until(() => window.location.hash === '#/notes');
    expect(toastMsg()).toBe('Note deleted');
    expect(await db.notes.get('n4')).toBeUndefined();
  });
});
