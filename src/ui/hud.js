/**
 * On-screen tool buttons. Milestone 2: the food tool.
 * (Top bar, shop and other navigation arrive in later milestones.)
 */
import { ICONS } from './icons.js';

export class Hud {
  constructor(game) {
    this.game = game;
    this.tools = document.createElement('div');
    this.tools.className = 'tools';
    this.tools.innerHTML = `
      <button class="tool-btn" data-tool="feed" aria-pressed="false" aria-label="Food">
        <span class="tool-icon">${ICONS.food}</span>
        <span class="tool-label">Food</span>
      </button>`;
    document.body.appendChild(this.tools);
    this.tools.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.feedBtn = this.tools.querySelector('[data-tool="feed"]');
    this.feedBtn.addEventListener('click', () => {
      game.setTool(game.tool === 'feed' ? null : 'feed');
    });
  }

  syncTool(tool) {
    const on = tool === 'feed';
    this.feedBtn.classList.toggle('active', on);
    this.feedBtn.setAttribute('aria-pressed', String(on));
    document.body.classList.toggle('feeding', on);
  }
}
