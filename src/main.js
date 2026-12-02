// Ponto de entrada da aplicação.

import { Game } from './game.js';

const container = document.getElementById('canvas-container');
window.__fpsGame = new Game(container);
