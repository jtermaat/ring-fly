export class CameraController {
    constructor(camera, ship) {
        this.camera = camera;
        this.ship = ship;

        // Camera physics properties
        this.position = new THREE.Vector3(0, 10, 20);
        this.velocity = new THREE.Vector3(0, 0, 0);

        // Spring physics parameters
        this.idealDistance = 25;  // Perfect distance from ship
        this.idealHeight = 10;    // Height above ship
        this.springStrength = 20; // How strongly camera is pulled to ideal position
        this.friction = 0.94;      // Damping factor (0-1, higher = more damping)

        // Smoothing for look-at
        this.lookAtTarget = new THREE.Vector3();
        this.lookAtSmoothing = 0.1;

        // Initialize camera position
        this.resetPosition();
    }

    resetPosition() {
        // Get ship's direction
        const shipDirection = this.ship.getDirection();

        // Position camera behind and above the ship
        const behindVector = shipDirection.clone().multiplyScalar(-this.idealDistance);
        const shipPos = this.ship.getPosition();

        this.position.copy(shipPos);
        this.position.add(behindVector);
        this.position.y += this.idealHeight;

        // Reset velocity
        this.velocity.set(0, 0, 0);

        // Set initial camera position
        this.camera.position.copy(this.position);

        // Look at ship
        this.lookAtTarget.copy(shipPos);
        this.camera.lookAt(this.lookAtTarget);
    }

    update(deltaTime) {
        // Get ship position and direction
        const shipPos = this.ship.getPosition();
        const shipDirection = this.ship.getDirection();

        // Calculate ideal camera position (behind and above the ship)
        const idealPosition = new THREE.Vector3();
        const behindVector = shipDirection.clone().multiplyScalar(-this.idealDistance);
        idealPosition.copy(shipPos);
        idealPosition.add(behindVector);
        idealPosition.y += this.idealHeight;

        // Calculate spring force towards ideal position
        const displacement = new THREE.Vector3();
        displacement.subVectors(idealPosition, this.position);

        // Apply spring force (F = k * x)
        const springForce = displacement.clone().multiplyScalar(this.springStrength);

        // Update velocity with spring force
        this.velocity.add(springForce.multiplyScalar(deltaTime));

        // Apply friction/damping to prevent oscillation
        this.velocity.multiplyScalar(this.friction);

        // Update position based on velocity
        const velocityDelta = this.velocity.clone().multiplyScalar(deltaTime);
        this.position.add(velocityDelta);

        // Update actual camera position
        this.camera.position.copy(this.position);

        // Smoothly update look-at target
        // Calculate a point slightly ahead of the ship for better forward visibility
        const lookAheadDistance = 10;
        const targetPoint = shipPos.clone().add(shipDirection.clone().multiplyScalar(lookAheadDistance));

        // Smooth the look-at target
        this.lookAtTarget.lerp(targetPoint, this.lookAtSmoothing);

        // Make camera look at the smoothed target
        this.camera.lookAt(this.lookAtTarget);
    }

    teleportWithShip() {
        // Instantly reset camera position when ship teleports
        this.resetPosition();
    }

    // Optional: Allow dynamic adjustment of camera parameters
    setSpringStrength(strength) {
        this.springStrength = Math.max(0.1, Math.min(10, strength));
    }

    setFriction(friction) {
        this.friction = Math.max(0, Math.min(1, friction));
    }

    setIdealDistance(distance) {
        this.idealDistance = Math.max(10, Math.min(50, distance));
    }

    setIdealHeight(height) {
        this.idealHeight = Math.max(0, Math.min(30, height));
    }

    // Get current distance from ship for debugging
    getDistanceFromShip() {
        return this.position.distanceTo(this.ship.getPosition());
    }
}