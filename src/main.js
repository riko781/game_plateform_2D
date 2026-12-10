import Phaser from "phaser";
import {  nextLevel,loadCurrentLevel} from "./levels/LevelManager.js";
import { Player} from "./Player.js";
import {GRAVITY, TILEBIAS, RunMetric} from "./core/GameplayConstants";

// Contrôleur pour les tests automatisés
class AutoMoveController {
    constructor(player) {
        this.player = player;
        
        // État des touches simulées (pour tests)
        this.simulatedInputs = {
            left: false,      // ← Avancer
            right: false,     // → Reculer
            up: false,        // ↑ Dash
            space: false      // Espace Sauter
        };
        
        // Pour les flags JustDown/JustUp
        this.lastLeft = false;
        this.lastRight = false;
        this.lastUp = false;
        this.lastSpace = false;
    }
    
    moveForward() {
        if (!this.simulatedInputs.left) {
            this.simulatedInputs.left = true;
            this.lastLeft = false; // Just pressed for input reading
            this.player.keyLeft.isDown = true; // Hack: simulate key press
        }
        this.player.walk = true;
        this.player.readInput();
    }
    
    moveBackward() {
        if (!this.simulatedInputs.right) {
            this.simulatedInputs.right = true;
            this.lastRight = false;
            this.player.keyRight.isDown = true; // Hack
        }
        this.player.backWalk = true;
        this.player.readInput();
    }
    
    stop() {
        this.simulatedInputs.left = false;
        this.simulatedInputs.right = false;
        this.lastLeft = !this.player.keyLeft.isDown;
        this.lastRight = !this.player.keyRight.isDown;
        this.player.walk = false;
        this.player.backWalk = false;
    }
    
    jump() {
        if (!this.lastSpace) {
            this.simulatedInputs.space = true;
            this.lastSpace = false; // Just released for buffer
            this.player.keySpace.isDown = true;
            this.player.upJustDown = true;
        }
        this.player.readInput();
    }
    
    dash(direction = this.player.lastDirection || 1) {
        this.simulatedInputs.up = true;
        this.player.dashJustDown = true;
        this.player.direction = direction;
        this.player.readInput();
    }
    
