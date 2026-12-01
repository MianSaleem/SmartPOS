// Selector for things inside a row that handle their own clicks.
const OWN_CONTROLS =
  'a, button, input, select, textarea, label, [role="button"], [role="menu"], [role="menuitem"], [data-no-row-click]';

/**
 * Svelte action: clicking anywhere on a table row calls `handler` (e.g. to show the record),
 * except on the row's own controls (links, buttons, the actions cell marked `data-no-row-click`)
 * or when the click finishes a text selection. The row is also focusable, and Enter opens it,
 * so keyboard users can reach every record with Tab.
 *
 *   <tr use:rowClick={() => showSale(row)}>
 */
export function rowClick(node: HTMLElement, handler: () => void) {
  let current = handler;

  function onClick(e: MouseEvent) {
    if (e.button !== 0 || e.defaultPrevented) return;
    const control = (e.target as HTMLElement | null)?.closest(OWN_CONTROLS);
    if (control && node.contains(control)) return;
    if (window.getSelection()?.toString()) return;
    current();
  }

  function onKeydown(e: KeyboardEvent) {
    // Only when the row itself has focus, not a control inside it.
    if (e.target === node && e.key === 'Enter') {
      e.preventDefault();
      current();
    }
  }

  if (!node.hasAttribute('tabindex')) node.tabIndex = 0;
  node.addEventListener('click', onClick);
  node.addEventListener('keydown', onKeydown);
  return {
    update(next: () => void) {
      current = next;
    },
    destroy() {
      node.removeEventListener('click', onClick);
      node.removeEventListener('keydown', onKeydown);
    },
  };
}
