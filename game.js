const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_CONFIG = {
    PLAYER_SPEED: 4,
    PLAYER_SIZE: 20,
    PLAYER_MAX_HEALTH: 100,
    ZOMBIE_BASE_SPEED: 1.5,
    ZOMBIE_BASE_HEALTH: 30,
    WAVE_DELAY: 3000,
    MAX_WAVES: 10,
    TILE_SIZE: 40
};

const WEAPONS = {
    pistol: {
        name: '手枪',
        damage: 15,
        fireRate: 250,
        bulletSpeed: 12,
        bulletSize: 4,
        ammo: Infinity,
        maxAmmo: Infinity,
        spread: 0.02,
        color: '#ffff00',
        kickback: 2
    },
    shotgun: {
        name: '霰弹枪',
        damage: 8,
        fireRate: 600,
        bulletSpeed: 10,
        bulletSize: 3,
        ammo: 20,
        maxAmmo: 20,
        spread: 0.15,
        pellets: 5,
        color: '#ff9900',
        kickback: 5
    },
    smg: {
        name: '冲锋枪',
        damage: 8,
        fireRate: 80,
        bulletSpeed: 14,
        bulletSize: 3,
        ammo: 50,
        maxAmmo: 50,
        spread: 0.08,
        color: '#00ffff',
        kickback: 1
    },
    rifle: {
        name: '步枪',
        damage: 35,
        fireRate: 500,
        bulletSpeed: 18,
        bulletSize: 5,
        ammo: 15,
        maxAmmo: 15,
        spread: 0.01,
        color: '#ff00ff',
        kickback: 4,
        piercing: true
    }
};

const ZOMBIE_TYPES = {
    normal: {
        name: '普通僵尸',
        speed: 1,
        health: 30,
        damage: 10,
        size: 18,
        color: '#00ff00',
        points: 10
    },
    fast: {
        name: '疾速僵尸',
        speed: 2.2,
        health: 20,
        damage: 8,
        size: 15,
        color: '#ffff00',
        points: 15
    },
    tank: {
        name: '重装僵尸',
        speed: 0.6,
        health: 100,
        damage: 25,
        size: 28,
        color: '#ff6600',
        points: 30
    },
    spitter: {
        name: '喷射僵尸',
        speed: 0.8,
        health: 40,
        damage: 15,
        size: 20,
        color: '#00ffff',
        points: 20,
        ranged: true,
        attackRange: 200
    }
};

const POWERUP_TYPES = {
    health: {
        name: '生命补给',
        color: '#ff0000',
        effect: 'health',
        value: 30,
        duration: 0
    },
    ammo: {
        name: '弹药补给',
        color: '#ff9900',
        effect: 'ammo',
        value: 0,
        duration: 0
    },
    speedBoost: {
        name: '速度提升',
        color: '#00ffff',
        effect: 'speedBoost',
        value: 1.5,
        duration: 10000
    },
    damageBoost: {
        name: '伤害提升',
        color: '#ff00ff',
        effect: 'damageBoost',
        value: 1.5,
        duration: 10000
    },
    shield: {
        name: '护盾',
        color: '#00ff00',
        effect: 'shield',
        value: 50,
        duration: 0
    }
};

let gameState = {
    running: false,
    score: 0,
    wave: 1,
    zombiesRemaining: 0,
    waveInProgress: false,
    player: null,
    zombies: [],
    bullets: [],
    enemyBullets: [],
    powerups: [],
    particles: [],
    obstacles: [],
    interactables: [],
    keys: {},
    mouse: { x: 0, y: 0, down: false },
    lastShot: 0,
    camera: { x: 0, y: 0 },
    mapWidth: 1600,
    mapHeight: 1200,
    activePowerups: {},
    screenShake: { intensity: 0, duration: 0 }
};

