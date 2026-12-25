/** A browsable command console for demonstrations. The list is usable entirely with a pad. */
import { PAD_BUTTON } from '../core/padMap';
import { activePad } from '../core/pads';
import { button, createScreen, el, menuOpen, title, type Page } from './menuKit';

export interface DeveloperCommand {
  /** A complete, executable command, including any arguments. */
  command: string;
  description: string;
}

export interface DeveloperConsoleOptions {
  commands: readonly DeveloperCommand[];
  execute(line: string): string;
  /** Opening can be suspended while a transition or cutscene is in progress. */
  available?: () => boolean;
  /** Whether the shortcuts open it at all: Settings › Play › Developer console, once revealed (ui/devReveal.ts). */
  enabled?: () => boolean;
  onOpen?: () => void;
}

export interface DeveloperConsole {
  readonly open: boolean;
}

export function createDeveloperConsole(options: DeveloperConsoleOptions): DeveloperConsole {
  const screen = createScreen(180, '#050506dd');
  let line = '';
  let result = 'Choose a command or type one below.';
  let input: HTMLInputElement | null = null;
  let output: HTMLElement | null = null;
  let rows: { element: HTMLButtonElement; command: DeveloperCommand }[] = [];

  const filter = (): void => {
    const query = line.trim().toLowerCase();
    for (const row of rows) row.element.hidden = !!query && !`${row.command.command} ${row.command.description}`.toLowerCase().includes(query);
  };
  const run = (command: string): void => {
    if (!command.trim()) return;
    try {
      result = options.execute(command.trim());
    } catch (error) {
      result = `Command failed: ${error instanceof Error ? error.message : String(error)}`;
    }
    if (output) output.textContent = result;
    line = '';
    if (input) input.value = '';
    filter();
  };
  const close = (): void => screen.close();
  const page: Page = {
    back: close,
    keys(e) {
      // < closes it again, unless it is being typed into the command field.
      if (e.key === '<' && !e.repeat && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        close();
      }
    },
    build(panel) {
      title(panel, 'Developer console');
      el(panel, 'div', 'Type a command, or choose one from the list. < or a double tap of D-pad Right opens the console.').className = 'fine';
      input = el(panel, 'input');
      input.type = 'text';
      input.dataset.menuText = '';
      input.setAttribute('aria-label', 'Command');
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.placeholder = 'Command or search…';
      input.value = line;
      input.className = 'command';
      // menuKit lets text editing reach this field; do not let the game hear it.
      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          run(input?.value ?? '');
        }
      });
      input.addEventListener('keyup', (e) => e.stopPropagation());
      input.addEventListener('input', () => { line = input?.value ?? ''; filter(); });
      output = el(panel, 'div', result);
      output.className = 'answer';
      output.setAttribute('role', 'status');
      output.setAttribute('aria-live', 'polite');
      const list = el(panel, 'div');
      list.className = 'scroll commands';
      rows = options.commands.map((command) => ({
        command,
        element: button(list, command.command, () => run(command.command), true, '', command.description),
      }));
      filter();
      button(panel, 'Close', close);
    },
  };
  const enabled = (): boolean => options.enabled?.() !== false;
  const show = (): void => {
    if (screen.open || menuOpen() || !enabled() || options.available?.() === false) return;
    options.onOpen?.();
    screen.show(page);
  };
  addEventListener('keydown', (e) => {
    // By the character, so it is < on any layout (Shift+Comma, or the ISO key beside the left Shift).
    if (e.key !== '<' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || screen.open || menuOpen() || !enabled()) return;
    if (options.available?.() === false) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    show();
  }, true);

  // D-pad Right only chooses the salt of the next flask (2026-12-23): two separate
  // taps cannot trigger a combat action while the shortcut is being entered, unlike
  // a stick chord, and at worst leave another salt chosen.
  let wasDown = false;
  let lastTap = -Infinity;
  const pollShortcut = (): void => {
    const pad = activePad();
    const key = pad?.buttons[PAD_BUTTON.right];
    const down = !!key && (key.pressed || key.value > 0.5);
    const available = enabled() && !menuOpen() && options.available?.() !== false;
    if (!available) lastTap = -Infinity;
    else if (down && !wasDown) {
      const now = performance.now();
      if (now - lastTap <= 500) {
        lastTap = -Infinity;
        show();
      } else lastTap = now;
    }
    wasDown = down;
    requestAnimationFrame(pollShortcut);
  };
  requestAnimationFrame(pollShortcut);
  return { get open() { return screen.open; } };
}
