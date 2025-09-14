export class TouchControls {
    constructor() {
        this.isActive = false;
        this.touchPosition = { x: 0, y: 0 };
        this.screenCenter = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        this.maxTurnRate = 3.5;  // Slightly faster than the current keyboard turn rate (2.5)
        this.maxPitchRate = 3.5;  // Slightly faster than the current keyboard pitch rate (2.5)

        this.currentInput = {
            yawRate: 0,
            pitchRate: 0
        };

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Mouse controls
        document.addEventListener('mousedown', (e) => this.handleStart(e.clientX, e.clientY));
        document.addEventListener('mousemove', (e) => {
            if (this.isActive) {
                this.handleMove(e.clientX, e.clientY);
            }
        });
        document.addEventListener('mouseup', () => this.handleEnd());

        // Touch controls
        document.addEventListener('touchstart', (e) => {
            if (e.touches.length > 0) {
                const touch = e.touches[0];
                this.handleStart(touch.clientX, touch.clientY);
                e.preventDefault();
            }
        });

        document.addEventListener('touchmove', (e) => {
            if (this.isActive && e.touches.length > 0) {
                const touch = e.touches[0];
                this.handleMove(touch.clientX, touch.clientY);
                e.preventDefault();
            }
        });

        document.addEventListener('touchend', () => this.handleEnd());
        document.addEventListener('touchcancel', () => this.handleEnd());

        // Update screen center on window resize
        window.addEventListener('resize', () => {
            this.screenCenter.x = window.innerWidth / 2;
            this.screenCenter.y = window.innerHeight / 2;
        });
    }

    handleStart(x, y) {
        this.isActive = true;
        this.touchPosition.x = x;
        this.touchPosition.y = y;
        this.updateInputRates();
    }

    handleMove(x, y) {
        this.touchPosition.x = x;
        this.touchPosition.y = y;
        this.updateInputRates();
    }

    handleEnd() {
        this.isActive = false;
        this.currentInput.yawRate = 0;
        this.currentInput.pitchRate = 0;
    }

    updateInputRates() {
        if (!this.isActive) {
            return;
        }

        // Calculate offset from center
        const offsetX = this.touchPosition.x - this.screenCenter.x;
        const offsetY = this.touchPosition.y - this.screenCenter.y;

        // Calculate percentage of screen width/height
        // Positive percentX = right, negative = left
        // Positive percentY = down, negative = up
        const percentX = offsetX / this.screenCenter.x;  // Range: -1 to 1
        const percentY = offsetY / this.screenCenter.y;  // Range: -1 to 1

        // Clamp to -1 to 1 range
        const clampedPercentX = Math.max(-1, Math.min(1, percentX));
        const clampedPercentY = Math.max(-1, Math.min(1, percentY));

        // Calculate turn rates
        // Negative yaw turns left, positive turns right (inverted from screen X)
        this.currentInput.yawRate = -clampedPercentX * this.maxTurnRate;

        // Negative pitch goes down, positive goes up (inverted for intuitive control)
        this.currentInput.pitchRate = -clampedPercentY * this.maxPitchRate;
    }

    getInput() {
        return {
            isActive: this.isActive,
            yawRate: this.currentInput.yawRate,
            pitchRate: this.currentInput.pitchRate
        };
    }

    // Method to clean up event listeners if needed
    destroy() {
        // Implementation would remove all event listeners
        // Not strictly necessary for this use case
    }
}