function generateMap() {
    gameState.obstacles = [];
    gameState.interactables = [];
    
    const wallThickness = 20;
    
    gameState.obstacles.push({ x: 0, y: 0, width: gameState.mapWidth, height: wallThickness, color: '#1a1a2e' });
    gameState.obstacles.push({ x: 0, y: gameState.mapHeight - wallThickness, width: gameState.mapWidth, height: wallThickness, color: '#1a1a2e' });
    gameState.obstacles.push({ x: 0, y: 0, width: wallThickness, height: gameState.mapHeight, color: '#1a1a2e' });
    gameState.obstacles.push({ x: gameState.mapWidth - wallThickness, y: 0, width: wallThickness, height: gameState.mapHeight, color: '#1a1a2e' });
    
    const roomLayouts = [
        { x: 200, y: 100, width: 150, height: 20 },
        { x: 400, y: 200, width: 20, height: 150 },
        { x: 500, y: 400, width: 200, height: 20 },
        { x: 800, y: 150, width: 20, height: 250 },
        { x: 1000, y: 300, width: 150, height: 20 },
        { x: 300, y: 600, width: 20, height: 200 },
        { x: 600, y: 700, width: 200, height: 20 },
        { x: 900, y: 600, width: 20, height: 150 },
        { x: 1200, y: 400, width: 200, height: 20 },
        { x: 200, y: 900, width: 150, height: 20 },
        { x: 700, y: 900, width: 20, height: 200 },
        { x: 1000, y: 800, width: 200, height: 20 }
    ];
    
    roomLayouts.forEach(room => {
        gameState.obstacles.push({ ...room, color: '#16213e' });
    });
    
    gameState.interactables.push({
        x: 400, y: 500,
        type: 'ammoStation',
        name: '弹药补给站',
        width: 40, height: 40,
        color: '#ff9900',
        cooldown: 0,
        maxCooldown: 15000
    });
    
    gameState.interactables.push({
        x: 800, y: 600,
        type: 'healthStation',
        name: '医疗站',
        width: 40, height: 40,
        color: '#ff0000',
        cooldown: 0,
        maxCooldown: 20000
    });
    
    gameState.interactables.push({
        x: 1200, y: 300,
        type: 'weaponCrate',
        name: '武器箱',
        width: 40, height: 40,
        color: '#00ffff',
        opened: false
    });
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = GAME_CONFIG.PLAYER_SIZE;
        this.angle = 0;
        this.health = GAME_CONFIG.PLAYER_MAX_HEALTH;
        this.maxHealth = GAME_CONFIG.PLAYER_MAX_HEALTH;
        this.weapons = {
            pistol: { ...WEAPONS.pistol, unlocked: true },
            shotgun: { ...WEAPONS.shotgun, unlocked: false },
            smg: { ...WEAPONS.smg, unlocked: false },
            rifle: { ...WEAPONS.rifle, unlocked: false }
        };
        this.currentWeapon = 'pistol';
        this.speedMultiplier = 1;
        this.damageMultiplier = 1;
        this.shield = 0;
        this.invincible = false;
    }
    
    update() {
        let dx = 0, dy = 0;
        
        if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) dy -= 1;
        if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) dy += 1;
        if (gameState.keys['KeyA'] || gameState.keys['ArrowLeft']) dx -= 1;
        if (gameState.keys['KeyD'] || gameState.keys['ArrowRight']) dx += 1;
        
        if (dx !== 0 && dy !== 0) {
            const mag = Math.sqrt(dx * dx + dy * dy);
            dx /= mag;
            dy /= mag;
        }
        
        const speed = GAME_CONFIG.PLAYER_SPEED * this.speedMultiplier;
        const newX = this.x + dx * speed;
        const newY = this.y + dy * speed;
        
        if (!this.checkCollision(newX, this.y)) this.x = newX;
        if (!this.checkCollision(this.x, newY)) this.y = newY;
        
        this.x = Math.max(this.radius, Math.min(gameState.mapWidth - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(gameState.mapHeight - this.radius, this.y));
        
        const worldMouseX = gameState.mouse.x + gameState.camera.x;
        const worldMouseY = gameState.mouse.y + gameState.camera.y;
        this.angle = Math.atan2(worldMouseY - this.y, worldMouseX - this.x);
        
        if (gameState.mouse.down) {
            this.shoot();
        }
    }
    
    checkCollision(x, y) {
        for (const obstacle of gameState.obstacles) {
            if (this.circleRectCollision(x, y, this.radius, obstacle)) {
                return true;
            }
        }
        return false;
    }
    
    circleRectCollision(cx, cy, radius, rect) {
        const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
        const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
        const dx = cx - closestX;
        const dy = cy - closestY;
        return (dx * dx + dy * dy) < (radius * radius);
    }
    
    shoot() {
        const weapon = this.weapons[this.currentWeapon];
        const now = Date.now();
        
        if (now - gameState.lastShot < weapon.fireRate) return;
        if (weapon.ammo <= 0 && weapon.ammo !== Infinity) return;
        
        gameState.lastShot = now;
        if (weapon.ammo !== Infinity) weapon.ammo--;
        
        const pellets = weapon.pellets || 1;
        
        for (let i = 0; i < pellets; i++) {
            const spread = (Math.random() - 0.5) * weapon.spread * 2;
            const bulletAngle = this.angle + spread;
            
            gameState.bullets.push({
                x: this.x + Math.cos(this.angle) * (this.radius + 10),
                y: this.y + Math.sin(this.angle) * (this.radius + 10),
                vx: Math.cos(bulletAngle) * weapon.bulletSpeed,
                vy: Math.sin(bulletAngle) * weapon.bulletSpeed,
                damage: weapon.damage * this.damageMultiplier,
                radius: weapon.bulletSize,
                color: weapon.color,
                piercing: weapon.piercing || false,
                hitEnemies: []
            });
            
            for (let j = 0; j < 3; j++) {
                gameState.particles.push({
                    x: this.x + Math.cos(this.angle) * (this.radius + 10),
                    y: this.y + Math.sin(this.angle) * (this.radius + 10),
                    vx: Math.cos(bulletAngle + (Math.random() - 0.5)) * (3 + Math.random() * 3),
                    vy: Math.sin(bulletAngle + (Math.random() - 0.5)) * (3 + Math.random() * 3),
                    life: 150,
                    maxLife: 150,
                    color: weapon.color,
                    size: 2 + Math.random() * 2
                });
            }
        }
        
        this.x -= Math.cos(this.angle) * weapon.kickback;
        this.y -= Math.sin(this.angle) * weapon.kickback;
        
        gameState.screenShake.intensity = Math.min(5, weapon.kickback * 0.5);
        gameState.screenShake.duration = 100;
        
        updateUI();
    }
    
    switchWeapon(direction) {
        const weaponKeys = Object.keys(this.weapons).filter(k => this.weapons[k].unlocked);
        let currentIndex = weaponKeys.indexOf(this.currentWeapon);
        
        if (direction === 'next') {
            currentIndex = (currentIndex + 1) % weaponKeys.length;
        } else {
            currentIndex = (currentIndex - 1 + weaponKeys.length) % weaponKeys.length;
        }
        
        this.currentWeapon = weaponKeys[currentIndex];
        updateUI();
    }
    
    takeDamage(damage) {
        if (this.invincible) return;
        
        if (this.shield > 0) {
            const shieldDamage = Math.min(this.shield, damage);
            this.shield -= shieldDamage;
            damage -= shieldDamage;
            
            for (let i = 0; i < 5; i++) {
                gameState.particles.push({
                    x: this.x,
                    y: this.y,
                    vx: (Math.random() - 0.5) * 5,
                    vy: (Math.random() - 0.5) * 5,
                    life: 300,
                    maxLife: 300,
                    color: '#00ff00',
                    size: 3
                });
            }
        }
        
        if (damage > 0) {
            this.health -= damage;
            gameState.screenShake.intensity = 10;
            gameState.screenShake.duration = 200;
            
            for (let i = 0; i < 10; i++) {
                gameState.particles.push({
                    x: this.x,
                    y: this.y,
                    vx: (Math.random() - 0.5) * 8,
                    vy: (Math.random() - 0.5) * 8,
                    life: 400,
                    maxLife: 400,
                    color: '#ff0000',
                    size: 4
                });
            }
        }
        
        this.invincible = true;
        setTimeout(() => this.invincible = false, 500);
        
        updateUI();
        
        if (this.health <= 0) {
            gameOver();
        }
    }
    
    draw() {
        ctx.save();
        ctx.translate(this.x - gameState.camera.x, this.y - gameState.camera.y);
        ctx.rotate(this.angle);
        
        if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        if (this.shield > 0) {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.5;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#4a90d9';
        ctx.fill();
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(0, -3, this.radius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = '#87ceeb';
        ctx.fill();
        ctx.strokeStyle = '#5c9fd4';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        const weapon = this.weapons[this.currentWeapon];
        ctx.fillStyle = '#666';
        ctx.fillRect(this.radius * 0.5, -4, this.radius * 0.8, 8);
        ctx.fillStyle = '#444';
        ctx.fillRect(this.radius * 0.5 + this.radius * 0.6, -3, this.radius * 0.3, 6);
        
        ctx.restore();
    }
}

class Zombie {
    constructor(x, y, type = 'normal') {
        this.x = x;
        this.y = y;
        this.type = type;
        const config = ZOMBIE_TYPES[type];
        this.speed = config.speed * GAME_CONFIG.ZOMBIE_BASE_SPEED;
        this.health = config.health;
        this.maxHealth = config.health;
        this.damage = config.damage;
        this.radius = config.size;
        this.color = config.color;
        this.points = config.points;
        this.ranged = config.ranged || false;
        this.attackRange = config.attackRange || 0;
        this.angle = 0;
        this.lastAttack = 0;
        this.attackCooldown = this.ranged ? 2000 : 1000;
        this.wobble = Math.random() * Math.PI * 2;
        this.stunned = 0;
    }
    
    update() {
        if (this.stunned > 0) {
            this.stunned--;
            return;
        }
        
        const dx = gameState.player.x - this.x;
        const dy = gameState.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        this.angle = Math.atan2(dy, dx);
        
        this.wobble += 0.1;
        
        const now = Date.now();
        
        if (this.ranged && distance < this.attackRange && distance > 50) {
            if (now - this.lastAttack > this.attackCooldown) {
                this.rangedAttack();
                this.lastAttack = now;
            }
        } else if (distance > this.radius + gameState.player.radius) {
            const moveX = (dx / distance) * this.speed;
            const moveY = (dy / distance) * this.speed;
            
            const wobbleAmount = 0.3;
            const finalX = this.x + moveX + Math.sin(this.wobble) * wobbleAmount;
            const finalY = this.y + moveY + Math.cos(this.wobble) * wobbleAmount;
            
            if (!this.checkCollision(finalX, this.y)) this.x = finalX;
            if (!this.checkCollision(this.x, finalY)) this.y = finalY;
        } else {
            if (now - this.lastAttack > this.attackCooldown) {
                gameState.player.takeDamage(this.damage);
                this.lastAttack = now;
            }
        }
    }
    
    checkCollision(x, y) {
        for (const obstacle of gameState.obstacles) {
            const closestX = Math.max(obstacle.x, Math.min(x, obstacle.x + obstacle.width));
            const closestY = Math.max(obstacle.y, Math.min(y, obstacle.y + obstacle.height));
            const dx = x - closestX;
            const dy = y - closestY;
            if ((dx * dx + dy * dy) < (this.radius * this.radius)) {
                return true;
            }
        }
        return false;
    }
    
    rangedAttack() {
        gameState.enemyBullets.push({
            x: this.x + Math.cos(this.angle) * this.radius,
            y: this.y + Math.sin(this.angle) * this.radius,
            vx: Math.cos(this.angle) * 5,
            vy: Math.sin(this.angle) * 5,
            damage: this.damage,
            radius: 8,
            color: '#00ffff'
        });
    }
    
    takeDamage(damage) {
        this.health -= damage;
        this.stunned = 5;
        
        for (let i = 0; i < 5; i++) {
            gameState.particles.push({
                x: this.x,
                y: this.y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 200,
                maxLife: 200,
                color: this.color,
                size: 3
            });
        }
        
        if (this.health <= 0) {
            this.die();
            return true;
        }
        return false;
    }
    
    die() {
        gameState.score += this.points;
        gameState.zombiesRemaining--;
        
        for (let i = 0; i < 15; i++) {
            const angle = (Math.PI * 2 / 15) * i;
            gameState.particles.push({
                x: this.x,
                y: this.y,
                vx: Math.cos(angle) * (3 + Math.random() * 3),
                vy: Math.sin(angle) * (3 + Math.random() * 3),
                life: 500,
                maxLife: 500,
                color: this.color,
                size: 5 + Math.random() * 4
            });
        }
        
        if (Math.random() < 0.15) {
            spawnPowerup(this.x, this.y);
        }
        
        updateUI();
        
        if (gameState.zombiesRemaining <= 0 && gameState.waveInProgress) {
            gameState.waveInProgress = false;
            setTimeout(startNextWave, GAME_CONFIG.WAVE_DELAY);
        }
    }
    
    draw() {
        ctx.save();
        ctx.translate(this.x - gameState.camera.x, this.y - gameState.camera.y);
        ctx.rotate(this.angle);
        
        ctx.beginPath();
        ctx.ellipse(0, 0, this.radius, this.radius * 0.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(this.radius * 0.4, -this.radius * 0.25, 3, 0, Math.PI * 2);
        ctx.arc(this.radius * 0.4, this.radius * 0.25, 3, 0, Math.PI * 2);
        ctx.fill();
        
        if (this.health < this.maxHealth) {
            const barWidth = this.radius * 2;
            const barHeight = 4;
            const healthPercent = this.health / this.maxHealth;
            
            ctx.fillStyle = '#333';
            ctx.fillRect(-barWidth / 2, -this.radius - 10, barWidth, barHeight);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(-barWidth / 2, -this.radius - 10, barWidth * healthPercent, barHeight);
        }
        
        ctx.restore();
    }
}

function spawnPowerup(x, y) {
    const types = Object.keys(POWERUP_TYPES);
    const type = types[Math.floor(Math.random() * types.length)];
    const config = POWERUP_TYPES[type];
    
    gameState.powerups.push({
        x: x,
        y: y,
        type: type,
        ...config,
        radius: 15,
        bobOffset: Math.random() * Math.PI * 2
    });
}

function updatePowerups() {
    for (let i = gameState.powerups.length - 1; i >= 0; i--) {
        const powerup = gameState.powerups[i];
        powerup.bobOffset += 0.05;
        
        const dx = gameState.player.x - powerup.x;
        const dy = gameState.player.y - powerup.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < gameState.player.radius + powerup.radius) {
            applyPowerup(powerup);
            gameState.powerups.splice(i, 1);
        }
    }
    
    const now = Date.now();
    for (const [key, powerup] of Object.entries(gameState.activePowerups)) {
        if (powerup.endTime && now > powerup.endTime) {
            removePowerup(key);
        }
    }
}

function applyPowerup(powerup) {
    switch (powerup.effect) {
        case 'health':
            gameState.player.health = Math.min(gameState.player.maxHealth, gameState.player.health + powerup.value);
            break;
        case 'ammo':
            for (const [name, weapon] of Object.entries(gameState.player.weapons)) {
                if (weapon.unlocked && weapon.ammo !== Infinity) {
                    weapon.ammo = weapon.maxAmmo;
                }
            }
            break;
        case 'speedBoost':
            gameState.player.speedMultiplier = powerup.value;
            gameState.activePowerups.speedBoost = {
                endTime: Date.now() + powerup.duration,
                originalValue: 1
            };
            break;
        case 'damageBoost':
            gameState.player.damageMultiplier = powerup.value;
            gameState.activePowerups.damageBoost = {
                endTime: Date.now() + powerup.duration,
                originalValue: 1
            };
            break;
        case 'shield':
            gameState.player.shield = powerup.value;
            break;
    }
    
    for (let i = 0; i < 10; i++) {
        gameState.particles.push({
            x: powerup.x,
            y: powerup.y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 300,
            maxLife: 300,
            color: powerup.color,
            size: 4
        });
    }
    
    updateUI();
}

function removePowerup(key) {
    switch (key) {
        case 'speedBoost':
            gameState.player.speedMultiplier = 1;
            break;
        case 'damageBoost':
            gameState.player.damageMultiplier = 1;
            break;
    }
    delete gameState.activePowerups[key];
    updateUI();
}

function drawPowerups() {
    for (const powerup of gameState.powerups) {
        const bobY = Math.sin(powerup.bobOffset) * 3;
        
        ctx.save();
        ctx.translate(powerup.x - gameState.camera.x, powerup.y - gameState.camera.y + bobY);
        
        ctx.beginPath();
        ctx.arc(0, 0, powerup.radius + 5, 0, Math.PI * 2);
        ctx.fillStyle = powerup.color + '33';
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(0, 0, powerup.radius, 0, Math.PI * 2);
        ctx.fillStyle = powerup.color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        let icon = '?';
        switch (powerup.effect) {
            case 'health': icon = '+'; break;
            case 'ammo': icon = '•'; break;
            case 'speedBoost': icon = '»'; break;
            case 'damageBoost': icon = '×'; break;
            case 'shield': icon = '◇'; break;
        }
        ctx.fillText(icon, 0, 0);
        
        ctx.restore();
    }
}

function updateBullets() {
    for (let i = gameState.bullets.length - 1; i >= 0; i--) {
        const bullet = gameState.bullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        
        let hitWall = false;
        for (const obstacle of gameState.obstacles) {
            const closestX = Math.max(obstacle.x, Math.min(bullet.x, obstacle.x + obstacle.width));
            const closestY = Math.max(obstacle.y, Math.min(bullet.y, obstacle.y + obstacle.height));
            const dx = bullet.x - closestX;
            const dy = bullet.y - closestY;
            if ((dx * dx + dy * dy) < (bullet.radius * bullet.radius)) {
                hitWall = true;
                break;
            }
        }
        
        if (hitWall && !bullet.piercing) {
            for (let j = 0; j < 3; j++) {
                gameState.particles.push({
                    x: bullet.x,
                    y: bullet.y,
                    vx: (Math.random() - 0.5) * 4,
                    vy: (Math.random() - 0.5) * 4,
                    life: 150,
                    maxLife: 150,
                    color: bullet.color,
                    size: 2
                });
            }
            gameState.bullets.splice(i, 1);
            continue;
        }
        
        for (let j = gameState.zombies.length - 1; j >= 0; j--) {
            const zombie = gameState.zombies[j];
            const dx = bullet.x - zombie.x;
            const dy = bullet.y - zombie.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < bullet.radius + zombie.radius) {
                if (bullet.piercing) {
                    if (!bullet.hitEnemies.includes(j)) {
                        bullet.hitEnemies.push(j);
                        if (zombie.takeDamage(bullet.damage)) {
                            gameState.zombies.splice(j, 1);
                        }
                    }
                } else {
                    if (zombie.takeDamage(bullet.damage)) {
                        gameState.zombies.splice(j, 1);
                    }
                    gameState.bullets.splice(i, 1);
                    break;
                }
            }
        }
        
        if (bullet.x < 0 || bullet.x > gameState.mapWidth || 
            bullet.y < 0 || bullet.y > gameState.mapHeight) {
            gameState.bullets.splice(i, 1);
        }
    }
    
    for (let i = gameState.enemyBullets.length - 1; i >= 0; i--) {
        const bullet = gameState.enemyBullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        
        const dx = bullet.x - gameState.player.x;
        const dy = bullet.y - gameState.player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < bullet.radius + gameState.player.radius) {
            gameState.player.takeDamage(bullet.damage);
            gameState.enemyBullets.splice(i, 1);
            continue;
        }
        
        if (bullet.x < 0 || bullet.x > gameState.mapWidth || 
            bullet.y < 0 || bullet.y > gameState.mapHeight) {
            gameState.enemyBullets.splice(i, 1);
        }
    }
}

