// Game Variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 800;
canvas.height = 600;

let gameState = 'menu'; // menu, playing, paused, gameOver
let selectedCharacter = 'ladybug';
let selectedDifficulty = 'easy';

const characterEmojis = {
    ladybug: '🐞',
    catnoir: '🐱',
    rena: '🦊',
    bee: '🐝'
};

const characterStats = {
    ladybug: { speed: 8, acceleration: 0.3, handling: 0.15 },
    catnoir: { speed: 9, acceleration: 0.4, handling: 0.12 },
    rena: { speed: 7, acceleration: 0.25, handling: 0.18 },
    bee: { speed: 6, acceleration: 0.2, handling: 0.2 }
};

// Player Object
const player = {
    x: 400,
    y: 500,
    width: 30,
    height: 40,
    angle: -Math.PI / 2,
    speed: 0,
    maxSpeed: 10,
    acceleration: 0.3,
    friction: 0.92,
    handling: 0.15,
    lap: 1,
    finished: false,
    startTime: 0,
    finishTime: 0,
    crossedCheckpoint: false
};

// Input
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'p' || e.key === 'P') togglePause();
});
window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

// Track (simple oval)
const track = {
    startLine: 500,
    checkpointLine: 100,
    width: 100
};

// Race timer
let raceTime = 0;

function startGame() {
    const selectedBtn = document.querySelector('.character-btn.selected');
    if (selectedBtn) {
        selectedCharacter = selectedBtn.dataset.character;
    }
    
    const difficultyBtn = document.querySelector('.difficulty-btn.active');
    if (difficultyBtn) {
        selectedDifficulty = difficultyBtn.dataset.difficulty;
    }

    // Apply character stats
    const stats = characterStats[selectedCharacter];
    player.maxSpeed = 8 + (stats.speed * 0.5);
    player.acceleration = stats.acceleration;
    player.handling = stats.handling;

    // Apply difficulty
    if (selectedDifficulty === 'easy') {
        player.maxSpeed *= 0.8;
    } else if (selectedDifficulty === 'hard') {
        player.maxSpeed *= 1.2;
    }

    // Reset player
    player.x = 400;
    player.y = 500;
    player.angle = -Math.PI / 2;
    player.speed = 0;
    player.lap = 1;
    player.finished = false;
    player.crossedCheckpoint = false;
    player.startTime = Date.now();
    raceTime = 0;

    gameState = 'playing';
    document.getElementById('mainMenu').classList.remove('active');
    gameLoop();
}

function togglePause() {
    if (gameState === 'playing') {
        gameState = 'paused';
        document.getElementById('pauseMenu').classList.add('active');
    }
}

function resumeGame() {
    gameState = 'playing';
    document.getElementById('pauseMenu').classList.remove('active');
    gameLoop();
}

function restartGame() {
    document.getElementById('pauseMenu').classList.remove('active');
    document.getElementById('gameOverMenu').classList.remove('active');
    startGame();
}

function showMainMenu() {
    gameState = 'menu';
    document.getElementById('pauseMenu').classList.remove('active');
    document.getElementById('gameOverMenu').classList.remove('active');
    document.getElementById('mainMenu').classList.add('active');
}

// Character selection
document.querySelectorAll('.character-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.character-btn').forEach(b => b.classList.remove('selected'));
        this.classList.add('selected');
    });
});

// Difficulty selection
document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
    });
});

function updatePlayer() {
    // Handle input
    let turning = false;
    if (keys['arrowup'] || keys['w']) {
        player.speed = Math.min(player.speed + player.acceleration, player.maxSpeed);
    }
    if (keys['arrowdown'] || keys['s'] || keys[' ']) {
        player.speed = Math.max(player.speed - player.acceleration * 1.5, -player.maxSpeed * 0.5);
    }
    if (keys['arrowleft'] || keys['a']) {
        player.angle -= player.handling;
        turning = true;
    }
    if (keys['arrowright'] || keys['d']) {
        player.angle += player.handling;
        turning = true;
    }

    // Apply friction
    if (!turning) {
        player.speed *= player.friction;
    }

    // Update position
    player.x += Math.cos(player.angle) * player.speed;
    player.y += Math.sin(player.angle) * player.speed;

    // Boundary collision
    if (player.x < 50) player.x = 50;
    if (player.x > canvas.width - 50) player.x = canvas.width - 50;
    if (player.y < 50) player.y = 50;
    if (player.y > canvas.height - 50) player.y = canvas.height - 50;

    // Lap detection
    if (player.y > track.startLine && !player.crossedCheckpoint) {
        player.crossedCheckpoint = true;
    }
    if (player.y < track.checkpointLine && player.crossedCheckpoint) {
        player.lap++;
        player.crossedCheckpoint = false;
        
        if (player.lap > 3) {
            player.finished = true;
            player.finishTime = Date.now() - player.startTime;
            gameState = 'gameOver';
            showGameOver();
        }
    }
}

function drawTrack() {
    // Sky
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Road
    ctx.fillStyle = '#444';
    ctx.fillRect(150, 0, 500, canvas.height);

    // Lane markers
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([20, 20]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(400, 0);
    ctx.lineTo(400, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Start/Finish line
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
        ctx.fillRect(150 + i * 50, 490, 50, 30);
    }

    // Checkpoint line
    ctx.fillStyle = '#ffff00';
    for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffff00' : '#ff8800';
        ctx.fillRect(150 + i * 50, 90, 50, 20);
    }

    // Walls
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 8;
    ctx.strokeRect(150, 0, 500, canvas.height);
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle + Math.PI / 2);

    // Draw character
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(characterEmojis[selectedCharacter], 0, 0);

    ctx.restore();

    // Speed indicator
    ctx.fillStyle = 'rgba(255, 20, 147, 0.3)';
    ctx.beginPath();
    ctx.arc(player.x, player.y, Math.abs(player.speed) * 2, 0, Math.PI * 2);
    ctx.fill();
}

function drawUI() {
    const speed = Math.abs(player.speed * 10).toFixed(0);
    document.getElementById('speed').textContent = speed;
    document.getElementById('lap').textContent = player.lap;
    
    const seconds = Math.floor(raceTime / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    document.getElementById('time').textContent = 
        `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function showGameOver() {
    const seconds = Math.floor(player.finishTime / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    document.getElementById('finalTime').textContent = 
        `Time: ${minutes}:${secs.toString().padStart(2, '0')}`;
    document.getElementById('gameOverMenu').classList.add('active');
}

function gameLoop() {
    if (gameState === 'playing') {
        raceTime = Date.now() - player.startTime;
        updatePlayer();
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawTrack();
        drawPlayer();
        drawUI();
    }
    
    if (gameState !== 'menu' && gameState !== 'gameOver') {
        requestAnimationFrame(gameLoop);
    }
}

// Select first character by default
document.querySelector('.character-btn').classList.add('selected');