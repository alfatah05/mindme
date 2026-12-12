import { describe, expect, it } from 'vitest';
import { backTarget, routeInfo, tabOf } from '../routes';

const ui = (p: Partial<{ from: any; editFrom: any; folder: string | null }> = {}) => ({ from: null, editFrom: null, folder: null, ...p });

describe('routeInfo', () => {
  it('memetakan path ke tab mockup', () => {
    expect(routeInfo('/')).toEqual({ tab: 'habits' });
    expect(routeInfo('/notes')).toEqual({ tab: 'notes' });
    expect(routeInfo('/notes/folder/f1')).toEqual({ tab: 'notes', folderId: 'f1' });
    expect(routeInfo('/notes/edit/n1')).toEqual({ tab: 'note', noteId: 'n1' });
    expect(routeInfo('/notes/edit').tab).toBe('note');
    expect(routeInfo('/reminders').tab).toBe('reminder');
    expect(routeInfo('/more/analyze').tab).toBe('analyze');
    expect(routeInfo('/more/edit-profile').tab).toBe('editprofile');
    expect(routeInfo('/x').tab).toBe('habits');
  });
});

describe('tabOf', () => {
  it('sub halaman menyalakan tab asal', () => {
    expect(tabOf('mood', null)).toBe('mood');
    expect(tabOf('more', 'mood')).toBe('mood');
    expect(tabOf('profile', null)).toBe('habits');
  });
});

describe('backTarget', () => {
  it('analyze/recap/editprofile → More', () => {
    for (const p of ['/more/analyze', '/more/recap', '/more/edit-profile']) expect(backTarget(routeInfo(p), ui({ from: 'mood' })).path).toBe('/more');
  });
  it('editprofile dari Profile → Profile', () => {
    expect(backTarget(routeInfo('/more/edit-profile'), ui({ editFrom: 'profile' })).path).toBe('/profile');
  });
  it('folder → daftar Notes; editor → Notes atau folder asal', () => {
    expect(backTarget(routeInfo('/notes/folder/f1'), ui()).path).toBe('/notes');
    expect(backTarget(routeInfo('/notes/edit/n1'), ui()).path).toBe('/notes');
    expect(backTarget(routeInfo('/notes/edit/n1'), ui({ folder: 'f1' })).path).toBe('/notes/folder/f1');
  });
  it('More/Profile → halaman asal', () => {
    expect(backTarget(routeInfo('/profile'), ui({ from: 'reminder' })).path).toBe('/reminders');
    expect(backTarget(routeInfo('/more'), ui()).path).toBe('/');
  });
});
