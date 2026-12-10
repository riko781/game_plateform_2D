import {IdleState,DashState,RespawnState,DeadState,WinnerState,JumpState,FallState,LandingState,WalkState } from './state/StateMachine';
import {CoreTiming,SPEED,RunMetric} from './core/GameplayConstants';

export class Player{
    upJustDown;
    upJustUp;
    dashJustDown;
    hitJustDown;
    wasGrounded = false;
    jumpBufferTimer = 0;
    coyoteTimer = 0;
    sprite;
    stateLockTimer = 0;
    direction;
    walk;
    backWalk;
    dashDirection;
    lastDirection;
    keyLeft;
    keyRight;
    keySpace;
    keyUp;
    keyDown;
    keyH;
    lastX = 0;
    distanceAccum = 0;
    walkFrame = 0;
    idleTimer = 0;
    idleFrame = 0;
    currentState;
    plateForm_5;
    scene;
    debugText;
    debugGraphics;
    lastStateName;
    airTime = 0;
    landingFlashTimer = 0;
    landingFlashDuration = 120;
    cameraOffsetX = 0;
    nextLevel;

    // === TOUCHES CLAVIER (clavier AZERTY) ===
    // ← Curseur gauche  : avancer (dKeyObject → keyLeft)
    // → Curseur droite  : reculer (qKeyObject → keyRight)
    // ↑ Curseur haut     : dash / boost (shiftKeyObject → keyUp)
    // Espace             : sauter (spaceKeyObject → keySpace)
    // H                  : attaquer (hKeyObject → keyH)

    constructor(scene,nextLevel){
        this.nextLevel = nextLevel;
        this.scene = scene;
        //world bounds
        scene.physics.world.setBounds(0, 0, 3000, 600);

        //game objects
        
        this.sprite = scene.physics.add.sprite(100, 100, 'player');
        this.sprite.setOrigin(0.5, 46 / 64);

        //hitbox colision autour du player
        this.sprite.body.setSize(18, 32);
        this.sprite.body.setOffset(22,15);

        // input - touches clavier directionnelles
        const cursors = scene.input.keyboard.createCursorKeys();
        this.keyLeft = cursors.left;    // ← curseur gauche
        this.keyRight = cursors.right;  // → curseur droite
        this.keySpace = cursors.space;  // espace pour sauter
        this.keyUp = cursors.up;        // ↑ dash (boost)
        this.keyDown = cursors.down;    // ↓ optionnel
        this.keyH = scene.input.keyboard.addKey("h");  // touche h pour attaquer

        //debug text
        this.debugText = scene.add.text(10,10,'', { 
            font: '14px',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 6, y: 4 },
        });

        
        this.debugText.setScrollFactor(0);
        this.debugText.setDepth(9999);

        //debug graphique
        this.debugGraphics = scene.add.graphics();
       
