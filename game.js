// Storage Manager for score persistence
const StorageManager = {
    STORAGE_KEYS: {
        HIGH_SCORE: 'squeegee_highScore',
        GAME_HISTORY: 'squeegee_gameHistory'
    },
    
    MAX_HISTORY_SIZE: 10,
    
    // Check if localStorage is available
    isStorageAvailable() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    },
    
    // Get high score from storage
    getHighScore() {
        if (!this.isStorageAvailable()) {
            return 0;
        }
        
        try {
            const highScore = localStorage.getItem(this.STORAGE_KEYS.HIGH_SCORE);
            if (highScore === null) {
                return 0;
            }
            const parsed = parseInt(highScore, 10);
            return isNaN(parsed) ? 0 : parsed;
        } catch (e) {
            console.error('Error reading high score:', e);
            return 0;
        }
    },
    
    // Save new high score
    setHighScore(score) {
        if (!this.isStorageAvailable()) {
            return;
        }
        
        try {
            localStorage.setItem(this.STORAGE_KEYS.HIGH_SCORE, score.toString());
        } catch (e) {
            console.error('Error saving high score:', e);
        }
    },
    
    // Add game session to history
    addGameSession(score, level, timestamp) {
        if (!this.isStorageAvailable()) {
            return;
        }
        
        try {
            let history = this.getGameHistory();
            
            // Add new session
            const newSession = {
                score: score,
                level: level,
                timestamp: timestamp,
                isHighScore: score > this.getHighScore()
            };
            
            history.push(newSession);
            
            // Sort by timestamp (most recent first)
            history.sort((a, b) => b.timestamp - a.timestamp);
            
            // Limit to MAX_HISTORY_SIZE sessions
            if (history.length > this.MAX_HISTORY_SIZE) {
                history = history.slice(0, this.MAX_HISTORY_SIZE);
            }
            
            localStorage.setItem(this.STORAGE_KEYS.GAME_HISTORY, JSON.stringify(history));
        } catch (e) {
            console.error('Error saving game session:', e);
            // If quota exceeded, try removing oldest entries
            if (e.name === 'QuotaExceededError') {
                try {
                    let history = this.getGameHistory();
                    history = history.slice(0, Math.floor(this.MAX_HISTORY_SIZE / 2));
                    localStorage.setItem(this.STORAGE_KEYS.GAME_HISTORY, JSON.stringify(history));
                } catch (retryError) {
                    console.error('Error saving game session after retry:', retryError);
                }
            }
        }
    },
    
    // Get game history (max 10 sessions)
    getGameHistory() {
        if (!this.isStorageAvailable()) {
            return [];
        }
        
        try {
            const historyJson = localStorage.getItem(this.STORAGE_KEYS.GAME_HISTORY);
            if (historyJson === null) {
                return [];
            }
            
            const history = JSON.parse(historyJson);
            
            // Validate structure
            if (!Array.isArray(history)) {
                console.warn('Invalid game history format, resetting');
                localStorage.removeItem(this.STORAGE_KEYS.GAME_HISTORY);
                return [];
            }
            
            // Validate each session has required fields
            const validHistory = history.filter(session => {
                return typeof session.score === 'number' &&
                       typeof session.level === 'string' &&
                       typeof session.timestamp === 'number';
            });
            
            return validHistory;
        } catch (e) {
            console.error('Error reading game history:', e);
            // Reset corrupted data
            try {
                localStorage.removeItem(this.STORAGE_KEYS.GAME_HISTORY);
            } catch (removeError) {
                console.error('Error removing corrupted data:', removeError);
            }
            return [];
        }
    },
    
    // Check if current score is a new high score
    isNewHighScore(score) {
        return score > this.getHighScore();
    }
};

