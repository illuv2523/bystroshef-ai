/**
 * Масштабирует числовые значения в строке количества ингредиента с аккуратным округлением.
 * Например: "4 шт." при ratio=1.5 -> "6 шт.", "1 ст. л." при ratio=0.5 -> "0.5 ст. л."
 */
export function scaleAmountString(amount: string, baseServings: number, targetServings: number): string {
  if (baseServings <= 0 || targetServings <= 0 || baseServings === targetServings) {
    return amount;
  }

  const ratio = targetServings / baseServings;
  return amount.replace(/(\d+(?:[.,]\d+)?)/g, (match) => {
    const num = Number(match.replace(',', '.'));
    if (!Number.isFinite(num)) return match;
    const scaled = num * ratio;
    const rounded = scaled >= 10 ? Math.round(scaled) : Math.round(scaled * 4) / 4;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/\.0+$/, '');
  });
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Проигрывает мягкий кухонный звуковой сигнал через Web Audio API при завершении таймера.
 */
export function playTimerChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [880, 1174.66, 1318.51]; // A5 -> D6 -> E6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.16);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.38);
    });
  } catch {
    // Браузер мог заблокировать автовоспроизведение звука
  }
}
