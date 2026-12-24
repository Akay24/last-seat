import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';

export class GameScene extends Phaser.Scene {
  private state: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private hudText!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];
  private seats: number[] = [0, 1, 2, 3];
  private target: number[] = [2, 0, 3, 1];
  private selected = -1; private level = 1; private score = 0; private moves = 0;
  constructor() { super(SCENES.GAME); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.state = 'PLAYING'; this.level = 1; this.score = 0;
    this.gfx = this.add.graphics();
    this.hudText = this.add.text(20, 18, '', { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '14px', fontStyle: 'bold', color: PALETTE.accentCss }).setResolution(getTextResolution()).setDepth(5);
    const pBtn = this.add.text(this.scale.width - 22, 22, '⏸', { fontSize: '22px', color: '#f8fafc' }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(5);
    pBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.pauseGame(); });
    this.loadLevel();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.state !== 'PLAYING' || (p.x > this.scale.width - 70 && p.y < 70)) return;
      const pts = this.seatPoints();
      for (let i = 0; i < pts.length; i++) {
        if (Phaser.Math.Distance.Between(p.x, p.y, pts[i].x, pts[i].y) < 42) { this.pickSeat(i); break; }
      }
    });
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Escape' || e.code === 'KeyP') this.pauseGame(); };
    window.addEventListener('keydown', onKey); this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    platformAdapter.reportGameStart(); this.expose();
  }
  private loadLevel(): void {
    this.selected = -1; this.moves = 0;
    const layouts = [[1, 3, 0, 2], [2, 0, 3, 1], [3, 2, 1, 0], [0, 3, 2, 1]];
    this.seats = [0, 1, 2, 3];
    this.target = layouts[(this.level - 1) % layouts.length];
    this.labels.forEach((t) => t.destroy());
    this.labels = this.seats.map(() => this.add.text(0, 0, '', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '22px', fontStyle: 'bold', color: '#f8fafc' }).setOrigin(0.5).setResolution(getTextResolution()).setDepth(4));
    this.render();
  }
  private seatPoints() {
    const cx = this.scale.width / 2; const cy = this.scale.height / 2 + 12; const r = 115;
    return [0, 1, 2, 3].map((i) => ({ x: cx + Math.cos(i * Math.PI / 2 - Math.PI / 2) * r, y: cy + Math.sin(i * Math.PI / 2 - Math.PI / 2) * r }));
  }
  private pickSeat(i: number): void {
    audioManager.unlock(); audioManager.playClick();
    if (this.selected < 0) { this.selected = i; this.render(); return; }
    if (this.selected === i) { this.selected = -1; this.render(); return; }
    [this.seats[this.selected], this.seats[i]] = [this.seats[i], this.seats[this.selected]];
    this.selected = -1; this.moves += 1;
    const ok = this.seats.every((v, idx) => v === this.target[idx]);
    if (ok) {
      this.score += Math.max(60, 200 - this.moves * 15); this.level += 1;
      if (this.level > 4) {
        this.state = 'GAME_OVER';
        const isNewBest = saveManager.recordRun(this.score, this.score, 0);
        platformAdapter.reportScore(this.score);
        this.scene.launch(SCENES.GAME_OVER, { score: this.score, bestScore: saveManager.getBestScore(), isNewBest, label: 'ALL TABLES SEATED!' });
      } else this.time.delayedCall(260, () => this.loadLevel());
    }
    this.render(); this.expose();
  }
  public pauseGame(): void { if (this.state !== 'PLAYING') return; this.state = 'PAUSED'; this.scene.pause(); this.scene.launch(SCENES.PAUSE); this.expose(); }
  public resumeFromPause(): void { if (this.state !== 'PAUSED') return; this.state = 'PLAYING'; this.scene.resume(); this.expose(); }
  private render(): void {
    const { width, height } = this.scale; const cx = width / 2; const cy = height / 2 + 12;
    const g = this.gfx; g.clear(); 
    g.fillStyle(PALETTE.panel, 1).fillCircle(cx, cy, 68).lineStyle(3, PALETTE.accent, 0.5).strokeCircle(cx, cy, 68);
    const pts = this.seatPoints(); const names = ['A', 'B', 'C', 'D'];
    pts.forEach((pt, i) => {
      const right = this.seats[i] === this.target[i];
      g.fillStyle(i === this.selected ? PALETTE.accent : right ? 0x065f46 : 0x3f1d2b, 1).fillCircle(pt.x, pt.y, 34);
      g.lineStyle(3, right ? 0x34d399 : PALETTE.accentLight, 0.9).strokeCircle(pt.x, pt.y, 34);
      this.labels[i].setPosition(pt.x, pt.y).setText(names[this.seats[i]]);
    });
    const targetStr = this.target.map((v, i) => `${['N', 'E', 'S', 'W'][i]}:${names[v]}`).join('  ');
    this.hudText.setText(`TABLE ${this.level}/4 · TARGET  ${targetStr} · SCORE ${formatScore(this.score)}`);
  }
  private expose(): void { (window as unknown as Record<string, unknown>).__LAST_SEAT__ = { state: this.state, score: this.score, level: this.level }; }
}