    attack() {
        this.player.hitJustDown = true;
        this.player.readInput();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: "#808080",
    physics:{default:'arcade',
         arcade: {
            gravity: {
              y: GRAVITY
            },
            tileBias: TILEBIAS,
            debug: true
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update,
    },
};

new Phaser.Game(config);
let player;
let currentLevel;

function preload() {
    const basePath = `${import.meta.env.BASE_URL}assets`;
    const playerPath = `${basePath}/player-Sheet.png`;
    const enemyPath = `${basePath}/enemy-Sheet.png`;
    this.load.spritesheet('player', playerPath, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('enemy', enemyPath, { frameWidth: 25, frameHeight: 25 });
    this.load.spritesheet('tilesSheet', `${basePath}/tiles/tilemap_packed.png`, { frameWidth: 18, frameHeight: 18 });

    this.load.image('tiles', `${basePath}/tiles/tilemap_packed.png`);
    this.load.image('tile_0004', `${basePath}/tiles/tile_0004.png`);
    this.load.image('tile_0013', `${basePath}/tiles/tile_0013.png`);
    this.load.image('tile_0012', `${basePath}/tiles/tile_0012.png`);
    this.load.image('tile_0021', `${basePath}/tiles/tile_0021.png`);
    this.load.tilemapTiledJSON('level1', `${basePath}/maps/level1.json`);
}

function create() {
    this.physics.world.createDebugGraphic();
    player = new Player(this,nextLevel);
    player.sprite.setDepth(3);
    currentLevel = loadCurrentLevel(this,player);

    if(RunMetric.levelStartTime === 0){
        RunMetric.levelStartTime = performance.now();
    }

    const camera = this.cameras.main;

    camera.setBounds(0, 0, currentLevel.map?.widthInPixels, currentLevel.map?.heightInPixels);
    camera.startFollow(player.sprite, true, 0.1,  0.1);
}

/**
 * API pour me déplacer le joueur seul (automatique tests)
 */
const PlayerTestAPI = {
    // Avancer le player (← direction gauche = avancer dans ce jeu)
    moveForward(delta) {
        if (!player.keyLeft.isDown) player.keyLeft.isDown = true;
        player.walk = true;
        return this;
    },
    
    // Reculer le player (→ direction droite)
    moveBackward(delta) {
        if (!player.keyRight.isDown) player.keyRight.isDown = true;
        player.backWalk = true;
        return this;
    },
    
    // Sauter (touche Espace)
    jump() {
        if (!player.keySpace.isDown) player.keySpace.isDown = true;
        player.upJustDown = true;
        return this;
    },
    
    // Dash / Boost (touche ↑)
    dash(direction = 1) {
        if (!player.keyUp.isDown) player.keyUp.isDown = true;
        player.dashJustDown = true;
        player.direction = direction;
        return this;
    },
    
    // Attaquer (touche H)
    attack() {
        player.hitJustDown = true;
        return this;
    },
    
    // Stopper les mouvements automatiques
    stopMovement() {
        player.keyLeft.isDown = false;
        player.keyRight.isDown = false;
        player.keySpace.isDown = false;
        player.keyUp.isDown = false;
        player.walk = false;
        player.backWalk = false;
    }
};

// Exposer l'API sur window pour debugging console.log
window.PlayerTestAPI = PlayerTestAPI;

/**
 * Méthode pour démarrer un mouvement automatique (pour tests)
 * @param {Object} config - Options du mouvement
 * @param {'forward'|'backward'|'stop'} config.type - Type de mouvement
 * @param {number} config.duration - Durée en secondes (optionnel, 60frames par défaut)
 */
window.startAutoMove = function(config = {}) {
    window.currentAutoAction = {
        type: config.type || 'forward',
        stopRequested: false,
        lastJump: false,
        duration: config.duration || 60 * 16 // ~1 seconde en ms
    };
    
    // Nettoyer après la durée spécifiée
    if (config.duration) {
        setTimeout(() => {
            if (window.currentAutoAction.type === config.type && !window.currentAutoAction.stopRequested) {
                window.currentAutoAction.type = 'stop';
                window.currentAutoAction.stopRequested = true;
            }
        }, config.duration * 1000);
    }
};

/**
 * Arrête tous les mouvements automatiques
 */
window.stopAutoMove = function() {
    if (window.currentAutoAction) {
        window.currentAutoAction.type = 'stop';
        window.currentAutoAction.stopRequested = true;
        player.keyLeft.isDown = false;
        player.keyRight.isDown = false;
        player.walk = false;
        player.backWalk = false;
    }
};

// Nettoyer les actions automatiques à chaque frame pour éviter les accumulations
if (window.currentAutoAction && window.currentAutoAction.type === 'stop') {
    delete window.currentAutoAction;
}

/**
 * Méthode pour me déplacer le joueur seul (pour les tests)
 */
function autoTest(action) {
    if (!this.autoController) return;
    
    const timer = setInterval(() => {
        try {
            // Exécuter l'action de test
            action(this.autoController);
            
            // Si l'action retourne un booléen pour continuer/break
            if (action.returned !== false) {
                clearInterval(timer);
            }
        } catch (err) {
            console.error('Auto test error:', err);
            clearInterval(timer);
        }
    }, 1000 / 60); // 60 appels par seconde
    
    return timer;
}

/**
 * Arrête les mouvements automatiques
 */
function stopAutoTest() {
    if (this.autoController) {
        this.autoController.stop();
    }
}

function update(timer, delta) {
    // Appliquer les mouvements automatiques si nécessaire (pour tests)
    if (window.currentAutoAction) {
        const action = window.currentAutoAction;
        
        // Exécuter la boucle automatique selon l'action demandée
        const moveSteps = 60; // frames par seconde
        let step = 0;
        
        while (step < moveSteps && !action.stopRequested) {
            try {
                if (action.type === 'forward') {
                    player.keyLeft.isDown = true;
                    player.walk = true;
                    player.readInput();
                } else if (action.type === 'backward') {
                    player.keyRight.isDown = true;
                    player.backWalk = true;
                    player.readInput();
                } else if (action.type === 'jump') {
                    action.lastJump = true;
                    player.upJustDown = false; // Éviter double saut
                } else if (action.type === 'stop') {
                    action.stopRequested = true;
                    break;
                }
                
                step++;
            } catch (err) {
                console.error('Auto movement error:', err);
                break;
            }
        }
    }
    
    player.update(delta);
    currentLevel?.movingPlatforms?.forEach(platform => platform.update());
    currentLevel?.leviers?.forEach(levier => levier.update(player));
    currentLevel?.checkGoal();
    currentLevel?.enemies?.forEach(enemy => enemy.update(delta, currentLevel.map_layer_1));

    const cam = this.cameras.main;
    const vx = player.sprite.body.velocity.x;

    // transforme vitesse en direction fluide
    const dir = Phaser.Math.Clamp(vx / 200, -1, 1);
    const targetOffsetX = dir * 60;

    cam.followOffset.x = Phaser.Math.Linear(
        cam.followOffset.x,
        targetOffsetX,
        0.06
    );
}
