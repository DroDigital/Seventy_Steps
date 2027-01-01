/** The Mac's Dock holds the game alone (2027-01-01: the controllers' worker stood in it as "Seventy Steps Helper"): what the packed game's own check reads (desktop/dock.js). */
import { describe, expect, it } from 'vitest';
import { appTypes, inDock } from '../desktop/dock.js';

describe('the packed game’s check of the Dock', () => {
  const list = (helper: string): string => ` 1) "Dock" ASN:0x0-0x5005: 
    bundleID="com.apple.dock"
    pid = 321 type="UIElement" flavor=3 Version="1.8" fileType="APPL" creator="dock" Arch=ARM64 
 2) "Seventy Steps" ASN:0x0-0x1b01b: (in front) 
    bundleID="com.digitaldro.seventysteps"
    pid = 4100 type="Foreground" flavor=3 Version="1.5.0" fileType="APPL" creator="????" Arch=ARM64 
 3) "Seventy Steps Helper" ASN:0x0-0x1c01c: 
    bundleID="com.digitaldro.seventysteps.helper"
    pid = 4107 type="${helper}" flavor=3 Version="1.5.0" fileType="APPL" creator="????" Arch=ARM64 
`;

  it('finds a helper that stands in the Dock, and none that does not', () => {
    expect(inDock(appTypes(list('Foreground')), [4103, 4107])).toEqual([4107]);
    expect(inDock(appTypes(list('UIElement')), [4103, 4107])).toEqual([]); // (4103: a process macOS does not know as an app)
  });

  it('knows each app by its process', () => expect([...appTypes(list('UIElement'))]).toEqual([[321, 'UIElement'], [4100, 'Foreground'], [4107, 'UIElement']]));
});
