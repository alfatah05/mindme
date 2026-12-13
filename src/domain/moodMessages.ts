// Kata-kata penutup setelah memilih mood (overlay pengingat mood). Indeks 0..4 = Awful, Bad, Okay, Good, Great.
// Isinya bervariasi (menyemangati, menenangkan, memuji) supaya tidak monoton.
export const MOOD_MESSAGES: readonly (readonly string[])[] = [
  // 1 · Awful: empati dan menenangkan
  [
    "That sounds really heavy. Be gentle with yourself today.",
    "Thanks for being honest. Hard days pass, and you don't have to rush through this one.",
    "It's okay to not be okay. Take one small step at a time.",
    "You showed up even on a rough day. That takes real strength.",
    "Rest if you need to. Your feelings are valid, whatever they are.",
    "Today is tough, but it isn't forever. Be kind to yourself.",
    "Drink some water, breathe slowly, and go easy on yourself.",
    "You're not alone in this. Even tiny good moments count today.",
    "Tough days don't erase your progress. Take care of yourself.",
    "However heavy today feels, checking in was a caring thing to do.",
  ],
  // 2 · Bad: menghibur dan mendorong pelan
  [
    "Not the best day, and that's okay. Tomorrow is a fresh start.",
    "Thanks for checking in. One small good thing can turn the day around.",
    "Bad days happen to everyone. You're handling it just by showing up.",
    "Maybe a short walk or your favorite song could help a little.",
    "It's fine to feel off. Take it slow and do what you can.",
    "You don't have to be at your best today. Just do your best.",
    "A rough patch is still just a patch. Better moments are coming.",
    "Proud of you for noticing how you feel. That's a real skill.",
    "Treat yourself to something small today. You've earned it.",
    "Hang in there. Even slow progress is progress.",
  ],
  // 3 · Okay: tenang dan mengapresiasi hal kecil
  [
    "Steady is good. Small wins still add up.",
    "An okay day is a solid day. Keep going at your own pace.",
    "Calm and balanced, nice. See if you can add one little spark today.",
    "Not every day needs to be amazing. You're doing just fine.",
    "Consistency beats intensity. Thanks for checking in.",
    "A quiet day is a good day to tick off one small thing.",
    "Okay is a perfectly good place to be. Keep it rolling.",
    "Take a moment today to notice one thing you're glad about.",
    "You're right on track. Keep showing up for yourself.",
    "Smooth and steady. That's how good habits get built.",
  ],
  // 4 · Good: ikut senang dan menyemangati
  [
    "Love that for you! Keep riding the good energy.",
    "Nice! A good day is a great day to build on your habits.",
    "Glad you're feeling good. Share a little of that positivity today.",
    "Looking good! Use this energy for something you've been putting off.",
    "That's what we like to see. Keep it up!",
    "Good vibes only. You deserve a day like this.",
    "Feeling good is a win. Savor it for a moment.",
    "Awesome! Your future self will thank you for today.",
    "Great to hear. Spread the good mood around.",
    "Nice work taking care of yourself. It shows.",
  ],
  // 5 · Great: memuji dan merayakan
  [
    "Amazing! Soak in this feeling, you've earned it.",
    "You're glowing today! Go make it a memorable one.",
    "Fantastic! Days like this are worth celebrating.",
    "Look at you thriving! Keep that spark alive.",
    "Wonderful! Remember this feeling for the tougher days.",
    "Absolutely brilliant. Go enjoy every bit of today!",
    "You're on fire! Don't forget to celebrate the little wins.",
    "So happy for you. This is what great looks like!",
    "Top of the world today. Keep shining!",
    "Great energy! Do something you love with it.",
  ],
];

/** Pilih satu kalimat acak untuk mood v (1..5); rnd bisa disuntik untuk tes. */
export function pickMoodMessage(v: number, rnd: () => number = Math.random): string {
  const list = MOOD_MESSAGES[Math.max(0, Math.min(4, Math.round(v) - 1))];
  return list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
}
