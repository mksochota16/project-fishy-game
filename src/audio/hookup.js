/**
 * Connect game events to sound effects, and settings to the mixer.
 */
export function hookUpSound(game, sound) {
  const ev = game.events;
  const play = (name) => () => sound.play(name);
  const sync = () => {
    const s = game.state?.settings;
    if (s) sound.setEnabled({ sfx: s.sound, music: s.music });
  };
  ev.on('state:loaded', sync);
  ev.on('settings:changed', sync);
  sync();

  ev.on('food:dropped', play('plop'));
  ev.on('fish:ate', play('eat'));
  ev.on('fish:boosted', play('eat'));
  ev.on('treasure:collected', (t, quiet) => quiet || sound.play(t.kind === 'coin' ? 'coin' : t.kind === 'pearl' ? 'pearl' : 'item'));
  ev.on('fish:bought', () => { sound.play('buy'); setTimeout(() => sound.play('splash'), 250); });
  for (const e of ['decor:bought', 'upgrade:bought', 'theme:bought', 'food:bought']) ev.on(e, play('buy'));
  ev.on('fish:sold', play('coin'));
  ev.on('item:sold', (kind, n, coins, quiet) => quiet || sound.play('coin'));
  ev.on('order:done', play('goal'));
  ev.on('level:up', play('levelup'));
  ev.on('egg:hatched', play('hatch'));
  ev.on('fish:bred', play('love'));
  ev.on('achievement:claimed', play('goal'));
  ev.on('decor:moved', play('tick'));
  ev.on('fish:died', play('sad'));
  ev.on('fish:eaten', play('sad'));
  ev.on('fish:starving', play('warn'));
  ev.on('fish:selected', play('tick'));
  ev.on('minigame:tick', play('tick'));
  ev.on('glass:rub', play('squeak'));
  ev.on('glass:clean', play('goal'));
  ev.on('minigame:point', play('coin'));
  ev.on('minigame:pop', play('plop'));
  ev.on('minigame:splash', play('splash'));
  ev.on('minigame:note', (i) => sound.play(`note${i}`));
  ev.on('minigame:beat', (n) => sound.play(n % 4 === 1 ? 'beatStrong' : 'beat'));
  ev.on('minigame:started', (id) => sound.pauseMusic(!!game.minigames.games.get(id)?.ownBeat));
  ev.on('minigame:ended', () => sound.pauseMusic(false));
  ev.on('minigame:finished', play('goal'));
  ev.on('fish:petted', (f, by) => { if (!by && f?.speciesId !== 'bella') sound.play('love'); });
  ev.on('bella:woof', play('woof'));
  ev.on('minigame:bonk', play('warn'));
  ev.on('trick:learned', play('levelup'));
  ev.on('helper:bought', play('buy'));
  ev.on('helper:bubbles', play('plop'));
  ev.on('helper:alarm', play('tick'));
  ev.on('fish:ill', play('warn'));
  ev.on('fish:cured', play('love'));
  ev.on('medicine:bought', play('buy'));
  ev.on('fish:trick', play('splash'));

  // a soft click for every on-screen button
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('button')) sound.play('click');
  }, true);
}
