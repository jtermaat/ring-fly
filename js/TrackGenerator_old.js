export class TrackGenerator {
    constructor(scene) {
        this.scene = scene;
        this.rings = [];
        this.passedRings = new Set();
        
        this.ringSpacing = 30;
        this.maxRings = 20;
        this.ringRadius = 8;
        this.ringThickness = 0.5;
        
        this.currentPath = [];
        this.pathIndex = 0;
        
        this.curveIntensity = 0.3;
        this.heightVariation = 0.2;
    }
    
    generateInitialTrack() {
        for (let i = 0; i < this.maxRings; i++) {
            this.generateNextRing(i);
        }
    }
    
    generateNextRing(index) {
        const position = this.calculateNextPosition(index);
        const ring = this.createRing(position, index);
        this.rings.push(ring);
        this.scene.add(ring.mesh);
    }
    
    calculateNextPosition(index) {
        let position = new THREE.Vector3();
        let direction = new THREE.Vector3(0, 0, -1);
        
        if (this.rings.length === 0) {
            position.set(0, 0, -10);
        } else {
            const lastRing = this.rings[this.rings.length - 1];
            const lastPosition = lastRing.position;
            
            if (this.rings.length >= 2) {
                const secondLastRing = this.rings[this.rings.length - 2];
                direction = lastPosition.clone().sub(secondLastRing.position).normalize();
            }
            
            const forward = direction.clone().multiplyScalar(this.ringSpacing);
            
            const horizontalAngle = (Math.random() - 0.5) * this.curveIntensity;
            const verticalAngle = (Math.random() - 0.5) * this.heightVariation;
            
            const yawRotation = new THREE.Quaternion();
            yawRotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), horizontalAngle);
            forward.applyQuaternion(yawRotation);
            
            const pitchRotation = new THREE.Quaternion();
            pitchRotation.setFromAxisAngle(new THREE.Vector3(1, 0, 0), verticalAngle);
            forward.applyQuaternion(pitchRotation);
            
            position = lastPosition.clone().add(forward);
        }
        
        return position;
    }
    
    createRing(position, index) {
        const ringGroup = new THREE.Group();
        
        const geometry = new THREE.TorusGeometry(
            this.ringRadius,
            this.ringThickness,
            8,
            32
        );
        
        const hue = (index * 20) % 360;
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
        
        const glowLight = new THREE.PointLight(color, 0.3, 20);
        glowLight.position.copy(position);
        
        ringGroup.add(mesh);
        ringGroup.add(glowLight);
        
        ringGroup.position.copy(position);
        
        if (this.rings.length > 0) {
            const lastRing = this.rings[this.rings.length - 1];
            const direction = position.clone().sub(lastRing.position).normalize();
            const lookAtNext = position.clone().add(direction.multiplyScalar(5));
            ringGroup.lookAt(lookAtNext);
        }
        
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
            position: position,
            radius: this.ringRadius,
            index: index,
            passed: false
        };
    }
    
    update(shipPosition) {
        const firstRing = this.rings[0];
        if (firstRing && shipPosition.z < firstRing.position.z - 30) {
            this.removeOldRing();
        }
        
        this.rings.forEach((ring, index) => {
            if (!ring.passed && !this.passedRings.has(ring.index)) {
                const opacity = Math.min(1, Math.max(0.3, 1 - Math.abs(shipPosition.z - ring.position.z) / 50));
                ring.mesh.children[0].material.opacity = opacity;
                ring.mesh.children[0].material.transparent = opacity < 1;
            }
        });
    }
    
    removeOldRing() {
        if (this.rings.length > 0) {
            const oldRing = this.rings.shift();
            this.scene.remove(oldRing.mesh);
        }
    }
    
    markRingPassed(ring) {
        ring.passed = true;
        this.passedRings.add(ring.index);
        
        const material = ring.mesh.children[0].material;
        material.emissiveIntensity = 0.8;
        material.color.setHSL(0.3, 1, 0.5);
        material.emissive.setHSL(0.3, 1, 0.5);
        
        setTimeout(() => {
            if (ring.mesh.parent) {
                material.emissiveIntensity = 0.1;
                material.opacity = 0.3;
                material.transparent = true;
            }
        }, 500);
        
        this.generateNextRing(this.rings.length + this.pathIndex);
        this.pathIndex++;
    }
    
    getRings() {
        return this.rings;
    }
    
    reset() {
        this.rings.forEach(ring => {
            this.scene.remove(ring.mesh);
        });
        this.rings = [];
        this.passedRings.clear();
        this.pathIndex = 0;
    }
}