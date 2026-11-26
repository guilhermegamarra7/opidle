const bloqueia = (e) => e.preventDefault();
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false, capture: true });
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0', 'Add', 'Subtract'].includes(e.key)) e.preventDefault();
}, { capture: true });
for (const g of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(g, bloqueia, { passive: false });
addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('dblclick', (e) => { if (e.ctrlKey) e.preventDefault(); });
