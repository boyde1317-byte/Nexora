import { runWithFallback } from './fallback.js';
import { collectMenuData } from './collector.js';
import { mediaManager } from '../media/mediaManager.js';
import primeMenu from './types/primeMenu.js';

// One menu: prime (formerly menu 9), shown by .menu.
export const showMenu = async (sock, m) => {
  const menuData = await collectMenuData(sock, m);
  await runWithFallback(primeMenu.renderer, { sock, m, menuData });
  await mediaManager.sendMenuAudio(sock, m.from);
};

export { collectMenuData, runWithFallback };
export default showMenu;
