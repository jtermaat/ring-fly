export class CameraController {
    constructor(camera, ship) {
        this.camera = camera;
        this.ship = ship;
        
        this.offset = new THREE.Vector3(0, 2.5, 10);
        this.lookAtOffset = new THREE.Vector3(0, 0, -5);
        
        this.currentPosition = new THREE.Vector3();
        this.targetPosition = new THREE.Vector3();
        this.currentLookAt = new THREE.Vector3();
        this.targetLookAt = new THREE.Vector3();
        
        this.smoothness = 5;
        this.lookAtSmoothness = 8;
        
        this.initialize();
    }
    
    initialize() {
        const shipPos = this.ship.getPosition();
        this.currentPosition.copy(shipPos).add(this.offset);
        this.camera.position.copy(this.currentPosition);
        
        this.currentLookAt.copy(shipPos).add(this.lookAtOffset);
        this.camera.lookAt(this.currentLookAt);
    }
    
    update(deltaTime) {
        const shipPos = this.ship.getPosition();
        const shipDirection = this.ship.getDirection();
        
        const rotatedOffset = this.offset.clone();
        const yawQuaternion = new THREE.Quaternion();
        yawQuaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.ship.rotation.yaw);
        rotatedOffset.applyQuaternion(yawQuaternion);
        
        const pitchInfluence = this.ship.rotation.pitch * 0.3;
        rotatedOffset.y += pitchInfluence * 5;
        
        this.targetPosition.copy(shipPos).add(rotatedOffset);
        
        this.currentPosition.lerp(this.targetPosition, this.smoothness * deltaTime);
        this.camera.position.copy(this.currentPosition);
        
        const forwardPoint = shipPos.clone().add(shipDirection.multiplyScalar(10));
        this.targetLookAt.copy(forwardPoint);
        this.targetLookAt.y += pitchInfluence * 2;
        
        this.currentLookAt.lerp(this.targetLookAt, this.lookAtSmoothness * deltaTime);
        this.camera.lookAt(this.currentLookAt);
        
        const rollInfluence = this.ship.rotation.roll * 0.3;
        this.camera.rotation.z = rollInfluence;
    }
    
    reset() {
        this.initialize();
    }
    
    teleportWithShip() {
        // Immediately snap camera to follow ship during teleport
        const shipPos = this.ship.getPosition();
        const shipDirection = this.ship.getDirection();
        
        // Calculate camera position based on ship's new orientation
        const rotatedOffset = this.offset.clone();
        const yawQuaternion = new THREE.Quaternion();
        yawQuaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.ship.rotation.yaw);
        rotatedOffset.applyQuaternion(yawQuaternion);
        
        // Update camera position and look target
        this.targetPosition.copy(shipPos).add(rotatedOffset);
        this.currentPosition.copy(this.targetPosition);
        this.camera.position.copy(this.currentPosition);
        
        // Update look at target
        const forwardPoint = shipPos.clone().add(shipDirection.multiplyScalar(10));
        this.targetLookAt.copy(forwardPoint);
        this.currentLookAt.copy(this.targetLookAt);
        this.camera.lookAt(this.currentLookAt);
    }
}