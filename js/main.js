import { Game } from './Game.js';

let game;

document.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const startScreen = document.getElementById('start-screen');
    
    startBtn.addEventListener('click', () => {
        startScreen.style.display = 'none';
        if (!game) {
            game = new Game();
        }
        game.start();
    });
    
    restartBtn.addEventListener('click', () => {
        game.restart();
    });
});