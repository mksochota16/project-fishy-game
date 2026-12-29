/**
 * Play panel tabs: Daily tasks and Contests (with the show animation).
 */
import { ICONS } from './icons.js';
import { priceHtml } from './shopTabs.js';
import { drawPortrait } from './portrait.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { taskText, taskDone, ALL_DONE_BONUS } from '../sim/daily.js';
import { CONTESTS, TIERS, contestRecord, cannotEnter, cooldownLeft, firstPrize } from '../sim/contests.js';
import { formatDuration } from '../sim/fish.js';

// ---------- daily ----------

export function renderDaily(el, game) {
  const st = game.state;
  game.daily.ensure(false);
  const d = st.daily;
  const intro = document.createElement('p');
  intro.className = 'play-intro';
  intro.textContent = 'Three little goals for today. New ones arrive at midnight, and nothing is lost if you skip a day.';
  el.appendChild(intro);
  const ul = document.createElement('ul');
  ul.className = 'daily-list';
  d.tasks.forEach((t, i) => {
    const li = document.createElement('li');
    const done = taskDone(t);
    li.className = `daily-task${t.claimed ? ' claimed' : done ? ' done' : ''}`;
    li.innerHTML = `<div class="dt-main"><b class="dt-text"></b>
        <div class="dt-bar"><i style="width:${(t.have / t.n) * 100}%"></i></div>
        <span class="dt-count">${t.have} / ${t.n}</span></div>
      <div class="dt-reward">${priceHtml({ coins: t.coins, pearls: t.pearls })}<small>+${t.xp} XP</small></div>
      <button class="btn btn-small ${done && !t.claimed ? 'btn-primary' : 'btn-ghost'} dt-claim"></button>`;
    li.querySelector('.dt-text').textContent = taskText(t, game);
    const b = li.querySelector('.dt-claim');
    b.textContent = t.claimed ? 'Claimed' : done ? 'Claim' : 'In progress';
    b.disabled = t.claimed || !done;
    b.addEventListener('click', () => { if (game.daily.claim(i)) game.play.render(); });
    ul.appendChild(li);
  });
  el.appendChild(ul);
  const bonus = document.createElement('p');
  bonus.className = 'note daily-bonus';
  bonus.innerHTML = d.bonus ? `${ICONS.star} Today's bonus collected. See you tomorrow!` : `Finish all three for a bonus of ${priceHtml(ALL_DONE_BONUS)}.`;
  el.appendChild(bonus);
}

export const dailyKey = (st) => JSON.stringify(st.daily?.tasks?.map((t) => [t.have, t.claimed]) || []);

// ---------- contests ----------

export function renderContests(el, game) {
  const st = game.state;
  const intro = document.createElement('p');
  intro.className = 'play-intro';
  intro.textContent = 'Enter a grown-up fish. Win first place to earn a trophy and move up a tier. One entry per contest every 30 minutes.';
  el.appendChild(intro);
  for (const c of CONTESTS) {
    const card = document.createElement('section');
    const locked = st.player.level < c.level;
    const rec = contestRecord(st, c.id);
    const tier = TIERS[rec.tier];
    const wait = cooldownLeft(st, c.id);
    card.className = `contest-card${locked ? ' locked' : ''}`;
    card.innerHTML = `<div class="cc-head">
        <span class="cc-icon">${ICONS.trophy}</span>
        <div><h3></h3><p class="cc-blurb"></p></div>
        <span class="cc-tier" style="background:${tier.color}">${tier.name}</span>
      </div>
      <div class="cc-trophies"></div>
      <div class="cc-body"></div>`;
    card.querySelector('h3').textContent = c.name;
    card.querySelector('.cc-blurb').textContent = c.blurb;
    card.querySelector('.cc-trophies').innerHTML = TIERS.map((t) => `<span class="cc-trophy${rec.trophies.includes(t.id) ? ' won' : ''}" style="--tc:${t.color}" title="${t.name}${rec.trophies.includes(t.id) ? ' (won)' : ''}">${ICONS.trophy}</span>`).join('') +
      `<small>${rec.wins} win${rec.wins === 1 ? '' : 's'}</small>`;
    const body = card.querySelector('.cc-body');
    if (locked) body.innerHTML = `<span class="lock-note">${ICONS.lock} Unlocks at level ${c.level}</span>`;
    else if (wait > 0) body.innerHTML = `<span class="note">Next entry in ${formatDuration(wait / 1000)}.</span>`;
    else {
      const repeat = rec.trophies.includes(tier.id);
      const prizeText = repeat ? `Repeat prize ${priceHtml(firstPrize(tier, true))} (trophy already won)` : `First prize ${priceHtml(tier.prize)} + ${tier.name.toLowerCase()} trophy`;
      body.innerHTML = `<div class="cc-prize"><span>Entry ${priceHtml(tier.fee)}</span><span>${prizeText}</span></div><div class="cc-pick"></div>`;
      const pick = body.querySelector('.cc-pick');
      const adults = st.fish.filter((f) => f.growth >= 1);
      if (!adults.length) pick.innerHTML = '<span class="note">You need a grown-up fish to enter.</span>';
      const afford = st.player.coins >= (tier.fee.coins || 0) && st.player.pearls >= (tier.fee.pearls || 0);
      for (const f of adults.sort((a, b) => c.score(b) - c.score(a)).slice(0, 8)) {
        const why = cannotEnter(st, c, f);
        const b = document.createElement('button');
        b.className = 'cc-fish';
        b.disabled = !!why || !afford;
        b.innerHTML = `<canvas width="90" height="58"></canvas><b></b><small></small>`;
        b.querySelector('b').textContent = f.name;
        b.querySelector('small').textContent = why || (afford ? `Score about ${Math.round(c.score(f))}` : 'Not enough coins');
        drawPortrait(b.querySelector('canvas'), SPECIES_BY_ID[f.speciesId], { morph: f.morph || 0, shiny: !!f.shiny, fish: f });
        b.addEventListener('click', () => {
          const res = game.contests.enter(c.id, f);
          if (res) { game.play.close(); showContest(game, res); }
        });
        pick.appendChild(b);
      }
      const help = document.createElement('small');
      help.className = 'note';
      help.textContent = `To beat the ${tier.name} rivals you need a score of about ${tier.target}.`;
      body.appendChild(help);
    }
    el.appendChild(card);
  }
}

