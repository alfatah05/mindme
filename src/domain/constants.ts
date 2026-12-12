// Konstanta, disalin persis dari mockup.

/** 12 ikon yang bisa dipilih untuk habit (kunci di P). */
export const PICK = ['run', 'drop', 'book', 'lotus', 'leaf', 'stretch', 'heart', 'moon', 'sun', 'flame', 'star', 'bolt'] as const;

/** 8 warna habit/folder/reminder. */
export const COLORS = ['#FF7A1A', '#FFC61A', '#7BE05A', '#3DD6C6', '#5FA8C8', '#8A86E8', '#B06CF0', '#FF5C7C'] as const;

/** Nama mood 1–5 (indeks = v-1). */
export const MN = ['Awful', 'Bad', 'Okay', 'Good', 'Great'] as const;

/** Warna mood 1–5 (indeks = v-1). */
export const MC = ['#FF5C7C', '#FF7A1A', '#FFC61A', '#7BE05A', '#3DD6C6'] as const;

/** 8 tag mood. */
export const TAGS = ['Calm', 'Energized', 'Focused', 'Grateful', 'Tired', 'Stressed', 'Anxious', 'Social'] as const;

/** Label hari satu huruf, Senin dulu. */
export const DL = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

/** Nama hari singkat, Senin dulu (0 = Senin). */
export const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Warna level heatmap Recap 0–4. */
export const LV = ['#232326', '#58585d', '#8e8e94', '#c6c6cb', '#ffffff'] as const;

/** Kunci localStorage mockup lama (untuk migrasi Stage 3A). */
export const STORAGE_KEY = 'habitgrid.v1';

/** Nama bulan singkat untuk label sumbu X tahun. */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
