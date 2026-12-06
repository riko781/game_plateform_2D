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

/**
 * Fonction pour déplacer le joueur vers une position cible précise (pour tests)
 */
window.moveToX = function(targetX, speedOverride = null) {
    console.log(`🎯 Se déplacer vers X=${targetX}...`);
    
    // Calculer la direction nécessaire
    const currentX = player.sprite.x;
    if (targetX < currentX) {
        player.keyLeft.isDown = true; // ← pour aller à gauche (valeur X plus petite)
        window.currentAutoAction.type = 'moveToX';
        return { success: true, direction: 'left' };
    } else if (targetX > currentX) {
        player.keyRight.isDown = true; // → pour aller à droite (valeur X plus grande)
        window.currentAutoAction.type = 'moveToX';
        return { success: true, direction: 'right' };
    }
    
    return { success: false, message: 'Déjà à la bonne position X !' };
};

/**
 * Fonction pour sauter à une hauteur précise (pour tests)
 */
window.jumpToHeight = function(targetY) {
    console.log(`🚀 Sauter vers Y=${targetY}...`);
    
    const currentY = player.sprite.y;
    const justLanded = player.isGrounded && !player.wasGrounded;
    
    if (!player.isGrounded || justLanded) {
        console.log("⚠️  Le joueur doit être au sol pour sauter !");
        return false;
    }
    
    // Sauter (Espace)
    player.keySpace.isDown = true;
    window.currentAutoAction.lastJump = true;
    console.log("✅ SAUT DEMARRÉ !");
    return true;
};

/**
 * Fonction pour un dash vers une position cible
 */
window.dashToPosition = function(targetDirection) {
    console.log(`⚡ Dash ${targetDirection === 'forward' ? 'AVANT' : targetDirection === 'backward' ? 'ARRIÈRE' : targetDirection}...`);
    
    const currentX = player.sprite.x;
    const currentY = player.sprite.y;
    
    // Vérifier si on peut dashing (pas en l'air, pas déjà en dash)
    if (!player.isGrounded || player.currentState instanceof DashState) {
        console.log("⚠️  Impossible de dasher !");
        return false;
    }
    
    // Appuyer sur ↑ pour dasher
    player.keyUp.isDown = true;
    window.currentAutoAction.type = 'dash';
    console.log("✅ DASH DEMARRÉ !");
    return true;
};

/**
 * Fonction pour attaquer vers une position cible (déplace le joueur légèrement)
 */
window.attackAtPosition = function(targetX, targetY) {
    console.log(`🗡️  Attaquer vers X=${targetX}, Y=${targetY}...`);
    
    // Déplacer un peu vers la cible avant d'attaquer
    const currentX = player.sprite.x;
    
    if (targetX < currentX - 10) {
        player.keyLeft.isDown = true;
    } else if (targetX > currentX + 10) {
        player.keyRight.isDown = true;
    }
    
    // Attaquer après un petit délai
    setTimeout(() => {
        player.keyH.isDown = true;
        console.log("⚔️  ATTAQUE LANCÉE !");
    }, 300); // Attendre 300ms avant d'attaquer
    
    return true;
};

/**
 * Fonction pour se déplacer en "L" (gauche puis haut pour atteindre une position)
 */
window.moveInLShape = function(targetX, targetY) {
    console.log(`📐 Trajectoire en L vers X=${targetX}, Y=${targetY}...`);
    
    const currentX = player.sprite.x;
    const currentY = player.sprite.y;
    
    // Déplacer horizontalement d'abord
    if (targetX < currentX) {
        player.keyLeft.isDown = true;
        window.currentAutoAction.type = 'moveToX';
    } else if (targetX > currentX) {
        player.keyRight.isDown = true;
        window.currentAutoAction.type = 'moveToX';
    }
    
    return { success: true, message: "Déplacement horizontal en cours..." };
};

/**
 * Fonction pour suivre le curseur de la souris (approximatif)
 */
window.followMouse = function(mouseX, mouseY) {
    console.log(`👁️  Suivre la souris : X=${mouseX}, Y=${mouseY}...`);
    
    // Convertir les coordonnées de la souris en coordonnées de jeu approximatives
    const gameWidth = this.scene.physics.world.bounds.width;
    const gameHeight = this.scene.physics.world.bounds.height;
    const scaleX = gameWidth / window.innerWidth;
    const scaleY = gameHeight / window.innerHeight;
    
    const targetX = mouseX * scaleX;
    const targetY = mouseY * scaleY;
    
    // On utilise moveInLShape pour l'approximation
    return window.moveInLShape(targetX, targetY);
};

/**
 * Fonction pour un mouvement en zig-zag (test de fluidité)
 */
window.zigZagMove = function(x1, y1, x2, y2, speed = null) {
    console.log(`🚶 Zig-Zag entre ${x1},${y1} et ${x2},${y2}...`);
    
    // Déplacer vers la première position
    window.moveToX(x1);
    
    return { 
        success: true, 
        message: "Prêt pour le zig-zag !",
        start: {x: x1, y: y1},
        end: {x: x2, y: y2}
    };
};

/**
 * Fonction pour un movement précis à une vitesse spécifique
 */
window.movePrecisely = function(distance, speedMs) {
    console.log(`📏 Déplacer de ${distance}px pendant ${speedMs}ms...`);
    
    const durationMs = speedMs || 2000; // Par défaut 2 secondes
    
    if (distance > 50) {
        window.startAutoMove({ type: 'forward', duration: Math.max(30, distance / SPEED * 1000) });
        return { success: true, direction: 'right' };
    } else if (distance < -50) {
        window.startAutoMove({ type: 'backward', duration: Math.max(30, Math.abs(distance) / SPEED * 1000) });
        return { success: true, direction: 'left' };
    } else {
        return { success: false, message: "Distance trop faible pour ce mouvement !" };
    }
};

/**
 * Fonction pour bouger librement en direct (mode "main virtuelle")
 */
window.setVirtualKeyboard = function(enabled) {
    console.log(enabled ? "🎹 Clavier virtuel ACTIVÉ" : "🔕 Clavier virtuel DÉACTIVÉ");
    
    if (enabled) {
        window.currentAutoAction.type = 'virtual';
        return true;
    } else {
        window.stopAutoMove();
        return true;
    }
};

/**
 * Exposez toutes les fonctions sur PlayerTestAPI pour un accès centralisé
 */
window.PlayerTestAPI.moveToX = moveToX;
window.PlayerTestAPI.jumpToHeight = jumpToHeight;
window.PlayerTestAPI.dashToPosition = dashToPosition;
window.PlayerTestAPI.attackAtPosition = attackAtPosition;
window.PlayerTestAPI.moveInLShape = moveInLShape;
window.PlayerTestAPI.followMouse = followMouse;
window.PlayerTestAPI.zigZagMove = zigZagMove;
window.PlayerTestAPI.movePrecisely = movePrecisely;
window.PlayerTestAPI.setVirtualKeyboard = setVirtualKeyboard;

console.log("✅ Fonctions avancées ajoutées à PlayerTestAPI !");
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
