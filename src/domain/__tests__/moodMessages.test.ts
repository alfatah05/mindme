import { describe, expect, it } from 'vitest';
import { MOOD_MESSAGES, pickMoodMessage } from '../moodMessages';

describe('moodMessages', () => {
  it('menyediakan banyak kalimat unik untuk tiap level mood', () => {
    expect(MOOD_MESSAGES).toHaveLength(5);
    for (const list of MOOD_MESSAGES) {
      expect(list.length).toBeGreaterThanOrEqual(8);
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it('pickMoodMessage memilih dari daftar level yang tepat dan menjepit batas', () => {
    expect(pickMoodMessage(1, () => 0)).toBe(MOOD_MESSAGES[0][0]);
    expect(pickMoodMessage(5, () => 0.999)).toBe(MOOD_MESSAGES[4][MOOD_MESSAGES[4].length - 1]);
    expect(MOOD_MESSAGES[2]).toContain(pickMoodMessage(3));
    expect(MOOD_MESSAGES[0]).toContain(pickMoodMessage(0));
    expect(MOOD_MESSAGES[4]).toContain(pickMoodMessage(9));
  });
});
