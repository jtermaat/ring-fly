export class CollisionDetector {
    constructor() {
        this.lastCheckedRing = null;
        this.passedRings = new Set();
        this.tolerance = 1.5;
    }
    
    checkCollisions(ship, rings) {
        const shipPosition = ship.getPosition();
        
        for (let ring of rings) {
            if (ring.passed || this.passedRings.has(ring.id)) {
                continue;
            }
            
            const distanceToRingPlane = Math.abs(shipPosition.z - ring.position.z);
            
            if (distanceToRingPlane < this.tolerance) {
                const horizontalDistance = Math.sqrt(
                    Math.pow(shipPosition.x - ring.position.x, 2) +
                    Math.pow(shipPosition.y - ring.position.y, 2)
                );
                
                if (horizontalDistance <= ring.radius) {
                    this.passedRings.add(ring.id);
                    this.lastCheckedRing = ring;
                    return {
                        type: 'ring',
                        ring: ring
                    };
                }
                
                if (this.lastCheckedRing !== ring && !ring.passed) {
                    const behindRing = shipPosition.z < ring.position.z - this.tolerance;
                    
                    if (behindRing && horizontalDistance > ring.radius) {
                        return {
                            type: 'miss',
                            ring: ring
                        };
                    }
                }
                
                this.lastCheckedRing = ring;
            }
        }
        
        const activeRing = this.findActiveRing(shipPosition, rings);
        if (activeRing && !activeRing.passed && !this.passedRings.has(activeRing.index)) {
            const passedRingCompletely = shipPosition.z < activeRing.position.z - this.tolerance * 2;
            
            if (passedRingCompletely) {
                const horizontalDistance = Math.sqrt(
                    Math.pow(shipPosition.x - activeRing.position.x, 2) +
                    Math.pow(shipPosition.y - activeRing.position.y, 2)
                );
                
                if (horizontalDistance > activeRing.radius * 0.8) {
                    return {
                        type: 'miss',
                        ring: activeRing
                    };
                }
            }
        }
        
        return {
            type: 'none'
        };
    }
    
    findActiveRing(shipPosition, rings) {
        let closestRing = null;
        let closestDistance = Infinity;
        
        for (let ring of rings) {
            if (ring.passed || this.passedRings.has(ring.id)) {
                continue;
            }
            
            const distance = Math.abs(shipPosition.z - ring.position.z);
            if (distance < closestDistance) {
                closestDistance = distance;
                closestRing = ring;
            }
        }
        
        return closestRing;
    }
    
    reset() {
        this.lastCheckedRing = null;
        this.passedRings.clear();
    }
}