import assert from 'node:assert/strict';
import { ScoundrelGame } from './js/game.js';
import { createDungeon, makeCard, SUITS } from './js/deck.js';

function setRoom(game, cards) {
  game.room = cards;
  game.dungeon = [
    makeCard(SUITS.CLUBS, '10'),
    makeCard(SUITS.SPADES, '10'),
    makeCard(SUITS.CLUBS, '9'),
    makeCard(SUITS.SPADES, '8'),
    makeCard(SUITS.CLUBS, '7'),
    makeCard(SUITS.SPADES, '6')
  ];
  game.status = 'playing';
  game.health = 100;
  game.startingHealth = 100;
  game.cardsPlayedThisTurn = 0;
  game.potionUsedThisTurn = false;
  game.previousTurnWasAvoided = false;
  game.score = null;
}

// All'avvio la Stanza può essere evitata.
let g = new ScoundrelGame();
assert.equal(g.canAvoid, true);

// Dopo un evitamento, la Stanza immediatamente successiva non può essere evitata.
assert.equal(g.avoidRoom(), true);
assert.equal(g.previousTurnWasAvoided, true);
assert.equal(g.canAvoid, false);
assert.equal(g.avoidRoom().ok, false);

// Un turno normale riabilita l'evitamento per il turno successivo.
g = new ScoundrelGame();
setRoom(g, [
  makeCard(SUITS.CLUBS, '2'),
  makeCard(SUITS.CLUBS, '3'),
  makeCard(SUITS.CLUBS, '4'),
  makeCard(SUITS.CLUBS, '5')
]);
for (let i = 0; i < 3; i += 1) {
  assert.equal(g.playCard(g.room[0].id, 'barehanded'), true);
}
assert.equal(g.cardsPlayedThisTurn, 0);
assert.equal(g.previousTurnWasAvoided, false);
assert.equal(g.canAvoid, true);

// L'evitamento non è disponibile dopo aver iniziato ad affrontare la Stanza.
g = new ScoundrelGame();
setRoom(g, [
  makeCard(SUITS.CLUBS, '2'),
  makeCard(SUITS.CLUBS, '3'),
  makeCard(SUITS.CLUBS, '4'),
  makeCard(SUITS.CLUBS, '5')
]);
assert.equal(g.playCard(g.room[0].id, 'barehanded'), true);
assert.equal(g.canAvoid, false);
assert.equal(g.avoidRoom().ok, false);

// Dopo aver completato il turno, l'evitamento torna disponibile.
g.playCard(g.room[0].id, 'barehanded');
g.playCard(g.room[0].id, 'barehanded');
assert.equal(g.canAvoid, true);

// Sequenza: evita -> turno successivo non evitabile -> gioca normalmente -> nuovamente evitabile.
g = new ScoundrelGame();
g.health = 100;
g.startingHealth = 100;
assert.equal(g.avoidRoom(), true);
assert.equal(g.canAvoid, false);
for (let i = 0; i < 3; i += 1) {
  assert.equal(g.playCard(g.room[0].id, 'barehanded'), true);
}
assert.equal(g.status, 'playing');
assert.equal(g.previousTurnWasAvoided, false);
assert.equal(g.canAvoid, true);


// Un'arma può essere riutilizzata solo contro un mostro di valore strettamente inferiore.
g = new ScoundrelGame();
g.weapon = {
  card: makeCard(SUITS.DIAMONDS, '10'),
  monsters: [],
  lastMonsterValue: 10
};
assert.equal(g.canUseWeapon(makeCard(SUITS.CLUBS, '9')), true);
assert.equal(g.canUseWeapon(makeCard(SUITS.CLUBS, '10')), false);
assert.equal(g.canUseWeapon(makeCard(SUITS.CLUBS, '11')), false);

// Il Dungeon deve contenere esattamente 44 carte: 13 Fiori, 13 Picche,
// 9 Quadri e 9 Cuori (2–10).
const deck = createDungeon();
assert.equal(deck.length, 44);
assert.equal(deck.filter(c => c.suit === SUITS.CLUBS).length, 13);
assert.equal(deck.filter(c => c.suit === SUITS.SPADES).length, 13);
assert.equal(deck.filter(c => c.suit === SUITS.DIAMONDS).length, 9);
assert.equal(deck.filter(c => c.suit === SUITS.HEARTS).length, 9);
assert.deepEqual(
  deck.filter(c => c.suit === SUITS.HEARTS).map(c => c.rank).sort(),
  ['10','2','3','4','5','6','7','8','9']
);

