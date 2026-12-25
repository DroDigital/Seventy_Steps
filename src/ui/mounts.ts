/** Mount selection and store ownership. A save remembers a preference, never an entitlement. */
import { FREE_MOUNT, MOUNTS, OFFERED_MOUNT_IDS, type MountId } from '../data/mounts';
import type { Game } from '../systems/components';
import { mountAvailable, mountUnlocked, selectMount, setAutomobileEntitlement, setChariotEntitlement } from '../systems/mounts';
import { desktop } from './desktop';
import { t } from '../core/i18n';
import { keyed } from './keyCaps';
import { button, heading, option } from './menuKit';
import { chips, price } from './menuChips';
import { box, pictured } from './menuParts';
import { mountPlate, viewIcon } from './plates';
import { tagInspect, type InspectSpec } from './signInspector';
import { saveNow } from './autosave';

const pending = new WeakMap<Game, Promise<void>>();
const refreshed = new WeakSet<Game>(); // a Refresh pressed this session: its answer is said under the button

/** Deduplicate overlapping focus/menu checks; a bridge failure always removes paid access. */
export function refreshMountEntitlement(g: Game): Promise<void> {
  const checking = pending.get(g);
  if (checking) return checking;
  const request = (async () => {
    try {
      const car = await Promise.resolve(desktop?.ownsAutomobileDlc?.() ?? false);
      setAutomobileEntitlement(g, car === true);
      setChariotEntitlement(g, false);
    } catch {
      setAutomobileEntitlement(g, false);
      setChariotEntitlement(g, false);
    }
  })().finally(() => pending.delete(g));
  pending.set(g, request);
  return request;
}

const NOTES: Record<MountId, () => string> = { grey: () => t('mounts.note.grey'), chariot: () => t('mounts.note.chariot'), automobile: () => t('mounts.note.automobile') };

function owned(g: Game, id: MountId): boolean {
  if (!MOUNTS[id].dlc) return true;
  return id === 'automobile' ? g.player.mount.automobileOwned : g.player.mount.chariotOwned;
}

/** What a mount is, for the leaf. */
export const mountSpec = (id: MountId, warning?: string): InspectSpec => ({
  kicker: id === FREE_MOUNT ? t('mounts.included') : t('mounts.optional'),
  title: t(`mounts.name.${id}`),
  art: { kind: 'plate', src: mountPlate(id) },
  note: NOTES[id](),
  warning,
});

export function mountsTab(panel: HTMLElement, g: Game, redraw: () => void): void {
  const unlocked = mountUnlocked(g);
  const importDlc = desktop?.importAutomobileDlc;
  heading(panel, t('mounts.title'));
  keyed(box(panel, 'fine'), t(unlocked ? 'mounts.intro' : 'mounts.locked')).style.marginBottom = '10px';
  for (const id of OFFERED_MOUNT_IDS) {
    const selected = g.player.mount.selected === id;
    const has = owned(g, id);
    const why = !unlocked ? t('mounts.whyQuest') : t(importDlc ? 'mounts.whyItchDlc' : 'mounts.whyDlc');
    const b = option(panel, t(`mounts.name.${id}`), () => {
      if (selectMount(g, id)) { saveNow(); redraw(); }
    }, mountAvailable(g, id), why);
    pictured(b, viewIcon(mountPlate(id)));
    if (id === FREE_MOUNT || has) chips(b, [{ text: id === FREE_MOUNT ? t('mounts.included') : t('mounts.optional'), tone: 'dim' }]);
    tagInspect(b, mountSpec(id, mountAvailable(g, id) ? undefined : why));
    price(b, !has ? t('mounts.dlc') : !unlocked ? t('mounts.needQuest') : selected ? t('mounts.selected') : t('mounts.available'), selected ? 'ok' : 'max');
  }
  if (importDlc) {
    const importButton = button(panel, t('mounts.importDlc'), async () => {
      importButton.disabled = true;
      status.textContent = '';
      const result = await importDlc().catch(() => 'error' as const);
      if (result === 'imported') {
        await pending.get(g);
        await refreshMountEntitlement(g);
        importButton.disabled = false;
        redraw();
        return;
      } else if (result !== 'canceled') {
        status.textContent = t(result === 'invalid' ? 'mounts.invalidDlc' : 'mounts.importDlcError');
      } else if (g.player.mount.automobileOwned) {
        status.textContent = t('mounts.dlcInstalled');
      }
      importButton.disabled = false;
    }, true, t('mounts.whyItchDlc'));
    const status = box(panel, 'fine', g.player.mount.automobileOwned ? t('mounts.dlcInstalled') : '');
    status.setAttribute('role', 'status');
  } else if (desktop?.ownsAutomobileDlc) {
    const refresh = button(panel, t('mounts.refresh'), () => {
      refresh.disabled = true;
      refresh.textContent = t('mounts.checking');
      refresh.setAttribute('aria-live', 'polite');
      void refreshMountEntitlement(g).then(() => { refreshed.add(g); if (refresh.isConnected) redraw(); });
    }, true, t('mounts.refreshHint'));
    const said = g.player.mount.automobileOwned ? t('mounts.dlcInstalled') : refreshed.has(g) ? t('mounts.dlcNotFound') : '';
    box(panel, 'fine', said).setAttribute('role', 'status');
  }
  else box(panel, 'fine', t('mounts.steamOnly')).style.marginTop = '14px';
}
