// fldSheet() mockup: judul New/Edit folder, nama (maks 20, wajib), 8 warna, "Save folder".
// Enter di kolom nama tidak melakukan apa pun (mockup tidak punya handler).
import { SheetHeader } from '../../components/SheetHeader';
import { ColorDots } from '../../components/ColorDots';
import type { FolderDraft } from '../../store/uiStore';

export interface FolderSheetProps {
  draft: FolderDraft;
  onChange: (p: Partial<FolderDraft>) => void;
  onSubmit: () => void;
}

export function FolderSheet({ draft: d, onChange, onSubmit }: FolderSheetProps) {
  const ok = !!d.name.trim();
  return (
    <>
      <SheetHeader title={d.id ? 'Edit folder' : 'New folder'} />
      <input className="field" id="fo-name" maxLength={20} placeholder="Folder name" value={d.name} autoComplete="off" onChange={(e) => onChange({ name: e.target.value })} />
      <div className="lbl">Color</div>
      <ColorDots value={d.color} onChange={(color) => onChange({ color })} />
      <button className="cta" id="fo-save" disabled={!ok} onClick={() => ok && onSubmit()}>
        Save folder
      </button>
    </>
  );
}
