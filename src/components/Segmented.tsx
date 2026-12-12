// .seg mockup: tombol dengan class sel pada nilai aktif.
export interface SegmentedProps<T extends string | number> {
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
  /** atribut data-* per tombol, mis. 'data-k' (opsional, mengikuti mockup) */
  dataAttr?: string;
}

export function Segmented<T extends string | number>({ options, value, onChange, dataAttr }: SegmentedProps<T>) {
  return (
    <div className="seg">
      {options.map(([v, label]) => (
        <button key={String(v)} className={value === v ? 'sel' : undefined} {...(dataAttr ? { [dataAttr]: String(v) } : {})} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}
