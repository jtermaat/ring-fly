import { Ship } from './Ship.js';
import { CameraController } from './CameraController.js';
import { TrackGenerator } from './TrackGenerator.js';
import { CollisionDetector } from './CollisionDetector.js';
import { GameStateManager } from './GameStateManager.js';
import { AudioManager } from './AudioManager.js';
import { Scene } from './Scene.js';

export class Game {
    constructor() {
        this.renderer = null;
        this.scene = null;
        this.camera = null;
        this.ship = null;
        this.cameraController = null;
        this.trackGenerator = null;
        this.collisionDetector = null;
        this.gameStateManager = null;
        this.audioManager = null;
        this.sceneManager = null;
        
        this.animationId = null;
        this.clock = new THREE.Clock();
        
        this.init();
    }
    
    init() {
        this.setupRenderer();
        this.setupScene();
        this.setupCamera();
        this.setupModules();
        this.setupLighting();
        
        window.addEventListener('resize', () => this.onWindowResize());
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.getElementById('game-container').appendChild(this.renderer.domElement);
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.sceneManager = new Scene(this.scene);
    }
    
    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
    }
    
    setupModules() {
        this.ship = new Ship(this.scene);
        this.cameraController = new CameraController(this.camera, this.ship);
        this.trackGenerator = new TrackGenerator(this.scene);
        this.collisionDetector = new CollisionDetector();
        this.gameStateManager = new GameStateManager();
        this.audioManager = new AudioManager();
    }
    
    setupLighting() {
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(5, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.camera.near = 0.1;
        directionalLight.shadow.camera.far = 100;
        directionalLight.shadow.camera.left = -50;
        directionalLight.shadow.camera.right = 50;
        directionalLight.shadow.camera.top = 50;
        directionalLight.shadow.camera.bottom = -50;
        this.scene.add(directionalLight);
        
        const pointLight = new THREE.PointLight(0x4499ff, 0.5, 100);
        pointLight.position.set(0, 20, 0);
        this.scene.add(pointLight);
    }
    
    start() {
        this.gameStateManager.start();
        this.ship.reset();
        this.trackGenerator.reset();
        this.collisionDetector.reset();
        this.trackGenerator.generateInitialTrack();
        document.getElementById('ring-debt').textContent = `Ring Debt: ${this.gameStateManager.getRingDebt()}`;
        this.animate();
    }
    
    restart() {
        this.gameStateManager.restart();
        this.ship.reset();
        this.trackGenerator.reset();
        this.collisionDetector.reset();
        this.trackGenerator.generateInitialTrack();
        document.getElementById('game-over').style.display = 'none';
        document.getElementById('ring-debt').textContent = `Ring Debt: ${this.gameStateManager.getRingDebt()}`;
        this.animate();
    }
    
    animate() {
        if (!this.gameStateManager.isPlaying) {
            return;
        }
        
        this.animationId = requestAnimationFrame(() => this.animate());
        
        const deltaTime = this.clock.getDelta();
        
        this.ship.update(deltaTime);
        this.cameraController.update(deltaTime);
        
        this.trackGenerator.update(this.ship.getPosition());
        
        if (this.sceneManager) {
            this.sceneManager.update(deltaTime, this.ship.getPosition());
        }
        
        const collision = this.collisionDetector.checkCollisions(
            this.ship,
            this.trackGenerator.getRings()
        );
        
        if (collision.type === 'ring') {
            this.handleRingPass(collision.ring);
        } else if (collision.type === 'miss') {
            this.handleRingMiss(collision.ring);
        }
        
        this.render();
    }
    
    handleRingPass(ring) {
        this.gameStateManager.addScore(1);
        this.audioManager.playScoreSound();
        this.trackGenerator.markRingPassed(ring);
        document.getElementById('score').textContent = `Score: ${this.gameStateManager.score}`;
        // Update ring debt display in case it was reduced
        document.getElementById('ring-debt').textContent = `Ring Debt: ${this.gameStateManager.getRingDebt()}`;
    }
    
    handleRingMiss(missedRing) {
        // Increase ring debt when a ring is missed
        const canContinue = this.gameStateManager.increaseRingDebt();

        // Update UI to show new ring debt
        document.getElementById('ring-debt').textContent = `Ring Debt: ${this.gameStateManager.getRingDebt()}`;

        if (canContinue) {
            // Mark the ring as passed immediately to prevent multiple detections
            missedRing.passed = true;
            this.collisionDetector.passedRings.add(missedRing.id);

            // Teleport ship back to face the missed ring
            // The ring's direction points forward along the track
            const ringDirection = missedRing.direction.clone();
            this.ship.teleportToRing(missedRing.position, ringDirection);

            // Reset camera to follow the teleported ship after a brief delay
            setTimeout(() => {
                this.cameraController.teleportWithShip();
            }, 100);

            // Play a warning sound
            this.audioManager.playGameOverSound();

            // Remove the "passed" flag after teleport so player can try again
            setTimeout(() => {
                missedRing.passed = false;
                this.collisionDetector.passedRings.delete(missedRing.id);
            }, 1600); // Slightly longer than teleport duration
        } else {
            // Ring debt reached maximum - game over
            this.handleGameOver();
        }
    }
    
    handleGameOver() {
        this.gameStateManager.gameOver();
        this.audioManager.playGameOverSound();
        document.getElementById('final-score').textContent = this.gameStateManager.score;
        document.getElementById('game-over').style.display = 'block';
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
    
    render() {
        this.renderer.render(this.scene, this.camera);
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}