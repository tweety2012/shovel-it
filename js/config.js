// Difficulty settings. Change a number, refresh the page, see what happens.
const CONFIG = {
  // Round 1: bare hands
  hands: {
    stormSeconds: 20,    // how long the snow keeps falling
    snowPerSecond: 9,    // how fast it piles up
    fallSpeed: 210,      // how fast each flake drops
    radius: 46,          // how wide your hand is
    depthPerPass: 20,    // how much snow one sweep removes
    spill: 0.2,          // share of the snow that slips through your fingers
  },

  // Round 2: you have the shovel
  shovel: {
    stormSeconds: 18,
    snowPerSecond: 24,
    fallSpeed: 430,
    radius: 78,
    depthPerPass: 95,
    spill: 0,
  },

  startingSnow: 26,      // snow already on the ground when you arrive
  maxSnow: 235,          // the pile never gets taller than this
  furiousAt: 105,        // average depth at which she loses it completely
  clearedAt: 3,          // average depth that counts as "finished"
};

if (typeof module !== 'undefined') module.exports = { CONFIG };
