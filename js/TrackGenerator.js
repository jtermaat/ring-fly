export class TrackGenerator {
    constructor(scene) {
        this.scene = scene;
        this.rings = [];  // Queue: rings[0] is closest to ship, rings[length-1] is furthest
        
        // Configuration
        this.ringSpacing = 45;  // Increased for higher speeds
        this.initialRingCount = 40;  // Increased from 20
        this.ringRadius = 8;
        this.ringThickness = 0.5;
        
        // Track generation parameters
        this.curveIntensity = 0.3;
        this.heightVariation = 0.2;
        
        // For unique ring IDs
        this.nextRingId = 0;
    }
    
    generateInitialTrack() {
        // Start with first ring at a fixed position
        let position = new THREE.Vector3(0, 0, -10);
        let direction = new THREE.Vector3(0, 0, -1);
        
        console.log('Generating initial track with', this.initialRingCount, 'rings');
        
        for (let i = 0; i < this.initialRingCount; i++) {
            const ring = this.createRing(position.clone(), direction.clone());
            this.rings.push(ring);
            this.scene.add(ring.mesh);
            
            // Calculate next position and direction
            const nextStep = this.calculateNextStep(position, direction);
            position = nextStep.position;
            direction = nextStep.direction;
        }
        
        console.log('Generated', this.rings.length, 'rings');
        console.log('Last ring position:', this.rings[this.rings.length - 1].position);
    }
    
    calculateNextStep(currentPosition, currentDirection) {
        // Apply random curves to the direction
        const horizontalAngle = (Math.random() - 0.5) * this.curveIntensity;
        const verticalAngle = (Math.random() - 0.5) * this.heightVariation;
        
        // Clone direction and apply rotations
        const newDirection = currentDirection.clone();
        
        // Apply horizontal (yaw) rotation
        const yawRotation = new THREE.Quaternion();
        yawRotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), horizontalAngle);
        newDirection.applyQuaternion(yawRotation);
        
        // Apply vertical (pitch) rotation
        const pitchRotation = new THREE.Quaternion();
        pitchRotation.setFromAxisAngle(new THREE.Vector3(1, 0, 0), verticalAngle);
        newDirection.applyQuaternion(pitchRotation);
        
        // Normalize to ensure it's a unit vector
        newDirection.normalize();
        
        // Calculate new position
        const newPosition = currentPosition.clone().add(
            newDirection.clone().multiplyScalar(this.ringSpacing)
        );
        
        return {
            position: newPosition,
            direction: newDirection
        };
    }
    
    createRing(position, direction) {
        const ringGroup = new THREE.Group();
        
        // Create torus geometry for the ring
        const geometry = new THREE.TorusGeometry(
            this.ringRadius,
            this.ringThickness,
            8,
            32
        );
        
        // Create colorful material
        const hue = (this.nextRingId * 20) % 360;
        const color = new THREE.Color(`hsl(${hue}, 70%, 50%)`);
        
        const material = new THREE.MeshPhongMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.3,
            shininess: 100
        });
        
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Add glow light
        const glowLight = new THREE.PointLight(color, 0.3, 20);
        
        ringGroup.add(mesh);
        ringGroup.add(glowLight);
        
        // Position the ring
        ringGroup.position.copy(position);
        
        // Orient the ring perpendicular to the track direction
        const lookAtPoint = position.clone().add(direction.multiplyScalar(5));
        ringGroup.lookAt(lookAtPoint);
        
        // Add inner decorative ring
        const innerGeometry = new THREE.TorusGeometry(
            this.ringRadius - this.ringThickness,
            0.1,
            8,
            32
        );
        const innerMaterial = new THREE.MeshBasicMaterial({
            color: color,
            opacity: 0.3,
            transparent: true
        });
        const innerMesh = new THREE.Mesh(innerGeometry, innerMaterial);
        ringGroup.add(innerMesh);
        
        return {
            mesh: ringGroup,
            position: position.clone(),
            direction: direction.clone(),
            radius: this.ringRadius,
            id: this.nextRingId++,
            passed: false
        };
    }
    
    update(shipPosition) {
        // Remove rings that are too far behind the ship
        while (this.rings.length > 0 && 
               shipPosition.z < this.rings[0].position.z - 30) {
            this.removeFirstRing();
        }
        
        // Update ring opacity based on distance from ship
        this.rings.forEach(ring => {
            if (!ring.passed) {
                const distance = Math.abs(shipPosition.z - ring.position.z);
                const opacity = Math.min(1, Math.max(0.3, 1 - distance / 50));
                ring.mesh.children[0].material.opacity = opacity;
                ring.mesh.children[0].material.transparent = opacity < 1;
            }
        });
    }
    
    removeFirstRing() {
        if (this.rings.length > 0) {
            const oldRing = this.rings.shift();
            this.scene.remove(oldRing.mesh);
        }
    }
    
    markRingPassed(ring) {
        console.log('markRingPassed called for ring', ring.id);
        ring.passed = true;
        
        // Visual feedback for passing through ring
        const material = ring.mesh.children[0].material;
        material.emissiveIntensity = 0.8;
        material.color.setHSL(0.3, 1, 0.5);
        material.emissive.setHSL(0.3, 1, 0.5);
        
        // Fade out the passed ring
        setTimeout(() => {
            if (ring.mesh.parent) {
                material.emissiveIntensity = 0.1;
                material.opacity = 0.3;
                material.transparent = true;
            }
        }, 500);
        
        // Add a new ring at the end of the queue
        this.addNewRing();
    }
    
    addNewRing() {
        if (this.rings.length === 0) {
            // Should never happen, but handle gracefully
            console.error('addNewRing called with empty rings array!');
            this.generateInitialTrack();
            return;
        }
        
        // Get the last ring in the queue (furthest from ship)
        const lastRing = this.rings[this.rings.length - 1];
        console.log('Adding new ring after ring', lastRing.id, 'at position', lastRing.position);
        
        // Calculate position for new ring based on last ring
        const nextStep = this.calculateNextStep(lastRing.position, lastRing.direction);
        console.log('New ring will be at', nextStep.position);
        
        // Create and add the new ring
        const newRing = this.createRing(nextStep.position, nextStep.direction);
        this.rings.push(newRing);
        this.scene.add(newRing.mesh);
        console.log('Added ring', newRing.id, 'total rings:', this.rings.length);
    }
    
    getRings() {
        return this.rings;
    }
    
    reset() {
        // Clear all rings from the scene
        this.rings.forEach(ring => {
            this.scene.remove(ring.mesh);
        });
        
        // Reset state
        this.rings = [];
        this.nextRingId = 0;
    }
}