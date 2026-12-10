/**
 * The Elder Sign resting ritual overlay (Obsidian Veil): when the investigator kneels at a Sign,
 * a brief gossamer astrolabe bloom and center-outward inked name sweep across the screen as the
 * Sanctuary opens. Non-blocking (`pointer-events:none`) and skipped cleanly under reduced motion.
 */

import { t } from '../core/i18n';
import { BONE, GOLD, SERIF } from './hudKit';
import { inkLetters, inkSeed, playIn } from './inkTitle';
import { elderAstrolabeSvg, reducedMotion } from './menuFx';
import { ACCENT, BRIGHT } from './menuParts';

const DURATION_MS = 1050;

let activeOverlay: HTMLElement | null = null;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

/** Plays the atmospheric resting veil bloom naming `signName` (and optional `regionName`). */
export function playRestRitual(signName: string, regionName = ''): void {
  if (typeof document === 'undefined' || reducedMotion()) return;
  clearTimeout(hideTimer);
  activeOverlay?.remove();

  const root = document.createElement('div');
  root.style.cssText = `position:fixed;inset:0;z-index:7;pointer-events:none;display:flex;align-items:center;justify-content:center;font-family:${SERIF};background:radial-gradient(circle at 50% 48%,rgba(144,120,189,.18),rgba(6,5,10,.55) 68%,rgba(5,5,8,.78))`;

  const inner = document.createElement('div');
  inner.style.cssText = 'position:relative;text-align:center;padding:20px 28px';

  const sigil = document.createElement('div');
  sigil.innerHTML = elderAstrolabeSvg(168, '#b49ce0');
  sigil.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);opacity:.28;pointer-events:none';
  inner.append(sigil);

  if (regionName) {
    const sub = document.createElement('div');
    sub.textContent = regionName.toUpperCase();
    sub.style.cssText = `position:relative;font-size:10px;letter-spacing:4px;color:${GOLD};opacity:.85;margin-bottom:6px`;
    inner.append(sub);
  }

  const title = document.createElement('div');
  title.style.cssText = `position:relative;font-size:24px;letter-spacing:8px;padding-left:8px;color:${BRIGHT};text-shadow:0 0 22px ${ACCENT}aa,0 0 6px #000`;
  const letters = inkLetters(title, signName.toUpperCase());
  inner.append(title);

  const rule = document.createElement('div');
  rule.style.cssText = `position:relative;height:1px;width:min(280px,62vw);margin:10px auto 8px;background:linear-gradient(90deg,transparent,${ACCENT}cc,transparent)`;
  inner.append(rule);

  const note = document.createElement('div');
  note.textContent = t('sign.hint.level');
  note.style.cssText = `position:relative;font-size:12px;font-style:italic;letter-spacing:.6px;color:${BONE};opacity:.78;text-shadow:0 0 8px #000`;
  inner.append(note);

  root.append(inner);
  document.body.append(root);
  activeOverlay = root;

  if (typeof root.animate === 'function') {
    playIn(letters, inkSeed(signName), 0.34);
    sigil.animate(
      [
        { opacity: 0, transform: 'translate(-50%,-50%) scale(0.84) rotate(-14deg)' },
        { opacity: 0.34, transform: 'translate(-50%,-50%) scale(1.02) rotate(0deg)', offset: 0.38 },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(1.12) rotate(12deg)' },
      ],
      { duration: DURATION_MS, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'forwards' },
    );
    rule.animate(
      [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 0.9 }],
      { duration: 380, delay: 90, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'both' },
    );
    root.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.68 }, { opacity: 0 }],
      { duration: DURATION_MS, easing: 'ease-out', fill: 'forwards' },
    );
  }

  hideTimer = setTimeout(() => {
    root.remove();
    if (activeOverlay === root) activeOverlay = null;
  }, DURATION_MS + 40);
}
