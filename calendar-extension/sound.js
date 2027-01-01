// Alarm tone made in the browser, no audio file needed
export function chime(context, volume) {
  [880, 1175, 880].forEach((frequency, i) => {
    const at = context.currentTime + i * 0.22;
    const tone = context.createOscillator(), gain = context.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(Math.max(0.001, volume * 0.5), at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    tone.connect(gain).connect(context.destination);
    tone.start(at); tone.stop(at + 0.2);
  });
}
