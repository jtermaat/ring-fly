export class AudioManager {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.masterVolume = 0.5;
        this.initialized = false;
        
        this.initializeOnUserInteraction();
    }
    
    initializeOnUserInteraction() {
        const initAudio = () => {
            if (!this.initialized) {
                this.initialize();
                document.removeEventListener('click', initAudio);
                document.removeEventListener('keydown', initAudio);
            }
        };
        
        document.addEventListener('click', initAudio);
        document.addEventListener('keydown', initAudio);
    }
    
    initialize() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
            this.createSounds();
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }
    
    createSounds() {
        if (!this.audioContext) return;
        
        this.sounds.score = this.createTone(523.25, 0.1, 'sine');
        this.sounds.scoreHigh = this.createTone(659.25, 0.1, 'sine');
        this.sounds.gameOver = this.createGameOverSound();
    }
    
    createTone(frequency, duration, type = 'sine') {
        return () => {
            if (!this.audioContext) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = type;
            
            gainNode.gain.value = this.masterVolume;
            gainNode.gain.exponentialRampToValueAtTime(
                0.01,
                this.audioContext.currentTime + duration
            );
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        };
    }
    
    createGameOverSound() {
        return () => {
            if (!this.audioContext) return;
            
            const oscillator1 = this.audioContext.createOscillator();
            const oscillator2 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator1.connect(gainNode);
            oscillator2.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator1.frequency.setValueAtTime(
                400,
                this.audioContext.currentTime
            );
            oscillator1.frequency.exponentialRampToValueAtTime(
                200,
                this.audioContext.currentTime + 0.5
            );
            
            oscillator2.frequency.setValueAtTime(
                300,
                this.audioContext.currentTime
            );
            oscillator2.frequency.exponentialRampToValueAtTime(
                100,
                this.audioContext.currentTime + 0.5
            );
            
            gainNode.gain.value = this.masterVolume * 0.3;
            gainNode.gain.exponentialRampToValueAtTime(
                0.01,
                this.audioContext.currentTime + 0.5
            );
            
            oscillator1.start(this.audioContext.currentTime);
            oscillator1.stop(this.audioContext.currentTime + 0.5);
            oscillator2.start(this.audioContext.currentTime);
            oscillator2.stop(this.audioContext.currentTime + 0.5);
        };
    }
    
    playScoreSound() {
        if (this.sounds.score) {
            this.sounds.score();
            
            setTimeout(() => {
                if (this.sounds.scoreHigh) {
                    this.sounds.scoreHigh();
                }
            }, 50);
        }
    }
    
    playGameOverSound() {
        if (this.sounds.gameOver) {
            this.sounds.gameOver();
        }
    }
    
    setVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
    }
}