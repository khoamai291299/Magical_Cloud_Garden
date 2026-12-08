// Cầu nối giữa cảnh Phaser và giao diện HTML (tránh import vòng)
export interface UIApi {
  openSeeds(target?: { fi: number; pi: number }): void;
  potTip(fi: number, pi: number, sx: number, sy: number): void;
  hideTip(): void;
  unlockDialog(fi: number): void;
  toast(msg: string, kind?: 'ok' | 'warn' | 'info'): void;
  anchor(name: 'kho' | 'coins' | 'xp' | 'gems'): { x: number; y: number };
  setTool(cropId: string | null): void;
  bump(name: 'kho' | 'coins' | 'xp' | 'gems'): void;
  hintDone(step: string): void;
  openShop(tab?: 'seeds' | 'pots' | 'decor' | 'tools'): void;
  openKho(tab?: 'crops' | 'mats' | 'bugs'): void;
  openOrders(): void;
  openGuide(): void;
  openDecorSlot(fi: number, si: number): void;
}
export interface SceneApi {
  refreshAll(): void;
  playUnlock(fi: number): void;
  confetti(): void;
  flyIconToAnchor(tex: string, fromScreen: { x: number; y: number }, to: 'kho' | 'coins' | 'xp' | 'gems', count?: number): void;
  scrollToFloor(fi: number): void;
  plantAt(fi: number, pi: number): void;
  floorNav(dir: number): void;
  potScreen(fi: number, pi: number): { x: number; y: number };
  layout(): void;
  stop(): number;
}

export const bridge = {
  tool: null as string | null,
  ui: null as unknown as UIApi,
  scene: null as unknown as SceneApi,
};
