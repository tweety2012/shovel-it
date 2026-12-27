# Shovel it!

An old lady screams at you until you shovel her snow. There is no shovel.

**Play it:** https://YOUR-USERNAME.github.io/shovel-it/

## How to play

Sweep the mouse (or a finger, or the left and right arrow keys) through the snow.
The deeper it gets, the angrier she gets. Click once to hear her.

## Run it on your computer

Open `index.html` in a browser. There is nothing to install.

To run the tests you need [Node.js](https://nodejs.org):

```
npm test
```

## What is where

| File | What it does |
| --- | --- |
| `js/lines.js` | Everything she says |
| `js/config.js` | Difficulty settings |
| `js/snow.js` | How the snow piles up and gets cleared |
| `js/game.js` | Input, rules, cutscenes, main loop |
| `js/art.js` | All the drawing |
| `js/audio.js` | All the sound |
| `tests/` | Automatic tests |
