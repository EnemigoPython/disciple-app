/* confirm.js — press once to ask, press again to do it.
 *
 * The app's one confirmation pattern, shared by every destructive control:
 * tags, quotations, tasks, series and occurrences. The button becomes the
 * question rather than summoning a dialog, which keeps a rare action from
 * feeling more dangerous than it is and keeps the screen it happens on
 * exactly where it was.
 *
 * It says only "Delete?" — not what goes with it, not how many. This app has
 * one user, who knows what the button does; a sentence explaining it is read
 * once and skipped every time after. Earlier versions named the stakes ("5
 * tasks", "47 occurrences") and 1.0.3 deliberately dropped that.
 *
 * No timer disarms it. A re-render clears the armed state, which in practice
 * is every navigation.
 */

/** True when the press should go ahead; false when it has only armed it.
 *
 *  Call it on every press of a destructive button:
 *
 *      if (!confirmed(button)) return;   // armed, wait for the second press
 *      store.deleteThing(id);
 */
export function confirmed(button, question = 'Delete?') {
  if (button.classList.contains('is-confirming')) return true;
  button.classList.add('is-confirming');
  button.textContent = question;
  return false;
}