function drawBullets() {
    for (const bullet of gameState.bullets) {
        ctx.save();
        ctx.translate(bullet.x - gameState.camera.x, bullet.y - gameState.camera.y);
        
        ctx.beginPath();
        ctx.arc(0, 0, bullet.radius, 0, Math.PI * 2);
        ctx.fillStyle = bullet.color;
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const angle = Math.atan2(bullet.vy, bullet.vx);
        ctx.lineTo(-Math.cos(angle) * 10, -Math.sin(angle) * 10);
        ctx.strokeStyle = bullet.color + '88';
        ctx.lineWidth = bullet.radius;
        ctx.stroke();
        
        ctx.restore();
    }
    
    for (const bullet of gameState.enemyBullets) {
        ctx.save();
        ctx.translate(bullet.x - gameState.camera.x, bullet.y - gameState.camera.y);
        
        ctx.beginPath();
        ctx.arc(0, 0, bullet.radius, 0, Math.PI * 2);
        ctx.fillStyle = bullet.color;
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(0, 0, bullet.radius + 3, 0, Math.PI * 2);
        ctx.strokeStyle = bullet.color + '66';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.restore();
    }
}

function updateParticles() {
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
        const p = gameState.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.life--;
        
        if (p.life <= 0) {
            gameState.particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    for (const p of gameState.particles) {
        const alpha = p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x - gameState.camera.x, p.y - gameState.camera.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function spawnWave(waveNumber) {
    const baseCount = 5 + waveNumber * 3;
    gameState.zombiesRemaining = baseCount;
    gameState.waveInProgress = true;
    
    const announcement = document.getElementById('waveAnnouncement');
    announcement.textContent = `波次 ${waveNumber} 开始！`;
    announcement.style.opacity = '1';
    setTimeout(() => {
        announcement.style.opacity = '0';
    }, 2000);
    
    let spawnDelay = 0;
    const spawnInterval = Math.max(300, 1000 - waveNumber * 50);
    
    for (let i = 0; i < baseCount; i++) {
        setTimeout(() => {
            let zombieType = 'normal';
            const rand = Math.random();
            
            if (waveNumber >= 3 && rand < 0.15) {
                zombieType = 'tank';
            } else if (waveNumber >= 2 && rand < 0.3) {
                zombieType = 'fast';
            } else if (waveNumber >= 4 && rand < 0.4) {
                zombieType = 'spitter';
            }
            
            let spawnX, spawnY;
            const side = Math.floor(Math.random() * 4);
            const margin = 100;
            
            switch (side) {
                case 0:
                    spawnX = margin + Math.random() * (gameState.mapWidth - margin * 2);
                    spawnY = margin;
                    break;
                case 1:
                    spawnX = gameState.mapWidth - margin;
                    spawnY = margin + Math.random() * (gameState.mapHeight - margin * 2);
                    break;
                case 2:
                    spawnX = margin + Math.random() * (gameState.mapWidth - margin * 2);
                    spawnY = gameState.mapHeight - margin;
                    break;
                case 3:
                    spawnX = margin;
                    spawnY = margin + Math.random() * (gameState.mapHeight - margin * 2);
                    break;
            }
            
            gameState.zombies.push(new Zombie(spawnX, spawnY, zombieType));
        }, spawnDelay);
        
        spawnDelay += spawnInterval;
    }
}

function startNextWave() {
    if (gameState.wave >= GAME_CONFIG.MAX_WAVES) {
        victory();
        return;
    }
    
    gameState.wave++;
    updateUI();
    spawnWave(gameState.wave);
}

function checkInteractables() {
    const interactPrompt = document.getElementById('interactPrompt');
    let nearInteractable = null;
    
    for (const item of gameState.interactables) {
        const dx = gameState.player.x - (item.x + item.width / 2);
        const dy = gameState.player.y - (item.y + item.height / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 60) {
            nearInteractable = item;
            break;
        }
    }
    
    if (nearInteractable) {
        if (nearInteractable.cooldown && nearInteractable.cooldown > 0) {
            interactPrompt.textContent = `${nearInteractable.name} - 冷却中`;
        } else if (nearInteractable.opened) {
            interactPrompt.textContent = `${nearInteractable.name} - 已开启`;
        } else {
            interactPrompt.textContent = `按 F - ${nearInteractable.name}`;
            interactPrompt.style.opacity = '1';
        }
        interactPrompt.style.opacity = '1';
    } else {
        interactPrompt.style.opacity = '0';
    }
    
    gameState.nearInteractable = nearInteractable;
}

function interact() {
    if (!gameState.nearInteractable) return;
    
    const item = gameState.nearInteractable;
    const now = Date.now();
    
    switch (item.type) {
        case 'ammoStation':
            if (item.cooldown <= 0) {
                for (const [name, weapon] of Object.entries(gameState.player.weapons)) {
                    if (weapon.unlocked && weapon.ammo !== Infinity) {
                        weapon.ammo = weapon.maxAmmo;
                    }
                }
                item.cooldown = item.maxCooldown;
                updateUI();
            }
            break;
            
        case 'healthStation':
            if (item.cooldown <= 0 && gameState.player.health < gameState.player.maxHealth) {
                gameState.player.health = gameState.player.maxHealth;
                item.cooldown = item.maxCooldown;
                updateUI();
            }
            break;
            
        case 'weaponCrate':
            if (!item.opened) {
                const unlockedWeapons = Object.keys(gameState.player.weapons).filter(
                    k => !gameState.player.weapons[k].unlocked
                );
                if (unlockedWeapons.length > 0) {
                    const newWeapon = unlockedWeapons[Math.floor(Math.random() * unlockedWeapons.length)];
                    gameState.player.weapons[newWeapon].unlocked = true;
                    gameState.player.currentWeapon = newWeapon;
                    item.opened = true;
                    updateUI();
                    
                    const announcement = document.getElementById('waveAnnouncement');
                    announcement.textContent = `获得新武器: ${WEAPONS[newWeapon].name}！`;
                    announcement.style.opacity = '1';
                    setTimeout(() => {
                        announcement.style.opacity = '0';
                    }, 2000);
                }
            }
            break;
    }
}

function updateInteractables() {
    const now = Date.now();
    for (const item of gameState.interactables) {
        if (item.cooldown && item.cooldown > 0) {
            item.cooldown -= 16;
            if (item.cooldown < 0) item.cooldown = 0;
        }
    }
}

function drawInteractables() {
    for (const item of gameState.interactables) {
        const x = item.x - gameState.camera.x;
        const y = item.y - gameState.camera.y;
        
        ctx.fillStyle = item.opened ? '#333' : item.color;
        if (item.cooldown && item.cooldown > 0) {
            ctx.globalAlpha = 0.5;
        }
        
        ctx.fillRect(x, y, item.width, item.height);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, item.width, item.height);
        ctx.globalAlpha = 1;
        
        if (item.cooldown && item.cooldown > 0) {
            const cooldownPercent = 1 - (item.cooldown / item.maxCooldown);
            ctx.fillStyle = '#444';
            ctx.fillRect(x, y + item.height + 5, item.width, 4);
            ctx.fillStyle = item.color;
            ctx.fillRect(x, y + item.height + 5, item.width * cooldownPercent, 4);
        }
    }
}

function updateCamera() {
    const targetX = gameState.player.x - canvas.width / 2;
    const targetY = gameState.player.y - canvas.height / 2;
    
    gameState.camera.x += (targetX - gameState.camera.x) * 0.1;
    gameState.camera.y += (targetY - gameState.camera.y) * 0.1;
    
    gameState.camera.x = Math.max(0, Math.min(gameState.mapWidth - canvas.width, gameState.camera.x));
    gameState.camera.y = Math.max(0, Math.min(gameState.mapHeight - canvas.height, gameState.camera.y));
    
    if (gameState.screenShake.duration > 0) {
        const shakeX = (Math.random() - 0.5) * gameState.screenShake.intensity;
        const shakeY = (Math.random() - 0.5) * gameState.screenShake.intensity;
        gameState.camera.x += shakeX;
        gameState.camera.y += shakeY;
        gameState.screenShake.duration -= 16;
        gameState.screenShake.intensity *= 0.95;
    }
}

function drawMap() {
    const gridSize = 40;
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    
    const startX = Math.floor(gameState.camera.x / gridSize) * gridSize;
    const startY = Math.floor(gameState.camera.y / gridSize) * gridSize;
    
    for (let x = startX; x < gameState.camera.x + canvas.width + gridSize; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x - gameState.camera.x, 0);
        ctx.lineTo(x - gameState.camera.x, canvas.height);
        ctx.stroke();
    }
    
    for (let y = startY; y < gameState.camera.y + canvas.height + gridSize; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y - gameState.camera.y);
        ctx.lineTo(canvas.width, y - gameState.camera.y);
        ctx.stroke();
    }
    
    for (const obstacle of gameState.obstacles) {
        const x = obstacle.x - gameState.camera.x;
        const y = obstacle.y - gameState.camera.y;
        
        if (x + obstacle.width < 0 || x > canvas.width ||
            y + obstacle.height < 0 || y > canvas.height) continue;
        
        ctx.fillStyle = obstacle.color;
        ctx.fillRect(x, y, obstacle.width, obstacle.height);
        
        ctx.strokeStyle = '#00ffff33';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, obstacle.width, obstacle.height);
    }
}