// Trail Renderer for striped trail rendering
const TrailRenderer = {
    DARK_PURPLE: '#790ECB',
    LIGHT_PURPLE: '#a855f7',
    STRIPE_LENGTH: 15, // Length of each stripe in pixels
    
    // Draw striped trail on canvas
    drawStripedTrail(ctx, trail, kiro) {
        if (trail.length === 0) {
            return;
        }
        
        // Build complete path including current kiro position
        const fullPath = [...trail, { x: kiro.x, y: kiro.y, direction: kiro.direction }];
        
        // Calculate stripe segments
        const stripeSegments = this.calculateStripeSegments(fullPath);
        
        // Render each stripe segment
        stripeSegments.forEach(segment => {
            ctx.fillStyle = segment.color;
            ctx.fillRect(segment.x, segment.y, segment.width, segment.height);
        });
    },
    
    // Calculate stripe segments based on trail positions and directions
    calculateStripeSegments(path) {
        const segments = [];
        
        if (path.length < 2) {
            return segments;
        }
        
        let currentColor = this.DARK_PURPLE;
        let distanceInCurrentStripe = 0;
        
        // Process each segment of the path
        for (let i = 0; i < path.length - 1; i++) {
            const current = path[i];
            const next = path[i + 1];
            
            // Calculate segment start and end in pixel coordinates (top-left of grid cells)
            const startX = current.x * GRID_SIZE;
            const startY = current.y * GRID_SIZE;
            const endX = next.x * GRID_SIZE;
            const endY = next.y * GRID_SIZE;
            
            // Determine direction and length
            const dx = endX - startX;
            const dy = endY - startY;
            const segmentLength = Math.abs(dx) + Math.abs(dy); // Manhattan distance
            
            // Determine if horizontal or vertical movement
            const isHorizontal = dy === 0;
            
            // Break this segment into stripes parallel to the direction of movement (like a candy cane)
            let remainingLength = segmentLength;
            let currentPos = 0;
            
            while (remainingLength > 0) {
                // Calculate how much of current stripe to draw
                const stripeRemaining = this.STRIPE_LENGTH - distanceInCurrentStripe;
                const drawLength = Math.min(stripeRemaining, remainingLength);
                
                // Calculate stripe rectangle
                // Stripes run along the direction: horizontal movement = horizontal stripes
                if (isHorizontal) {
                    // Moving horizontally (left/right) - draw horizontal stripe bands
                    const x = dx > 0 ? startX + currentPos : startX - currentPos - drawLength;
                    segments.push({
                        x: x,
                        y: startY,
                        width: drawLength,
                        height: GRID_SIZE,
                        color: currentColor
                    });
                } else {
                    // Moving vertically (up/down) - draw vertical stripe bands
                    const y = dy > 0 ? startY + currentPos : startY - currentPos - drawLength;
                    segments.push({
                        x: startX,
                        y: y,
                        width: GRID_SIZE,
                        height: drawLength,
                        color: currentColor
                    });
                }
                
                // Update position and remaining length
                currentPos += drawLength;
                remainingLength -= drawLength;
                distanceInCurrentStripe += drawLength;
                
                // Switch color if we completed a stripe
                if (distanceInCurrentStripe >= this.STRIPE_LENGTH) {
                    currentColor = currentColor === this.DARK_PURPLE ? this.LIGHT_PURPLE : this.DARK_PURPLE;
                    distanceInCurrentStripe = 0;
                }
            }
            
            // Fill corner gaps when direction changes
            if (i < path.length - 2) {
                const afterNext = path[i + 2];
                // Check if there's a direction change at the next position
                const nextDx = afterNext.x - next.x;
                const nextDy = afterNext.y - next.y;
                const currentIsHorizontal = dy === 0;
                const nextIsHorizontal = nextDy === 0;
                
                // If direction changes, fill the corner
                if (currentIsHorizontal !== nextIsHorizontal) {
                    segments.push({
                        x: next.x * GRID_SIZE,
                        y: next.y * GRID_SIZE,
                        width: GRID_SIZE,
                        height: GRID_SIZE,
                        color: currentColor
                    });
                }
            }
        }
        
        return segments;
    }
};