// ---- Test aggiunti in 1.3.1 ----
const C = (suit, rank) => makeCard(suit, rank);
function fresh(room, { health = 20, max = 20, dungeon = null } = {}) {
  const x = new ScoundrelGame();
  x.room = room;
  if (dungeon) x.dungeon = dungeon;
  x.health = health; x.startingHealth = max;
  x.weapon = null; x.cardsPlayedThisTurn = 0; x.potionUsedThisTurn = false;
  x.previousTurnWasAvoided = false; x.status = 'playing'; x.score = null;
  return x;
}
const filler = () => [C(SUITS.CLUBS, '10'), C(SUITS.SPADES, '10'), C(SUITS.CLUBS, '9'), C(SUITS.SPADES, '8'), C(SUITS.CLUBS, '7'), C(SUITS.SPADES, '6')];

// Danno a mani nude
g = fresh([C(SUITS.CLUBS, '7'), C(SUITS.HEARTS, '2'), C(SUITS.HEARTS, '3'), C(SUITS.DIAMONDS, '4')], { dungeon: filler() });
g.playCard('7-clubs', 'barehanded');
assert.equal(g.health, 13);

// Danno con arma: valore mostro - valore arma; mai negativo
g = fresh([C(SUITS.DIAMONDS, '5'), C(SUITS.CLUBS, '8'), C(SUITS.SPADES, '3'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('5-diamonds');
g.playCard('8-clubs', 'weapon');
assert.equal(g.health, 17);
assert.equal(g.weapon.lastMonsterValue, 8);
g.playCard('3-spades', 'weapon');
assert.equal(g.health, 17); // 3 - 5 -> 0 danni

// L'arma non è utilizzabile contro un mostro >= all'ultimo sconfitto e il metodo 'weapon' viene rifiutato
g = fresh([C(SUITS.DIAMONDS, '5'), C(SUITS.CLUBS, '6'), C(SUITS.SPADES, '6'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('5-diamonds'); g.playCard('6-clubs', 'weapon');
assert.equal(g.playCard('6-spades', 'weapon').ok, false);
assert.equal(g.room.some(c => c.id === '6-spades'), true);

// Pozione: tetto a 20; la seconda pozione nello stesso turno non ha effetto
g = fresh([C(SUITS.HEARTS, '9'), C(SUITS.HEARTS, '5'), C(SUITS.CLUBS, '2'), C(SUITS.CLUBS, '3')], { health: 14, dungeon: filler() });
g.playCard('9-hearts');
assert.equal(g.health, 20);
g.health = 10;
g.playCard('5-hearts');
assert.equal(g.health, 10);

// Sostituzione arma: l'arma precedente e i suoi mostri vanno negli scarti
g = fresh([C(SUITS.DIAMONDS, '3'), C(SUITS.CLUBS, '4'), C(SUITS.DIAMONDS, '6'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('3-diamonds'); g.playCard('4-clubs', 'weapon'); g.playCard('6-diamonds');
assert.equal(g.weapon.card.id, '6-diamonds');
assert.equal(g.weapon.lastMonsterValue, null);
assert.deepEqual(g.discard.map(c => c.id).sort(), ['3-diamonds', '4-clubs']);

// Morte: punteggio negativo = somma dei mostri rimasti nel Dungeon
g = fresh([C(SUITS.CLUBS, '10'), C(SUITS.HEARTS, '2'), C(SUITS.HEARTS, '3'), C(SUITS.HEARTS, '4')], { health: 5, dungeon: [C(SUITS.CLUBS, '2'), C(SUITS.HEARTS, '5'), C(SUITS.SPADES, '7')] });
g.playCard('10-clubs', 'barehanded');
assert.equal(g.status, 'lost');
assert.equal(g.score, -9);
assert.equal(g.playCard('2-hearts').ok, false); // partita finita

// Vittoria: punteggio = Salute finale; con Salute 20 e ultima carta pozione si somma la pozione
g = fresh([C(SUITS.HEARTS, '6')], { health: 20, dungeon: [] });
g.playCard('6-hearts');
assert.equal(g.status, 'won');
assert.equal(g.score, 26);
g = fresh([C(SUITS.CLUBS, '6')], { health: 12, dungeon: [] });
g.playCard('6-clubs', 'barehanded');
assert.equal(g.status, 'won');
assert.equal(g.score, 6);

// La morte prevale sulla vittoria se l'ultima carta uccide
g = fresh([C(SUITS.CLUBS, '6')], { health: 6, dungeon: [] });
g.playCard('6-clubs', 'barehanded');
assert.equal(g.status, 'lost');

// Messaggi: l'esito della terza carta e dell'evitamento non vengono persi
g = fresh([C(SUITS.CLUBS, '2'), C(SUITS.CLUBS, '3'), C(SUITS.CLUBS, '4'), C(SUITS.CLUBS, '5')], { dungeon: filler() });
g.playCard('2-clubs', 'barehanded'); g.playCard('3-clubs', 'barehanded'); g.playCard('4-clubs', 'barehanded');
assert.match(g.message, /Mostro 4♣ affrontato a mani nude/);
assert.match(g.message, /Scegli/);
g = new ScoundrelGame();
g.avoidRoom();
assert.match(g.message, /Stanza evitata/);

// Stanza finale con meno di 4 carte: nessun evitamento, la partita si chiude dopo l'ultima carta
g = fresh([C(SUITS.CLUBS, '2'), C(SUITS.CLUBS, '3'), C(SUITS.CLUBS, '4'), C(SUITS.CLUBS, '5')], { dungeon: [] });
g.playCard('2-clubs', 'barehanded'); g.playCard('3-clubs', 'barehanded'); g.playCard('4-clubs', 'barehanded');
assert.equal(g.status, 'playing');
assert.equal(g.room.length, 1);
assert.equal(g.canAvoid, false);
g.playCard('5-clubs', 'barehanded');
assert.equal(g.status, 'won');

// Determinismo con rng iniettato (anche per i messaggi di morte)
const seq = () => { let i = 0; return () => ((i++ * 0.37) % 1); };
const a = new ScoundrelGame({ rng: seq() }), b = new ScoundrelGame({ rng: seq() });
assert.deepEqual(a.room.map(c => c.id), b.room.map(c => c.id));

// ---- Esempi del regolamento originale (Gage e Bieg, v1.0, 2011) ----
// Arma 5 contro un 3: nessun danno. Arma 5 contro un Fante (11): 6 danni.
g = fresh([C(SUITS.DIAMONDS, '5'), C(SUITS.CLUBS, '3'), C(SUITS.SPADES, 'J'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('5-diamonds'); g.playCard('3-clubs', 'weapon');
assert.equal(g.health, 20);
g = fresh([C(SUITS.DIAMONDS, '5'), C(SUITS.SPADES, 'J'), C(SUITS.CLUBS, '3'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('5-diamonds'); g.playCard('J-spades', 'weapon');
assert.equal(g.health, 14);

// Arma 5 che ha ucciso una Donna (12) può affrontare un 6.
g = fresh([C(SUITS.DIAMONDS, '5'), C(SUITS.CLUBS, 'Q'), C(SUITS.SPADES, '6'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('5-diamonds'); g.playCard('Q-clubs', 'weapon');
assert.equal(g.canUseWeapon(g.room.find(c => c.id === '6-spades')), true);

// Arma 5 che ha ucciso un 6: la Donna va affrontata a mani nude e l'arma non viene scartata.
g = fresh([C(SUITS.DIAMONDS, '5'), C(SUITS.CLUBS, '6'), C(SUITS.SPADES, 'Q'), C(SUITS.HEARTS, '2')], { dungeon: filler() });
g.playCard('5-diamonds'); g.playCard('6-clubs', 'weapon');
assert.equal(g.canUseWeapon(g.room.find(c => c.id === 'Q-spades')), false);
g.playCard('Q-spades', 'barehanded');
assert.equal(g.weapon.card.id, '5-diamonds');
assert.equal(g.weapon.monsters.length, 1); // la Donna è stata scartata, non messa sull'arma

// Mazzo: 26 mostri, 9 armi, 9 pozioni
assert.equal(deck.filter(c => c.type === 'monster').length, 26);
assert.equal(deck.filter(c => c.type === 'weapon').length, 9);
assert.equal(deck.filter(c => c.type === 'potion').length, 9);

console.log('Tutti i test del motore sono superati.');