function updateUI() {
    const healthFill = document.getElementById('healthFill');
    const healthText = document.getElementById('healthText');
    const healthPercent = (gameState.player.health / gameState.player.maxHealth) * 100;
    healthFill.style.width = healthPercent + '%';
    healthText.textContent = `${Math.ceil(gameState.player.health)}/${gameState.player.maxHealth}`;
    
    const weaponName = document.getElementById('weaponName');
    const ammoCount = document.getElementById('ammoCount');
    const weapon = gameState.player.weapons[gameState.player.currentWeapon];
    weaponName.textContent = weapon.name;
    ammoCount.textContent = weapon.ammo === Infinity ? '∞' : `${weapon.ammo}/${weapon.maxAmmo}`;
    
    const waveNumber = document.getElementById('waveNumber');
    const zombiesLeft = document.getElementById('zombiesLeft');
    waveNumber.textContent = `波次: ${gameState.wave}`;
    zombiesLeft.textContent = `僵尸: ${gameState.zombiesRemaining}`;
    
    const scoreDisplay = document.getElementById('score');
    scoreDisplay.textContent = `得分: ${gameState.score}`;
    
    const powerupInfo = document.getElementById('powerupInfo');
    let powerupText = '';
    for (const [key, powerup] of Object.entries(gameState.activePowerups)) {
        const remaining = Math.ceil((powerup.endTime - Date.now()) / 1000);
        if (key === 'speedBoost') {
            powerupText += `速度提升: ${remaining}秒\n`;
        } else if (key === 'damageBoost') {
            powerupText += `伤害提升: ${remaining}秒\n`;
        }
    }
    if (gameState.player.shield > 0) {
        powerupText += `护盾: ${gameState.player.shield}\n`;
    }
    powerupInfo.textContent = powerupText;
}