export const contestsKey = (st) => JSON.stringify([st.contests, Math.floor(Date.now() / 60000)]);

/** The show: a short animated race or judging, then the results. */
export function showContest(game, res) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay contest-overlay';
  overlay.innerHTML = `<div class="dialog contest-stage" role="dialog" aria-modal="true">
    <h2></h2><canvas class="cs-canvas" width="640" height="300"></canvas>
    <div class="cs-result" hidden></div>
    <div class="dialog-actions"><button class="btn btn-primary cs-done" hidden>Collect</button></div></div>`;
  overlay.querySelector('h2').textContent = `${res.contest.name}: ${res.tier.name}`;
  overlay.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(overlay);
  setTimeout(() => overlay.classList.add('in'), 20);
  const canvas = overlay.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  // portraits of every contestant, in entry order (you first)
  const lineup = [res.all.find((x) => x.you), ...res.all.filter((x) => !x.you)];
  const pics = lineup.map((x) => {
    const c = document.createElement('canvas');
    c.width = 150; c.height = 96;
    drawPortrait(c, SPECIES_BY_ID[x.speciesId], { morph: x.morph, shiny: x.shiny, fish: x.you ? x : null });
    return c;
  });
  const maxScore = Math.max(...res.all.map((x) => x.score));
  const t0 = performance.now();
  const DUR = res.contest.id === 'speed' ? 5.5 : 5;
  let raf = 0, finished = false;
  const frame = (now) => {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, 640, 300);
    const g = ctx.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, '#9fe6f5'); g.addColorStop(1, '#43aec6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 300);
    if (res.contest.id === 'speed') drawRace(ctx, t, DUR, lineup, pics, maxScore);
    else drawShow(ctx, t, DUR, lineup, pics, res.contest.id);
    if (t < DUR + 0.6) raf = requestAnimationFrame(frame);
    else if (!finished) { finished = true; showResult(); }
  };
  raf = requestAnimationFrame(frame);
  game.events.emit('contest:show', res.contest.id);

  const showResult = () => {
    const box = overlay.querySelector('.cs-result');
    const placeWord = ['', 'First place!', 'Second place', 'Third place', 'Fourth place'][res.place];
    const p = res.prize;
    const bits = [];
    if (p.coins || p.pearls) bits.push(`You won ${priceHtml({ coins: p.coins, pearls: p.pearls })}${p.trophy ? ` and a ${res.tier.name.toLowerCase()} trophy. It's waiting in Decorate.` : '.'}`);
    if (p.nextTier) bits.push(`${res.contest.name} ${p.nextTier} tier unlocked!`);
    box.innerHTML = `<h3 class="cs-place place-${res.place}"></h3><ol class="cs-board"></ol><p class="cs-prize"></p>`;
    box.querySelector('.cs-place').textContent = `${res.fish.name}: ${placeWord}`;
    box.querySelector('.cs-board').innerHTML = res.all.map((x) => `<li class="${x.you ? 'you' : ''}"><span></span><b>${Math.round(x.score)}</b></li>`).join('');
    box.querySelectorAll('.cs-board span').forEach((s, i) => { const x = res.all[i]; s.textContent = `${x.name} (${SPECIES_BY_ID[x.speciesId].name})`; });
    box.querySelector('.cs-prize').innerHTML = bits.length ? bits.join(' ') : `No prize this time, but ${res.fish.name} had a great day out. Try again in 30 minutes!`;
    box.hidden = false;
    const done = overlay.querySelector('.cs-done');
    done.hidden = false;
    done.focus();
    game.events.emit(res.place === 1 ? 'contest:won' : 'contest:lost', res);
  };
  overlay.querySelector('.cs-done').addEventListener('click', () => {
    cancelAnimationFrame(raf);
    overlay.classList.remove('in');
    setTimeout(() => overlay.remove(), 200);
  });
}