        //players state initialization
        this.currentState = new IdleState(this);

    }

    updateDebugText(delta){
        this.debugText.setText([
            `transition: ${this.lastStateName ?? 'N/A'} → ${this.currentState.constructor.name}`,
            `state: ${this.currentState.constructor.name}`,
            `airTime: ${this.airTime.toFixed(0)}`,
            `isGrounded: ${this.isGrounded}`,
            `velocity x: ${this.sprite.body.velocity.x.toFixed(1)}`,
            `velocity y: ${this.sprite.body.velocity.y.toFixed(1)}`,
            `coyoteTimer: ${this.coyoteTimer.toFixed(0)}`,
            `jumpBufferTimer: ${this.jumpBufferTimer.toFixed(0)}`,
            `direction: ${this.direction}`,
            `landTimer: ${this.currentState instanceof LandingState ? this.currentState.timer.toFixed(0) : 'N/A'}`,
            `fps: ${(1000 / delta).toFixed(0)}`,
        ]);
    }

    kill () {
        if(this.currentState instanceof DeadState) return; // déjà mort
        RunMetric.deaths ++;
        this.transitionTo(new DeadState(this));
    }

    win() {
        const completionTime = (performance.now() - RunMetric.levelStartTime) / 1000;

        console.log("LEVEL COMPLETE");
        console.log( "Time:", completionTime.toFixed(2), "s" );
        console.log( "Deaths:", RunMetric.deaths );

        if(this.currentState instanceof WinnerState) return; // déjà en train de respawn
        this.transitionTo(new WinnerState(this));
    }

    transitionTo(newState){
        this.lastStateName = this.currentState?.constructor.name;
        this.currentState?.exit?.(this);
        this.currentState = newState;
        this.currentState?.enter?.(this);
    }

    update(delta){
        this.isGrounded = this.sprite.body.blocked.down;
        const justLanded = this.isGrounded && !this.wasGrounded;
        /*
        if(justLanded){
            this.landingFlashTimer = this.landingFlashDuration;
            this.scene.cameras.main.flash(80, 255, 255, 255, true);
        }

        this.landingFlashTimer = Math.max(0, this.landingFlashTimer - delta);
        */
        this.readInput();
        this.updateTimers(delta);

        const nextState = this.currentState?.update(this,delta);

        if(nextState){
            this.transitionTo(nextState);
        }
         // L'ennemi est complètement sorti de la map
        if (
            this.sprite.body.right < (this.scene.physics.world.bounds.left+10) ||
            this.sprite.body.left > (this.scene.physics.world.bounds.right+10) ||
            this.sprite.body.top > (this.scene.physics.world.bounds.bottom-30)
        ) {
            this.kill();
            return false;
    }

       /* if (!this.sprite.body.blocked.left && this.sprite.x < 0) {
            this.kill();
        }
        */

        this.applyPhysics(delta);
        this.updateAnimation(delta);
        this.wasGrounded = this.sprite.body.blocked.down;

        //debug
        //this.updateDebugText(delta);
       // this.debugGraphics.clear();
        this.debugGraphics.lineStyle(2, this.isGrounded ? 0x00ff00 : 0xff0000);
        this.debugGraphics.strokeRect(this.sprite.body.x, this.sprite.body.y, this.sprite.body.width, this.sprite.body.height);

        if (this.landingFlashTimer > 0) {
            const progress =
                this.landingFlashTimer / this.landingFlashDuration;

            const radius = 20 * (1 - progress);

            /*this.debugGraphics.lineStyle(
                2,
                0xffff00,
                progress
            );*/

            this.debugGraphics.strokeCircle(
                this.sprite.body.center.x,
                this.sprite.body.bottom,
                radius
            );
        }

        const centerX = this.sprite.body.center.x;
        const centerY = this.sprite.body.center.y;
        //this.debugGraphics.lineStyle(2, 0x00ffff);
        this.debugGraphics.lineBetween(centerX, centerY, centerX + this.sprite.body.velocity.x * 0.2, centerY + this.sprite.body.velocity.y * 0.2);
        
    }

    readInput(){
        // lire l'état des touches clavier
        this.walk = this.keyRight.isDown;      // → avancer
        this.backWalk = this.keyLeft.isDown;    // ← reculer

        this.upJustDown = Phaser.Input.Keyboard.JustDown(this.keySpace);   // espace sauté
        this.upJustUp = Phaser.Input.Keyboard.JustUp(this.keySpace);

        this.dashJustDown = Phaser.Input.Keyboard.JustDown(this.keyUp);   // ↑ dash
        this.hitJustDown = Phaser.Input.Keyboard.JustDown(this.keyH);     // h attaque
    }
    
    applyHorizontalMovement(delta) {
        if(this.currentState instanceof DeadState) return; // déjà mort
        if(this.currentState instanceof DashState) return; // DashState gère sa propre vitesse horizontale

        this.direction = this.walk ? 1 : this.backWalk ? -1 : 0;

        // Utiliser le movement buffer pour une décelération fluide (comme coyote time horizontal)
        const isMoving = this.movementBufferTimer > 0;
        
        // Si on n'est pas en train de bouger (relâché depuis movementBuffer ms) et qu'on veut s'arrêter
        if (!isMoving && this.direction === 0) {
            // Friction constante douce - comme le saut
            const friction = 0.92; // Douce friction par frame ~ 8% de réduction à la seconde
            this.sprite.body.velocity.x *= friction;
            // Arrêter complètement quand c'est assez petit
            if (Math.abs(this.sprite.body.velocity.x) < 1) {
                this.sprite.body.velocity.x = 0;
            }
            return;
        }

        const targetSpeed = this.direction * SPEED;
        
        // Accélération/décelération fluide - valeurs ajustées pour un mouvement "souple"
        const acceleration = this.isGrounded ? 0.10 : 0.05; // Plus doux au sol (0.10 vs 0.12)
        const deceleration = this.isGrounded ? 0.07 : 0.035; // Encore plus doux

        const velocityX = this.sprite.body.velocity.x;

        // Transition fluide avec delta pour la précision temporelle
        if (Math.abs(velocityX - targetSpeed) < Math.abs(this.direction) * SPEED * acceleration * delta) {
            this.sprite.body.velocity.x = targetSpeed;
        } else if (this.direction === 0) {
            // Stop progressive - friction douce constante
            const frictionPerFrame = 0.92; // ~8% de réduction par seconde, pas par frame
            this.sprite.body.velocity.x *= frictionPerFrame;
            
            // Arrêter complètement quand c'est assez petit
            if (Math.abs(this.sprite.body.velocity.x) < 1) {
                this.sprite.body.velocity.x = 0;
            }
        } else {
            // Changement de direction - boost un peu plus agressif
            const turnBoost =
                Math.sign(velocityX) !== 0 &&
                Math.sign(velocityX) !== Math.sign(targetSpeed)
                    ? 1.3 // Plus doux (1.3 vs 1.4)
                    : 1;
            
            const finalAcceleration = acceleration * turnBoost;

            this.sprite.body.velocity.x = Phaser.Math.Linear(velocityX, targetSpeed, finalAcceleration);
        }
        
        this.lastDirection = this.direction;
        this.sprite.setFlipX(this.direction === -1);
    }

    applyPhysics(delta){
        return this.applyHorizontalMovement(delta);
    }

    updateTimers(delta){
        //initializations Timers
        if(this.upJustDown){
            this.jumpBufferTimer = CoreTiming.movement.jumpBuffer;
        }else{
            this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
        }
        //Coyote Time
        if(this.isGrounded){
            this.coyoteTimer = CoreTiming.movement.coyote;
        }else{
            this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
        }
        //Movement Buffer pour déplacement fluide (comme coyote time mais horizontal)
        if(this.keyLeft.isDown || this.keyRight.isDown){
            this.movementBufferTimer = CoreTiming.movement.movementBuffer;
        }else{
            this.movementBufferTimer = Math.max(0, this.movementBufferTimer - delta);
        }
    }

   

    updateAnimation(delta){
        if (Math.abs(this.sprite.body.velocity.x) > 5) {
            const dx = Math.abs(this.sprite.x - this.lastX);
            this.lastX = this.sprite.x;

            this.distanceAccum += dx;

            if (this.distanceAccum >= 10) {
                this.distanceAccum = 0;

                this.walkFrame = (this.walkFrame + 1) % 4;
                this.sprite.setFrame(4 + this.walkFrame);
            }
            return;
        }

        if(this.currentState instanceof IdleState){
            this.idleTimer += delta;

            while(this.idleTimer >= 300){
                this.idleTimer -= 300;

                this.idleFrame = (this.idleFrame + 1) % 3;
                this.sprite.setFrame(this.idleFrame);
            }
            return;
        }
    }
}