// Particle System for explosion and confetti effects
const ParticleSystem = {
    particles: [],
    MAX_PARTICLES: 200,
    
    // Particle colors
    EXPLOSION_COLORS: ['#790ECB', '#a855f7', '#ffffff'],
    CONFETTI_COLORS: ['#790ECB', '#a855f7', '#ffffff', '#667eea', '#fbbf24'],
    
    // Create explosion particles at collision point
    createExplosion(x, y) {
        const particleCount = 30;
        const pixelX = x * GRID_SIZE + GRID_SIZE / 2;
        const pixelY = y * GRID_SIZE + GRID_SIZE / 2;
        
        for (let i = 0; i < particleCount; i++) {
            // Skip if we've hit the particle limit
            if (this.particles.length >= this.MAX_PARTICLES) {
                break;
            }
            
            // Random angle for radial distribution
            const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.5;
            const speed = 2 + Math.random() * 3;
            
            this.particles.push({
                x: pixelX,
                y: pixelY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                decay: 0.015 + Math.random() * 0.01,
                color: this.EXPLOSION_COLORS[Math.floor(Math.random() * this.EXPLOSION_COLORS.length)],
                size: 3 + Math.random() * 3,
                type: 'explosion'
            });
        }
    },
    
    // Create confetti particles
    createConfetti() {
        const particleCount = 50;
        
        for (let i = 0; i < particleCount; i++) {
            // Skip if we've hit the particle limit
            if (this.particles.length >= this.MAX_PARTICLES) {
                break;
            }
            
            // Random horizontal position across the canvas
            const x = Math.random() * CANVAS_SIZE;
            const y = -20 - Math.random() * 100; // Start above canvas
            
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 2, // Slight horizontal drift
                vy: 1 + Math.random() * 2, // Falling speed
                life: 1.0,
                decay: 0.003 + Math.random() * 0.002,
                color: this.CONFETTI_COLORS[Math.floor(Math.random() * this.CONFETTI_COLORS.length)],
                size: 4 + Math.random() * 4,
                type: 'confetti'
            });
        }
    },
    
    // Update all active particles
    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            // Update position
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // Apply gravity to confetti
            if (particle.type === 'confetti') {
                particle.vy += 0.1; // Gravity acceleration
            }
            
            // Decay life
            particle.life -= particle.decay;
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    },
    
    // Render all active particles
    render(ctx) {
        this.particles.forEach(particle => {
            ctx.save();
            
            // Set alpha based on life
            ctx.globalAlpha = particle.life;
            
            // Draw particle
            ctx.fillStyle = particle.color;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        });
    },
    
    // Clear all particles
    clear() {
        this.particles = [];
    }
};

// UI Manager for game history and high score display
const UIManager = {
    // Toggle game history view
    toggleGameHistory() {
        gameHistoryView.classList.toggle('hidden');
        if (!gameHistoryView.classList.contains('hidden')) {
            this.renderGameHistory();
        }
    },
    
    // Render game history list
    renderGameHistory() {
        const history = StorageManager.getGameHistory();
        
        if (history.length === 0) {
            gameHistoryList.innerHTML = `
                <div class="history-empty">
                    <div class="history-empty-icon">📊</div>
                    <p>No game history yet. Play some games to see your stats!</p>
                </div>
            `;
            return;
        }
        
        // Sort by timestamp (most recent first) - already sorted by StorageManager
        const sortedHistory = [...history].sort((a, b) => b.timestamp - a.timestamp);
        
        // Render each session
        const historyHTML = sortedHistory.map(session => {
            const date = new Date(session.timestamp);
            const formattedDate = date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
            const formattedTime = date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            const highScoreClass = session.isHighScore ? 'high-score' : '';
            const highScoreBadge = session.isHighScore ? ' 🏆' : '';
            
            return `
                <div class="history-item ${highScoreClass}">
                    <div class="history-item-info">
                        <div class="history-item-score">${session.score}${highScoreBadge}</div>
                        <div class="history-item-meta">${formattedDate} at ${formattedTime}</div>
                    </div>
                    <div class="history-item-level">${session.level}</div>
                </div>
            `;
        }).join('');
        
        gameHistoryList.innerHTML = historyHTML;
    },
    
    // Update high score display
    updateHighScoreDisplay(highScore) {
        highScoreStartElement.textContent = highScore;
    },
    
    // Show new high score message with confetti
    showNewHighScoreMessage() {
        newHighScoreMessage.classList.remove('hidden');
    }
};

