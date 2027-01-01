/** What Bella can bring home from her trips, for the shelf on her Fishdex page. `id` names the drawing in render/souvenirArt.js. */
export const SOUVENIRS = [
  { id: 'ball', name: 'Tennis ball', desc: 'Found at Wimbledon. Nobody saw her take it.' },
  { id: 'cap', name: 'Sailor\'s cap', desc: 'The captain said she looked better in it.' },
  { id: 'bone', name: 'Dinosaur bone', desc: 'The museum has asked for it back twice.' },
  { id: 'moon', name: 'Postcard from the moon', desc: '"Very quiet here. No squirrels. Love, Bella."' },
  { id: 'bottle', name: 'Message in a bottle', desc: 'It says: "Please send snacks."' },
  { id: 'medal', name: 'Gold medal', desc: 'First place in the doggy paddle.' },
  { id: 'kite', name: 'Lost kite', desc: 'She followed it for three hours.' },
  { id: 'globe', name: 'Snow globe', desc: 'Shake it and it snows on a tiny pier.' },
  { id: 'duck', name: 'Rubber duck', desc: 'Her new best friend. It doesn\'t say much.' },
  { id: 'shades', name: 'Sunglasses', desc: 'For very important naps.' },
  { id: 'teapot', name: 'Old teapot', desc: 'From a shipwreck. Still smells of tea.' },
  { id: 'star', name: 'Fallen star', desc: 'She made a wish. It was about biscuits.' },
];
export const SOUVENIR_BY_ID = Object.fromEntries(SOUVENIRS.map((s) => [s.id, s]));