function drawRace(ctx, t, dur, lineup, pics, maxScore) {
  const lanes = lineup.length, laneH = 240 / lanes;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < lanes; i++) ctx.fillRect(0, 40 + i * laneH + laneH - 2, 640, 2);
  // finish line
  for (let k = 0; k < 20; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#1d2b3a'; ctx.fillRect(576, 40 + k * 12, 8, 12); }
  ctx.fillStyle = '#0e6f8c'; ctx.font = '900 16px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(t < 0.8 ? 'Ready…' : t < 1.2 ? 'Go!' : '', 20, 28);
  lineup.forEach((x, i) => {
    const k = Math.max(0, Math.min(1, (t - 1) / (dur - 1.2)));
    // everyone surges a bit differently, but finishing order follows the score
    const speed = x.score / maxScore;
    const wobble = Math.sin(t * 3 + i * 1.7) * 0.03 * (1 - k);
    const prog = Math.min(1, Math.pow(k, 1.1) * (0.7 + 0.3 * speed) / (0.7 + 0.3) + wobble);
    const px = 20 + prog * 540 * (0.86 + 0.14 * speed);
    const y = 40 + i * laneH + laneH / 2;
    ctx.drawImage(pics[i], px - 10, y - laneH * 0.45, laneH * 1.4, laneH * 0.9);
    ctx.fillStyle = x.you ? '#ff8f3c' : 'rgba(255,255,255,0.9)';
    ctx.font = `${x.you ? 900 : 700} 12px ui-rounded, system-ui, sans-serif`;
    ctx.fillText(x.you ? `${x.name} (you)` : x.name, 6, y - laneH * 0.32);
  });
}

function drawShow(ctx, t, dur, lineup, pics, kind) {
  const n = lineup.length, slot = 640 / n;
  // stage
  ctx.fillStyle = '#e8c486'; ctx.fillRect(0, 250, 640, 50);
  lineup.forEach((x, i) => {
    const cx = slot * i + slot / 2;
    const appear = Math.max(0, Math.min(1, (t - i * 0.5) / 0.5));
    if (!appear) return;
    ctx.globalAlpha = appear;
    const hop = kind === 'tricks' ? Math.abs(Math.sin(t * 3 + i)) * 26 * (t < dur - 1.4 ? 1 : 0) : Math.sin(t * 2 + i) * 4;
    ctx.save();
    ctx.translate(cx, 170 - hop);
    if (kind === 'tricks' && t > i * 0.5 + 0.6 && t < dur - 1.4) ctx.rotate(Math.sin(t * 2.4 + i) * 0.5);
    ctx.drawImage(pics[i], -70, -45, 140, 90);
    ctx.restore();
    // podium
    ctx.fillStyle = x.you ? '#ff8f3c' : '#5fb0ea';
    ctx.fillRect(cx - 50, 236, 100, 16);
    ctx.fillStyle = '#fff'; ctx.font = `${x.you ? 900 : 700} 13px ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(x.you ? `${x.name} (you)` : x.name, cx, 270);
    // judges' card
    if (t > dur - 1.6) {
      const k = Math.min(1, (t - (dur - 1.6)) / 0.4);
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 28, 40 - (1 - k) * 30, 56, 38);
      ctx.fillStyle = '#0e6f8c'; ctx.font = '900 22px ui-rounded, system-ui, sans-serif';
      ctx.fillText(String(Math.round(x.score)), cx, 68 - (1 - k) * 30);
    }
    ctx.globalAlpha = 1;
  });
}