// Game constants
const GRID_SIZE = 30;
const CANVAS_SIZE = 600;
const GRID_COUNT = CANVAS_SIZE / GRID_SIZE;

// Speed settings for different levels
const SPEED_SETTINGS = {
    beginner: 16,
    intermediate: 12,
    expert: 8
};

// Game state
let gameState = 'start'; // 'start', 'playing', 'gameOver'
let score = 0;
let selectedLevel = 'beginner';
let frameCount = 0;
let framesPerMove = SPEED_SETTINGS.beginner;

// Kiro character
let kiro = {
    x: Math.floor(GRID_COUNT / 2),
    y: Math.floor(GRID_COUNT / 2),
    direction: null,
    nextDirection: null
};

// Trail segments
let trail = [];

// Kiro image
const kiroImage = new Image();
kiroImage.src = 'kiro-logo.png';

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI elements
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const scoreElement = document.getElementById('score');
const finalScoreElement = document.getElementById('finalScore');
const highScoreStartElement = document.getElementById('highScoreStart');
const highScoreGameOverElement = document.getElementById('highScoreGameOver');
const newHighScoreMessage = document.getElementById('newHighScoreMessage');
const levelButtons = document.querySelectorAll('.level-btn');
const historyToggleBtn = document.getElementById('historyToggleBtn');
const historyCloseBtn = document.getElementById('historyCloseBtn');
const gameHistoryView = document.getElementById('gameHistoryView');
const gameHistoryList = document.getElementById('gameHistoryList');

// Level selection
levelButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        if (gameState === 'start') {
            levelButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedLevel = btn.dataset.level;
            framesPerMove = SPEED_SETTINGS[selectedLevel];
        }
    });
});

// Game history toggle
historyToggleBtn.addEventListener('click', () => {
    UIManager.toggleGameHistory();
});

historyCloseBtn.addEventListener('click', () => {
    gameHistoryView.classList.add('hidden');
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
    const key = e.key;
    
    if (key.startsWith('Arrow')) {
        e.preventDefault();
        
        if (gameState === 'start') {
            startGame();
        } else if (gameState === 'gameOver') {
            resetGame();
            return;
        }
        
        if (gameState === 'playing') {
            handleDirectionChange(key);
        }
    }
});

function handleDirectionChange(key) {
    const directions = {
        'ArrowUp': 'up',
        'ArrowDown': 'down',
        'ArrowLeft': 'left',
        'ArrowRight': 'right'
    };
    
    const newDirection = directions[key];
    
    if (!newDirection) return;
    
    // Prevent 180-degree turns
    const opposites = {
        'up': 'down',
        'down': 'up',
        'left': 'right',
        'right': 'left'
    };
    
    if (kiro.direction && opposites[kiro.direction] === newDirection) {
        return;
    }
    
    // Queue the next direction
    kiro.nextDirection = newDirection;
}

function startGame() {
    gameState = 'playing';
    startScreen.classList.add('hidden');
    framesPerMove = SPEED_SETTINGS[selectedLevel];
}

function resetGame() {
    gameState = 'start';
    score = 0;
    frameCount = 0;
    kiro.x = Math.floor(GRID_COUNT / 2);
    kiro.y = Math.floor(GRID_COUNT / 2);
    kiro.direction = null;
    kiro.nextDirection = null;
    trail = [];
    scoreElement.textContent = '0';
    
    // Clear all particles
    ParticleSystem.clear();
    
    // Load and display high score on start screen
    const highScore = StorageManager.getHighScore();
    highScoreStartElement.textContent = highScore;
    
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
}

