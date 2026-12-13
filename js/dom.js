/* dom.js — the element helper, and nothing else.
 *
 * Lifted from the prototype's components.js. Keep it free of layout
 * opinions: if you find yourself wanting a style here, it belongs in a
 * stylesheet.
 */

export function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children.flat()) {
    if (child == null || child === false || child === '') continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** A button. Always type="button" — a bare <button> inside the editor's
 *  <form> submits it, which in the prototype reloaded the page. */
export function btn(className, content, data) {
  const b = el('button', className, content);
  b.type = 'button';
  if (data) Object.assign(b.dataset, data);
  return b;
}

/** Replace a node's children in one go. */
export function fill(node, ...children) {
  node.replaceChildren();
  for (const child of children.flat()) {
    if (child == null || child === false || child === '') continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}
