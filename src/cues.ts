import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export type CueKind = 'start' | 'tick' | 'complete' | 'restEnd' | 'finish';

interface WebAudioWindow extends Window {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

let sharedAudioCtx: AudioContext | null = null;

function playWebTone(frequencyHz: number, durationSec: number, gainPeak = 0.08): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    const win = window as WebAudioWindow;
    const Ctx = win.AudioContext ?? win.webkitAudioContext;
    if (!Ctx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequencyHz;
    gain.gain.setValueAtTime(0.0001, sharedAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, sharedAudioCtx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, sharedAudioCtx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start();
    osc.stop(sharedAudioCtx.currentTime + durationSec + 0.02);
  } catch {
    // Ignore browser autoplay or AudioContext restrictions.
  }
}

function vibrateWeb(pattern: number | number[]): void {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported web vibration.
  }
}

export async function playCue(kind: CueKind): Promise<void> {
  if (Platform.OS === 'web') {
    switch (kind) {
      case 'start':
        vibrateWeb(40);
        playWebTone(660, 0.12);
        return;
      case 'tick':
        vibrateWeb(20);
        playWebTone(480, 0.06, 0.05);
        return;
      case 'complete':
        vibrateWeb([40, 30, 40]);
        playWebTone(740, 0.14);
        return;
      case 'restEnd':
        vibrateWeb([50, 30, 50]);
        playWebTone(880, 0.16);
        return;
      case 'finish':
        vibrateWeb([60, 40, 60, 40, 100]);
        playWebTone(880, 0.22);
        return;
    }
  }

  try {
    switch (kind) {
      case 'start':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'tick':
        await Haptics.selectionAsync();
        break;
      case 'complete':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'restEnd':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case 'finish':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
    }
  } catch {
    // Ignore haptic failures on devices without haptic engines.
  }
}
