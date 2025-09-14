import { TouchControls } from './touch-controls.js';

export class Ship {
    constructor(scene) {
        this.scene = scene;
        this.mesh = null;
        this.velocity = new THREE.Vector3(0, 0, -1);
        this.baseSpeed = 36;
        this.speed = this.baseSpeed;
        this.maxSpeed = 120;
        this.acceleration = 0.45;
        this.turnSpeed = 2.5;
        this.pitchSpeed = 2.5;

        this.touchControls = new TouchControls();

        this.input = {
            up: false,
            down: false,
            left: false,
            right: false
        };
        
        this.rotation = {
            yaw: 0,
            pitch: 0,
            roll: 0
        };
        
        // Teleport animation state
        this.isTeleporting = false;
        this.teleportStartPos = new THREE.Vector3();
        this.teleportTargetPos = new THREE.Vector3();
        this.teleportStartRot = { yaw: 0, pitch: 0, roll: 0 };
        this.teleportTargetRot = { yaw: 0, pitch: 0, roll: 0 };
        this.teleportProgress = 0;
        this.teleportDuration = 1.5; // seconds
        
        this.createShip();
    }
    
    createShip() {
        const shipGroup = new THREE.Group();
        
        const bodyGeometry = new THREE.ConeGeometry(0.5, 2, 8);
        const bodyMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x2196F3,
            emissive: 0x1565C0,
            emissiveIntensity: 0.2,
            shininess: 100
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.rotation.x = Math.PI / 2;
        body.castShadow = true;
        shipGroup.add(body);
        
        const wingGeometry = new THREE.BoxGeometry(3, 0.1, 1);
        const wingMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x1976D2,
            emissive: 0x0D47A1,
            emissiveIntensity: 0.1
        });
        const wings = new THREE.Mesh(wingGeometry, wingMaterial);
        wings.position.z = 0.3;
        wings.castShadow = true;
        shipGroup.add(wings);
        
        const tailGeometry = new THREE.BoxGeometry(0.1, 1.5, 0.5);
        const tailMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x1565C0
        });
        const tail = new THREE.Mesh(tailGeometry, tailMaterial);
        tail.position.z = 0.8;
        tail.castShadow = true;
        shipGroup.add(tail);
        
        const engineGeometry = new THREE.CylinderGeometry(0.2, 0.3, 0.5, 6);
        const engineMaterial = new THREE.MeshPhongMaterial({ 
            color: 0xFF5722,
            emissive: 0xFF5722,
            emissiveIntensity: 0.5
        });
        
        const engine1 = new THREE.Mesh(engineGeometry, engineMaterial);
        engine1.rotation.x = Math.PI / 2;
        engine1.position.set(-0.5, 0, 1);
        shipGroup.add(engine1);
        
        const engine2 = new THREE.Mesh(engineGeometry, engineMaterial);
        engine2.rotation.x = Math.PI / 2;
        engine2.position.set(0.5, 0, 1);
        shipGroup.add(engine2);
        
        const glowLight = new THREE.PointLight(0xFF5722, 0.5, 5);
        glowLight.position.z = 1.2;
        shipGroup.add(glowLight);
        
        this.mesh = shipGroup;
        this.scene.add(this.mesh);
        
        this.mesh.position.set(0, 0, 0);
    }
    
    
    update(deltaTime) {
        if (this.isTeleporting) {
            this.updateTeleport(deltaTime);
        } else {
            this.handleInput(deltaTime);
            this.updateSpeed(deltaTime);
            this.updatePosition(deltaTime);
            this.updateRotation();
        }
    }
    
    updateSpeed(deltaTime) {
        if (this.speed < this.maxSpeed) {
            this.speed += this.acceleration * deltaTime;
            this.speed = Math.min(this.speed, this.maxSpeed);
        }
    }
    
    handleInput(deltaTime) {
        const touchInput = this.touchControls.getInput();

        if (touchInput.isActive) {
            // Apply yaw (turning left/right)
            this.rotation.yaw += touchInput.yawRate * deltaTime;

            // Apply roll based on turn rate for visual feedback
            const rollTarget = -touchInput.yawRate / this.touchControls.maxTurnRate * 0.5;
            this.rotation.roll = this.rotation.roll * 0.9 + rollTarget * 0.1;

            // Apply pitch (turning up/down)
            this.rotation.pitch += touchInput.pitchRate * deltaTime;
        } else {
            // Gradually return roll to neutral when not turning
            this.rotation.roll *= 0.9;
        }

        // Clamp pitch to prevent flipping
        this.rotation.pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.rotation.pitch));
    }
    
    updatePosition(deltaTime) {
        const direction = new THREE.Vector3(0, 0, -1);
        
        const quaternion = new THREE.Quaternion();
        const euler = new THREE.Euler(this.rotation.pitch, this.rotation.yaw, 0, 'YXZ');
        quaternion.setFromEuler(euler);
        
        direction.applyQuaternion(quaternion);
        
        this.velocity = direction.multiplyScalar(this.speed);
        
        this.mesh.position.add(this.velocity.clone().multiplyScalar(deltaTime));
    }
    
    updateRotation() {
        this.mesh.rotation.set(this.rotation.pitch, this.rotation.yaw, this.rotation.roll);
    }
    
    getPosition() {
        return this.mesh.position.clone();
    }
    
    getDirection() {
        const direction = new THREE.Vector3(0, 0, -1);
        const quaternion = new THREE.Quaternion();
        const euler = new THREE.Euler(this.rotation.pitch, this.rotation.yaw, 0, 'YXZ');
        quaternion.setFromEuler(euler);
        direction.applyQuaternion(quaternion);
        return direction;
    }
    
    getBoundingBox() {
        const box = new THREE.Box3().setFromObject(this.mesh);
        return box;
    }
    
    reset() {
        this.mesh.position.set(0, 0, 0);
        this.rotation = {
            yaw: 0,
            pitch: 0,
            roll: 0
        };
        this.velocity.set(0, 0, -1);
        this.speed = this.baseSpeed;
        this.input = {
            up: false,
            down: false,
            left: false,
            right: false
        };
    }
    
    getSpeed() {
        return this.speed;
    }
    
    teleportToRing(ringPosition, ringDirection, distance = 20) {
        // Position the ship behind the ring along the track direction
        // ringDirection points forward along the track, so we go backwards from the ring
        const targetPos = ringPosition.clone().subtract(
            ringDirection.clone().multiplyScalar(distance)
        );
        
        // Calculate rotation to face forward along the track (toward the ring)
        // The ship needs to be oriented to fly through the ring
        const targetYaw = Math.atan2(-ringDirection.x, -ringDirection.z);
        const targetPitch = Math.asin(ringDirection.y);
        
        // Store current state for interpolation
        this.teleportStartPos.copy(this.mesh.position);
        this.teleportTargetPos.copy(targetPos);
        this.teleportStartRot = { ...this.rotation };
        this.teleportTargetRot = {
            yaw: targetYaw,
            pitch: targetPitch,
            roll: 0
        };
        
        // Start teleport
        this.isTeleporting = true;
        this.teleportProgress = 0;
    }
    
    updateTeleport(deltaTime) {
        this.teleportProgress += deltaTime / this.teleportDuration;
        
        if (this.teleportProgress >= 1) {
            // Teleport complete
            this.teleportProgress = 1;
            this.isTeleporting = false;
            
            // Set final position and rotation
            this.mesh.position.copy(this.teleportTargetPos);
            this.rotation = { ...this.teleportTargetRot };
            this.updateRotation();
            
            // Update velocity direction
            const direction = new THREE.Vector3(0, 0, -1);
            const quaternion = new THREE.Quaternion();
            const euler = new THREE.Euler(this.rotation.pitch, this.rotation.yaw, 0, 'YXZ');
            quaternion.setFromEuler(euler);
            direction.applyQuaternion(quaternion);
            this.velocity = direction.multiplyScalar(this.speed);
        } else {
            // Smooth interpolation using easing
            const t = this.easeInOutCubic(this.teleportProgress);
            
            // Interpolate position
            this.mesh.position.lerpVectors(
                this.teleportStartPos,
                this.teleportTargetPos,
                t
            );
            
            // Interpolate rotation
            this.rotation.yaw = this.lerp(this.teleportStartRot.yaw, this.teleportTargetRot.yaw, t);
            this.rotation.pitch = this.lerp(this.teleportStartRot.pitch, this.teleportTargetRot.pitch, t);
            this.rotation.roll = this.lerp(this.teleportStartRot.roll, this.teleportTargetRot.roll, t);
            this.updateRotation();
        }
    }
    
    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
    
    lerp(start, end, t) {
        return start + (end - start) * t;
    }
}