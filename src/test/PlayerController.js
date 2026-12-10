import { IdleState, DashState, RespawnState, DeadState, WinnerState, JumpState, FallState, LandingState, WalkState } from '../state/StateMachine';

/**
 * Contrôleur pour automatiser les tests du joueur
 * Simule les entrées clavier AZERTY
 */
export class PlayerController {
    constructor(player) {
        this.player = player;
        
        // État des touches simulées
        this.touchLeft = false;     // ← Avancer
        this.touchRight = false;    // → Reculer  
        this.touchUp = false;       // ↑ Dash
        this.touchSpace = false;    // Espace Sauter
        
        // Pour détecter les transitions (JustDown/JustUp)
        this.lastLeft = false;
        this.lastRight = false;
        this.lastUp = false;
        this.lastSpace = false;
    }
    
    /**
     * Avance le joueur (touche ← AZERTY)
     */
    moveForward(delta) {
        this.touchLeft = true;
        this.lastLeft = this.touchLeft && !this.player.keyLeft.isDown;
        
        // Forcer le state machine à lire l'input
        this.player.readInput();
    }
    
    /**
     * Recule le joueur (touche → AZERTY)
     */
    moveBackward(delta) {
        this.touchRight = true;
        this.lastRight = this.touchRight && !this.player.keyRight.isDown;
        
        this.player.readInput();
    }
    
    /**
     * Arrête le mouvement
     */
    stopMoving() {
        this.touchLeft = false;
        this.touchRight = false;
        
        // Reset flags de JustDown/JustUp pour éviter les transitions accidentelles
        if (this.player.keyLeft.isDown) this.lastLeft = true;
        if (this.player.keyRight.isDown) this.lastRight = true;
    }
    
    /**
     * Saut du joueur (touche Espace)
     */
    jump() {
        if (!this.lastSpace) { // Évite double saut accidentel
            this.touchSpace = true;
            this.player.readInput();
        }
    }
    
    /**
     * Annule le saut (relâcher Espace)
     */
    cancelJump() {
        this.touchSpace = false;
        this.lastSpace = !this.player.keySpace.isDown;
        this.player.readInput();
    }
    
    /**
     * Dash / Boost rapide (touche ↑ AZERTY)
     * @param {number} direction - 1 pour droite, -1 pour gauche
     */
    dash(direction = this.player.lastDirection || (this.player.walk ? 1 : (this.player.backWalk ? -1 : 0))) {
        this.touchUp = true;
        this.player.dashDirection = direction;
        
        // Pour le dash dans les deux directions
        if (direction > 0) {
            this.lastRight = false; // Arrêter le recule si on dашe droite
        } else if (direction < 0) {
            this.lastLeft = false;   // Arrêter l'avancement si on dашe gauche
        }
        
        this.player.readInput();
    }
    
    /**
     * Attaquer / Interagir avec ennemis/portes (touche H AZERTY)
     */
    attack() {
        this.player.hitJustDown = true;
        this.player.readInput();
    }
    
    /**
     * Forcer un changement d'état pour le testing
     */
    changeState(stateClass) {
        if (!stateClass) return;
        
        const newState = new stateClass(this.player);
        this.player.lastStateName = this.player.currentState?.constructor.name;
        this.player.currentState?.exit?.(this.player);
        this.player.currentState = newState;
        this.player.currentState?.enter?.(this.player);
    }
    
    /**
     * Tester Idle state
     */
    idle() {
        this.touchLeft = false;
        this.touchRight = false;
        this.changeState(IdleState);
    }
    
    /**
     * Tester Jump state
     */
    jumpState() {
        const newState = new JumpState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Fall state
     */
    fall() {
        const newState = new FallState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Landing state
     */
    landing() {
        const newState = new LandingState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Walk state
     */
    walk() {
        const newState = new WalkState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Dash state
     */
    dashMove(direction) {
        const newState = new DashState(this.player);
        if (newState) {
            this.player.dashDirection = direction;
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Dead state
     */
    dead() {
        const newState = new DeadState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Respawn state
     */
    respawn() {
        const newState = new RespawnState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Tester Winner state
     */
    win() {
        const newState = new WinnerState(this.player);
        if (newState) {
            this.player.lastStateName = this.player.currentState?.constructor.name;
            this.player.currentState?.exit?.(this.player);
            this.player.currentState = newState;
            this.player.currentState?.enter?.(this.player);
        }
    }
    
    /**
     * Test helper : boucle de déplacement automatique
     * @param {function} action - Fonction à exécuter
     */
    async autoTest(action) {
        if (typeof action !== 'function') return;
        
        try {
            await action(this);
        } catch (err) {
            console.error('Auto test error:', err);
        } finally {
            // Cleanup après le test
            this.stopMoving();
            this.cancelJump();
            this.player.keyLeft.isDown = false;
            this.player.keyRight.isDown = false;
            this.player.keySpace.isDown = false;
            this.player.keyUp.isDown = false;
        }
    }
}

export default PlayerController;
