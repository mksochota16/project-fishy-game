/** The six pirate trophies on the shelf of the pirate market, won in duels. Saved as state.loot = [ids]. */
export const LOOT = [
  { id: 'hat', name: "Admiral's hat" }, { id: 'scope', name: 'Brass spyglass' }, { id: 'compass', name: 'Crooked compass' },
  { id: 'anchor', name: 'Golden anchor' }, { id: 'bottle', name: 'Ship in a bottle' }, { id: 'skull', name: 'Jolly flag' },
];
export const normalizeLoot = (v) => (Array.isArray(v) ? LOOT.map((x) => x.id).filter((id) => v.includes(id)) : []);
