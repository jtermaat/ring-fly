export class GameStateManager {
    constructor() {
        this.state = 'menu';
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.isPlaying = false;
        this.isPaused = false;
        this.ringDebt = 0;
        this.maxRingDebt = 10;
        this.ringsPassedForDebtReduction = 0;
    }

    start() {
        this.state = 'playing';
        this.isPlaying = true;
        this.isPaused = false;
        this.score = 0;
        this.ringDebt = 0;
        this.ringsPassedForDebtReduction = 0;
    }
    
    pause() {
        if (this.state === 'playing') {
            this.state = 'paused';
            this.isPaused = true;
            this.isPlaying = false;
        }
    }
    
    resume() {
        if (this.state === 'paused') {
            this.state = 'playing';
            this.isPaused = false;
            this.isPlaying = true;
        }
    }
    
    gameOver() {
        this.state = 'gameover';
        this.isPlaying = false;
        this.isPaused = false;
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }
    }
    
    restart() {
        this.start();
    }
    
    addScore(points) {
        this.score += points;
        this.ringsPassedForDebtReduction += points;

        // For every 10 rings passed, reduce ring debt by 1
        if (this.ringsPassedForDebtReduction >= 10 && this.ringDebt > 0) {
            this.ringDebt--;
            this.ringsPassedForDebtReduction -= 10;
        }
    }
    
    loadHighScore() {
        const saved = localStorage.getItem('ringFlyHighScore');
        return saved ? parseInt(saved) : 0;
    }
    
    saveHighScore() {
        localStorage.setItem('ringFlyHighScore', this.highScore.toString());
    }
    
    getState() {
        return this.state;
    }
    
    getScore() {
        return this.score;
    }
    
    getHighScore() {
        return this.highScore;
    }
    
    increaseRingDebt() {
        this.ringDebt++;
        if (this.ringDebt >= this.maxRingDebt) {
            return false; // Game over
        }
        return true; // Can continue
    }

    getRingDebt() {
        return this.ringDebt;
    }

    canContinue() {
        return this.ringDebt < this.maxRingDebt;
    }
}