function updateGame() {
    // Always update particles regardless of game state
    ParticleSystem.update();
    
    if (gameState !== 'playing') return;
    
    frameCount++;
    
    if (frameCount >= framesPerMove) {
        frameCount = 0;
        
        // Apply queued direction change
        if (kiro.nextDirection) {
            if (kiro.direction && kiro.direction !== kiro.nextDirection) {
                score++;
                scoreElement.textContent = score;
            }
            kiro.direction = kiro.nextDirection;
            kiro.nextDirection = null;
        }
        
        if (kiro.direction) {
            // Save current position to trail
            trail.push({
                x: kiro.x,
                y: kiro.y,
                direction: kiro.direction
            });
            
            // Move Kiro
            const oldX = kiro.x;
            const oldY = kiro.y;
            
            switch (kiro.direction) {
                case 'up':
                    kiro.y--;
                    break;
                case 'down':
                    kiro.y++;
                    break;
                case 'left':
                    kiro.x--;
                    break;
                case 'right':
                    kiro.x++;
                    break;
            }
            
            // Check wall collision
            if (kiro.x < 0 || kiro.x >= GRID_COUNT || kiro.y < 0 || kiro.y >= GRID_COUNT) {
                endGame();
                return;
            }
            
            // Check trail collision (leading edge)
            if (checkTrailCollision()) {
                endGame();
                return;
            }
        }
    }
}

function checkTrailCollision() {
    // Check if Kiro's current position collides with any trail segment
    // We need to check all trail segments except the most recent ones
    // (to avoid immediate collision with the segment we just left)
    
    for (let i = 0; i < trail.length - 2; i++) {
        if (trail[i].x === kiro.x && trail[i].y === kiro.y) {
            return true;
        }
    }
    
    return false;
}

function endGame() {
    gameState = 'gameOver';
    
    // Create explosion effect at collision point
    ParticleSystem.createExplosion(kiro.x, kiro.y);
    
    // Get current high score before saving
    const currentHighScore = StorageManager.getHighScore();
    const isNewHighScore = StorageManager.isNewHighScore(score);
    
    // Save game session to history
    StorageManager.addGameSession(score, selectedLevel, Date.now());
    
    // Update high score if needed
    if (isNewHighScore) {
        StorageManager.setHighScore(score);
        newHighScoreMessage.classList.remove('hidden');
        // Trigger confetti animation for new high score
        ParticleSystem.createConfetti();
    } else {
        newHighScoreMessage.classList.add('hidden');
    }
    
    // Display scores
    finalScoreElement.textContent = score;
    highScoreGameOverElement.textContent = Math.max(score, currentHighScore);
    
    gameOverScreen.classList.remove('hidden');
}

function drawGame() {
    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw striped trail
    TrailRenderer.drawStripedTrail(ctx, trail, kiro);
    
    // Draw Kiro
    if (kiroImage.complete) {
        ctx.drawImage(
            kiroImage,
            kiro.x * GRID_SIZE,
            kiro.y * GRID_SIZE,
            GRID_SIZE,
            GRID_SIZE
        );
    } else {
        // Fallback if image not loaded
        ctx.fillStyle = '#667eea';
        ctx.fillRect(
            kiro.x * GRID_SIZE,
            kiro.y * GRID_SIZE,
            GRID_SIZE,
            GRID_SIZE
        );
    }
    
    // Draw particles on top of everything
    ParticleSystem.render(ctx);
}

// Game loop
function gameLoop() {
    updateGame();
    drawGame();
    requestAnimationFrame(gameLoop);
}

// Initialize high score display on page load
function initializeGame() {
    const highScore = StorageManager.getHighScore();
    UIManager.updateHighScoreDisplay(highScore);
}

// Initialize and start the game loop
initializeGame();
gameLoop();