function gameLoop() {
    if (!gameState.running) return;
    
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    gameState.player.update();
    
    for (const zombie of gameState.zombies) {
        zombie.update();
    }
    
    updateBullets();
    updateParticles();
    updatePowerups();
    updateInteractables();
    checkInteractables();
    updateCamera();
    
    drawMap();
    drawInteractables();
    drawPowerups();
    
    for (const zombie of gameState.zombies) {
        zombie.draw();
    }
    
    gameState.player.draw();
    drawBullets();
    drawParticles();
    
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState.running = false;
    document.getElementById('gameOverScreen').style.display = 'flex';
    document.getElementById('finalScore').textContent = `得分: ${gameState.score}`;
}

function victory() {
    gameState.running = false;
    document.getElementById('victoryScreen').style.display = 'flex';
    document.getElementById('finalScore').textContent = `最终得分: ${gameState.score}`;
}

function initGame() {
    generateMap();
    
    gameState.player = new Player(
        gameState.mapWidth / 2,
        gameState.mapHeight / 2
    );
    
    gameState.wave = 0;
    gameState.score = 0;
    gameState.zombies = [];
    gameState.bullets = [];
    gameState.enemyBullets = [];
    gameState.powerups = [];
    gameState.particles = [];
    gameState.activePowerups = {};
    gameState.screenShake = { intensity: 0, duration: 0 };
}

function startGame() {
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('victoryScreen').style.display = 'none';
    
    initGame();
    gameState.running = true;
    updateUI();
    
    setTimeout(() => {
        startNextWave();
    }, 1000);
    
    gameLoop();
}

function restartGame() {
    startGame();
}

document.addEventListener('keydown', (e) => {
    gameState.keys[e.code] = true;
    
    if (e.code === 'KeyQ') {
        gameState.player.switchWeapon('prev');
    } else if (e.code === 'KeyE') {
        gameState.player.switchWeapon('next');
    } else if (e.code === 'KeyF') {
        interact();
    }
});

document.addEventListener('keyup', (e) => {
    gameState.keys[e.code] = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    gameState.mouse.x = e.clientX - rect.left;
    gameState.mouse.y = e.clientY - rect.top;
});

canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
        gameState.mouse.down = true;
    }
});

canvas.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
        gameState.mouse.down = false;
    }
});

canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
});

canvas.addEventListener('mouseleave', () => {
    gameState.mouse.down = false;
});
