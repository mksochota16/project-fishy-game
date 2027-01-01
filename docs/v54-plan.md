# Version 54: Bella is always perfect

## Context
Bella had ordinary stats (speed 40, agility 65, stamina 87) and no star value, because she has no genes. The user wants her to always have full stats and be a perfect 100% fish, including Bellas that players already have.

## How it works
- **Stats:** always 100, whatever her age, mood or friendship.
- **Star value:** always 4 stars, 100%, 15 out of 15 in all three.
- **Existing Bellas** are perfect too: it comes from her species, so saves don't change.
- **Boost** is hidden for her and stat foods are refused, because nothing goes above 100.
- **Unchanged:** how she swims in the tank, 100 coins per pet, not sold, bred or counted in the family records.

## Changes
- `src/data/species.js`: `perfect: true`. `src/data/stats.js` and `src/data/stars.js` follow it.
- `src/sim/tank.js`: `giveStatFood()` refuses her. `src/ui/fishPanel.js`: no Boost, own text in the star value window.
