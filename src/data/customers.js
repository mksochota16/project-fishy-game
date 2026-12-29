/**
 * The eight regulars who order fish (Play → Orders). `taste` says what each one
 * likes to ask for: weights for conditions, see wishesOf in sim/orders.js.
 * `gift` is the decoration they give at five hearts.
 */
export const CUSTOMERS = [
  { id: 'captain', name: 'Captain Barnaby', likes: 'big fish with bold stripes', gift: 'shipWheel', room: ['#c8dcea', '#7a5236'],
    taste: { 'mark:stripes': 5, 'look:size+': 5, 'stat:stamina': 2 },
    ask: ['A ship needs a proper companion on board.', 'My cabin feels empty between voyages.', 'The crew voted. We want a new shipmate!'],
    thanks: ['{name} rules the whole cabin now.', 'The crew salutes {name} every morning.', 'We sailed through a storm and {name} never blinked.'] },
  { id: 'singer', name: 'Madame Coraline', likes: 'long, flowing fins', gift: 'gramophone', room: ['#f3d3e2', '#8a3f63'],
    taste: { 'look:finSize+': 5, 'look:tailSize+': 5, 'mark:back': 2, 'mark:tail': 2 },
    ask: ['My dressing room needs a star.', 'Something elegant, darling, for opening night.', 'I sing better with an audience at home.'],
    thanks: ['{name} dances whenever I rehearse.', 'My audience now comes to see {name}!', '{name} has the grandest entrance of us all.'] },
  { id: 'professor', name: 'Professor Finch', likes: 'exact numbers of stripes', gift: 'brassGlobe', room: ['#dfe6d2', '#5c6b3e'],
    taste: { 'mark:stripes': 6, 'stat:stamina': 3, 'look:eye+': 2 },
    ask: ['I am writing a new book about fish.', 'For science! It has to be exactly right.', 'My notes are missing one very particular fish.'],
    thanks: ['{name} is on page one of my book.', 'I counted again. {name} is still perfect.', 'My students all want to draw {name}.'] },
  { id: 'courier', name: 'Zuri the courier', likes: 'very fast fish', gift: 'mailbox', room: ['#ffe2b8', '#d9682e'],
    taste: { 'stat:speed': 8, 'look:shape+': 3 },
    ask: ['Express request! Signed, sealed and stamped.', 'I need someone who can keep up with me.', 'Three parcels to go, and then my new fish!'],
    thanks: ['{name} beats me to the door every day.', 'We race around the room. {name} always wins.', 'I named my new scooter after {name}!'] },
  { id: 'gardener', name: 'Old Moss', likes: 'round, gentle fish', gift: 'gardenGnome', room: ['#d9efcf', '#4f8a4a'],
    taste: { 'look:shape-': 6, 'mark:belly': 5, 'stat:stamina': 2, 'look:finSize-': 2 },
    ask: ['My garden pond is quiet since the frogs moved.', 'Something friendly for the lily pond.', 'No hurry. Good things grow slowly.'],
    thanks: ['{name} naps under the biggest lily.', 'The roses bloom better since {name} came.', '{name} and I have tea together at four.'] },
  { id: 'kid', name: 'Pip', likes: 'tiny fish with big eyes', gift: 'toyRobot', room: ['#cfe6ff', '#4a7fd0'],
    taste: { 'look:size-': 6, 'look:eye+': 6, 'look:light+': 2 },
    ask: ['Mum said yes! Mum said YES!', 'I saved all my pocket money for this!', 'I already know what I will call it. It is a secret.'],
    thanks: ['{name} is my best friend and that is official.', 'I showed {name} my rocket and it was impressed.', 'I read {name} a story every night.'] },
  { id: 'star', name: 'Stella Nightingale', likes: 'dark colours and a coloured back', gift: 'telescope', room: ['#4a4f86', '#2a2c56'],
    taste: { 'look:light-': 5, 'mark:back': 5, 'mark:tail': 3, 'look:eye-': 1 },
    ask: ['The evenings are long up on my hill.', 'My observatory needs a quiet night watcher.', 'I am looking for a fish like a small comet.'],
    thanks: ['{name} watches the stars with me.', 'I named a new star after {name}.', 'On clear nights {name} stays awake too.'] },
  { id: 'acrobat', name: 'Tumble the acrobat', likes: 'nimble fish', gift: 'circusTent', room: ['#ffd6cf', '#d8433f'],
    taste: { 'stat:agility': 8, 'look:tailSize+': 2, 'mark:tail': 3 },
    ask: ['My circus is missing a fish who can loop the loop.', 'Bendy, twisty, quick! Who have you got?', 'The show starts soon and I need a partner.'],
    thanks: ['{name} got more applause than me!', '{name} jumped through three hoops on Sunday.', 'The posters now say: starring {name}.'] },
];
export const CUSTOMER_BY_ID = Object.fromEntries(CUSTOMERS.map((c) => [c.id, c]));

/** Points needed for one to five hearts. */
export const HEARTS = [2, 5, 9, 14, 20];
export const heartsOf = (points = 0) => HEARTS.filter((p) => points >= p).length;
