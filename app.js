/**
 * NeoTetris - Core Game Engine & Audio Synthesizer
 */

// --- Audio System (Web Audio API) ---
class AudioSystem {
    constructor() {
        this.ctx = null;
        this.masterVolume = null;
        this.bgmVolume = null;
        this.sfxVolume = null;
        this.isMuted = false;
        this.bgmIntervalId = null;
        this.currentThemeNotes = null;
        this.tempo = 150; // bpm
        this.bgmTime = 0;
        this.melodyIndex = 0;
    }

    init() {
        if (this.ctx) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
        
        this.masterVolume = this.ctx.createGain();
        this.masterVolume.gain.setValueAtTime(0.3, this.ctx.currentTime);
        this.masterVolume.connect(this.ctx.destination);
        
        this.bgmVolume = this.ctx.createGain();
        this.bgmVolume.gain.setValueAtTime(0.25, this.ctx.currentTime);
        this.bgmVolume.connect(this.masterVolume);
        
        this.sfxVolume = this.ctx.createGain();
        this.sfxVolume.gain.setValueAtTime(0.6, this.ctx.currentTime);
        this.sfxVolume.connect(this.masterVolume);
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        if (this.masterVolume) {
            this.masterVolume.gain.setValueAtTime(this.isMuted ? 0 : 0.3, this.ctx.currentTime);
        }
        return this.isMuted;
    }

    playTone(freq, type, duration, vol = 0.5) {
        if (!this.ctx || this.isMuted) return;
        
        // Resume context if suspended
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        
        osc.connect(gain);
        gain.connect(this.sfxVolume);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playMove() {
        this.playTone(150, 'triangle', 0.08, 0.4);
    }

    playRotate() {
        this.playTone(300, 'sine', 0.1, 0.5);
    }

    playDrop() {
        this.playTone(80, 'sawtooth', 0.15, 0.7);
    }

    playClear() {
        // Play an ascending chime chord
        const now = this.ctx ? this.ctx.currentTime : 0;
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
            setTimeout(() => {
                this.playTone(freq, 'triangle', 0.3, 0.4);
            }, idx * 60);
        });
    }

    playLevelUp() {
        const notes = [587.33, 880, 1174.66]; // D5, A5, D6
        notes.forEach((freq, idx) => {
            setTimeout(() => {
                this.playTone(freq, 'sawtooth', 0.4, 0.4);
            }, idx * 100);
        });
    }

    playGameOver() {
        const notes = [440, 415.30, 392, 349.23]; // A4, Ab4, G4, F4
        notes.forEach((freq, idx) => {
            setTimeout(() => {
                this.playTone(freq, 'sawtooth', 0.5 - (idx * 0.05), 0.6);
            }, idx * 180);
        });
    }

    // Classic Tetris Korobeiniki Melody
    startBGM() {
        this.init();
        if (this.bgmIntervalId) return;

        // E5, B4, C5, D5, C5, B4, A4, A4, C5, E5, D5, C5, B4, B4, C5, D5, E5, C5, A4, A4
        const melody = [
            { n: "E5", d: 2 }, { n: "B4", d: 1 }, { n: "C5", d: 1 }, { n: "D5", d: 2 }, { n: "C5", d: 1 }, { n: "B4", d: 1 },
            { n: "A4", d: 2 }, { n: "A4", d: 1 }, { n: "C5", d: 1 }, { n: "E5", d: 2 }, { n: "D5", d: 1 }, { n: "C5", d: 1 },
            { n: "B4", d: 3 }, { n: "C5", d: 1 }, { n: "D5", d: 2 }, { n: "E5", d: 2 },
            { n: "C5", d: 2 }, { n: "A4", d: 2 }, { n: "A4", d: 2 }, { n: "rest", d: 2 },
            
            { n: "D5", d: 3 }, { n: "F5", d: 1 }, { n: "A5", d: 2 }, { n: "G5", d: 1 }, { n: "F5", d: 1 },
            { n: "E5", d: 3 }, { n: "C5", d: 1 }, { n: "E5", d: 2 }, { n: "D5", d: 1 }, { n: "C5", d: 1 },
            { n: "B4", d: 2 }, { n: "B4", d: 1 }, { n: "C5", d: 1 }, { n: "D5", d: 2 }, { n: "E5", d: 2 },
            { n: "C5", d: 2 }, { n: "A4", d: 2 }, { n: "A4", d: 2 }, { n: "rest", d: 2 }
        ];

        const frequencies = {
            "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33,
            "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "rest": 0
        };

        const noteLength = 240; // ms per beat (quarter note)
        this.melodyIndex = 0;

        const playNextNote = () => {
            if (this.isMuted) return;
            const note = melody[this.melodyIndex];
            const freq = frequencies[note.n];
            const duration = (note.d * noteLength) / 1000;

            if (freq > 0) {
                // Background synth sound: gentle triangle wave
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
                
                gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration - 0.02);
                
                osc.connect(gain);
                gain.connect(this.bgmVolume);
                
                osc.start();
                osc.stop(this.ctx.currentTime + duration);
            }

            this.bgmIntervalId = setTimeout(playNextNote, note.d * noteLength);
            this.melodyIndex = (this.melodyIndex + 1) % melody.length;
        };

        playNextNote();
    }

    stopBGM() {
        if (this.bgmIntervalId) {
            clearTimeout(this.bgmIntervalId);
            this.bgmIntervalId = null;
        }
    }
}

// --- Particle Engine ---
class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    createLineClear(y, color, width) {
        // Generate particles along the cleared row y
        const particleCount = 25;
        const cellWidth = width / 10;
        const pixelY = y * cellWidth + cellWidth / 2;
        
        for (let i = 0; i < particleCount; i++) {
            const pixelX = Math.random() * width;
            this.particles.push({
                x: pixelX,
                y: pixelY,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 6 - 2, // blast upwards slightly
                color: color,
                radius: Math.random() * 4 + 2,
                alpha: 1,
                decay: Math.random() * 0.03 + 0.015
            });
        }
    }

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1; // gravity
            p.alpha -= p.decay;
            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        ctx.save();
        this.particles.forEach(p => {
            // Draw a outer glowing halo
            ctx.globalAlpha = 1;
            ctx.fillStyle = hexToRgba(p.color, p.alpha * 0.25);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * 2, 0, Math.PI * 2);
            ctx.fill();
            
            // Draw core particle
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }
}

// --- Tetris Constants & Variables ---
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30; // base size, scaled to canvas

// 7 Tetromino matrices (0 = empty, 1-7 = block indices)
const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    O: [
        [2, 2],
        [2, 2]
    ],
    T: [
        [0, 3, 0],
        [3, 3, 3],
        [0, 0, 0]
    ],
    S: [
        [0, 4, 4],
        [4, 4, 0],
        [0, 0, 0]
    ],
    Z: [
        [5, 5, 0],
        [0, 5, 5],
        [0, 0, 0]
    ],
    J: [
        [6, 0, 0],
        [6, 6, 6],
        [0, 0, 0]
    ],
    L: [
        [0, 0, 7],
        [7, 7, 7],
        [0, 0, 0]
    ]
};

// Colors of different blocks (Neon Cyber Theme)
const COLORS = [
    null,
    '#00f3ff', // I (Cyan)
    '#ffe600', // O (Yellow)
    '#9d00ff', // T (Purple)
    '#39ff14', // S (Green)
    '#ff007f', // Z (Pink/Red)
    '#0055ff', // J (Blue)
    '#ff5e00'  // L (Orange)
];

const SHAPE_NAMES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

// Pre-calculated color formats to avoid regex parsing/string allocation in the render loop
const COLOR_DATA = COLORS.map(color => {
    if (!color) return null;
    const num = parseInt(color.replace("#",""), 16);
    const R = (num >> 16);
    const G = (num >> 8 & 0x00FF);
    const B = (num & 0x0000FF);
    
    const percent = 0.4;
    const amt = Math.round(2.55 * percent * 100);
    const dR = Math.max(0, R - amt);
    const dG = Math.max(0, G - amt);
    const dB = Math.max(0, B - amt);
    const darkHex = "#" + (0x1000000 + dR * 0x10000 + dG * 0x100 + dB).toString(16).slice(1);
    
    return {
        hex: color,
        glow12: `rgba(${R}, ${G}, ${B}, 0.12)`,
        glow25: `rgba(${R}, ${G}, ${B}, 0.25)`,
        darkHex: darkHex
    };
});

// Helper to convert hex to rgba
function hexToRgba(hex, alpha) {
    if (!hex) return `rgba(0,0,0,${alpha})`;
    const num = parseInt(hex.replace("#",""), 16);
    const R = (num >> 16);
    const G = (num >> 8 & 0x00FF);
    const B = (num & 0x0000FF);
    return `rgba(${R}, ${G}, ${B}, ${alpha})`;
}

// SRS Wall Kick Offsets
// Non-I shapes offsets for 4 rotation states (0 = spawn, 1 = R, 2 = 2, 3 = L)
const WALL_KICK_OFFSETS = [
    [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],                      // 0
    [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],                     // 1 (R)
    [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],                      // 2
    [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]                   // 3 (L)
];

// I-Piece wall kicks
const WALL_KICK_I_OFFSETS = [
    [[0, 0], [-1, 0], [2, 0], [-1, 0], [2, 0]],                    // 0
    [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],                   // 1
    [[0, 0], [1, 0], [-2, 0], [1, 1], [-2, -1]],                   // 2
    [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 1]]                    // 3
];

// Game State Class
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.holdCanvas = document.getElementById('hold-canvas');
        this.holdCtx = this.holdCanvas ? this.holdCanvas.getContext('2d') : null;
        
        this.nextCanvases = [
            document.getElementById('next1'),
            document.getElementById('next2'),
            document.getElementById('next3')
        ].filter(Boolean);
        this.nextCtxs = this.nextCanvases.map(c => c.getContext('2d'));
        
        this.previewCanvases = [this.holdCanvas, ...this.nextCanvases].filter(Boolean);
        this.previewContexts = [this.holdCtx, ...this.nextCtxs].filter(Boolean);

        // Pre-rendered block template canvases for extreme performance
        this.activeBlockTemplates = [];
        this.ghostBlockTemplates = [];

        this.particles = new ParticleSystem();
        this.audio = new AudioSystem();

        // Game state variables
        this.grid = this.createGrid();
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('neo-tetris-highscore') || '0');
        this.level = 1;
        this.lines = 0;
        
        this.isPlaying = false;
        this.isPaused = false;
        this.isGameOver = false;

        this.currentPiece = null;
        this.ghostY = 0;
        this.nextQueue = [];
        this.holdPiece = null;
        this.canHold = true;

        this.dropCounter = 0;
        this.dropInterval = 1000; // ms
        this.lastTime = 0;

        // Lock delay variables
        this.lockDelayLimit = 500; // 500ms lock delay
        this.lockDelayCounter = 0;
        this.lockDelayResets = 0;
        this.maxLockDelayResets = 15;

        // DAS & ARR controls (Horizontal holding)
        this.inputs = { left: false, right: false, down: false };
        this.dasDelay = 180; // ms
        this.arrInterval = 40; // ms
        this.dasTimer = 0;
        this.arrTimer = 0;
        this.lastInputDirection = 0; // -1 for left, 1 for right
        
        // Soft drop controls (Vertical holding)
        this.softDropInterval = 50; // ms
        this.softDropTimer = 0;

        // Custom theme state
        this.themes = ['', 'theme-cyberpunk', 'theme-matrix'];
        this.currentThemeIndex = 0;
        this.loopRequestId = null;

        this.updateHighScoreUI();
        this.gameLoopBound = this.gameLoop.bind(this);
    }

    createGrid() {
        return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    }

    // Modern 7-Bag Randomizer
    generateBag() {
        const bag = [...SHAPE_NAMES];
        // Fisher-Yates Shuffle
        for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        return bag;
    }

    fillQueue() {
        while (this.nextQueue.length < 5) {
            const newBag = this.generateBag();
            this.nextQueue.push(...newBag);
        }
    }

    // Spawns next piece
    spawnPiece() {
        this.fillQueue();
        const type = this.nextQueue.shift();
        this.currentPiece = {
            type: type,
            matrix: JSON.parse(JSON.stringify(SHAPES[type])),
            x: Math.floor((COLS - SHAPES[type][0].length) / 2),
            y: type === 'I' ? -1 : 0, // spawn slightly higher
            rotation: 0
        };

        // Game Over Condition
        if (this.checkCollision(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.gameOver();
        }

        this.canHold = true;
        this.updateGhostY();

        // Reset lock delay variables
        this.lockDelayCounter = 0;
        this.lockDelayResets = 0;
    }

    // Ghost piece drop calculator
    updateGhostY() {
        if (!this.currentPiece) return;
        let y = this.currentPiece.y;
        while (!this.checkCollision(this.currentPiece.matrix, this.currentPiece.x, y + 1)) {
            y++;
        }
        this.ghostY = y;
    }

    // Collision detection
    checkCollision(matrix, px, py) {
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c] !== 0) {
                    const nextX = px + c;
                    const nextY = py + r;

                    // Bounds checking
                    if (nextX < 0 || nextX >= COLS || nextY >= ROWS) {
                        return true;
                    }

                    // Grid cell occupied checking
                    if (nextY >= 0 && this.grid[nextY][nextX] !== 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    // Check if current piece is resting on a block/floor
    isLanding() {
        if (!this.currentPiece) return false;
        return this.checkCollision(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y + 1);
    }

    // Reset lock delay timer if player moves/rotates while landing
    handleActionReset() {
        if (this.isLanding()) {
            if (this.lockDelayResets < this.maxLockDelayResets) {
                this.lockDelayCounter = 0;
                this.lockDelayResets++;
            }
        }
    }

    // Action: Move Left/Right/Down
    move(dir) {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        this.currentPiece.x += dir;
        if (this.checkCollision(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.currentPiece.x -= dir;
        } else {
            this.audio.playMove();
            this.updateGhostY();
            this.handleActionReset();
        }
    }

    // Action: Rotate Clockwise/Counter-Clockwise
    rotate(dir = 1) {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        
        const originalMatrix = this.currentPiece.matrix;
        const originalRotation = this.currentPiece.rotation;
        
        // Transpose and reverse rows (rotation logic)
        const N = this.currentPiece.matrix.length;
        let rotated = Array.from({ length: N }, () => Array(N).fill(0));
        
        for (let r = 0; r < N; r++) {
            for (let c = 0; c < N; c++) {
                if (dir === 1) {
                    rotated[c][N - 1 - r] = originalMatrix[r][c]; // CW
                } else {
                    rotated[N - 1 - c][r] = originalMatrix[r][c]; // CCW
                }
            }
        }

        const nextRotation = (originalRotation + dir + 4) % 4;
        this.currentPiece.matrix = rotated;
        this.currentPiece.rotation = nextRotation;

        // Perform wall-kicks checks
        const offsets = this.currentPiece.type === 'I' ? WALL_KICK_I_OFFSETS : WALL_KICK_OFFSETS;
        let success = false;

        // Compare kick offsets between old rotation and new rotation
        for (let i = 0; i < 5; i++) {
            const offStart = offsets[originalRotation][i];
            const offEnd = offsets[nextRotation][i];
            const kickX = offStart[0] - offEnd[0];
            const kickY = offStart[1] - offEnd[1];

            if (!this.checkCollision(this.currentPiece.matrix, this.currentPiece.x + kickX, this.currentPiece.y - kickY)) {
                this.currentPiece.x += kickX;
                this.currentPiece.y -= kickY;
                success = true;
                break;
            }
        }

        if (success) {
            this.audio.playRotate();
            this.updateGhostY();
            this.handleActionReset();
        } else {
            // Revert rotation
            this.currentPiece.matrix = originalMatrix;
            this.currentPiece.rotation = originalRotation;
        }
    }

    // Action: Hold
    hold() {
        if (!this.isPlaying || this.isPaused || this.isGameOver || !this.canHold) return;
        
        this.audio.playRotate();
        const nextHold = this.currentPiece.type;
        
        if (this.holdPiece === null) {
            this.holdPiece = nextHold;
            this.spawnPiece();
        } else {
            const prevHold = this.holdPiece;
            this.holdPiece = nextHold;
            this.currentPiece = {
                type: prevHold,
                matrix: JSON.parse(JSON.stringify(SHAPES[prevHold])),
                x: Math.floor((COLS - SHAPES[prevHold][0].length) / 2),
                y: prevHold === 'I' ? -1 : 0,
                rotation: 0
            };
            this.updateGhostY();
        }

        this.canHold = false;
    }

    // Action: Soft Drop (Fast down tick)
    softDrop() {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        this.currentPiece.y++;
        if (this.checkCollision(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.currentPiece.y--;
        } else {
            this.score += 1;
            this.updateScoreUI();
        }
        this.dropCounter = 0;
    }

    // Auto Gravity Drop (does not lock instantly on collision)
    autoDrop() {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        this.currentPiece.y++;
        if (this.checkCollision(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.currentPiece.y--;
        }
        this.dropCounter = 0;
    }

    // Action: Hard Drop
    hardDrop() {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        const droppedRows = this.ghostY - this.currentPiece.y;
        this.currentPiece.y = this.ghostY;
        this.score += droppedRows * 2;
        this.audio.playDrop();
        this.triggerShake();
        this.lockPiece();
        this.dropCounter = 0;
    }

    // Shakes the game board when hard drop or rows clear
    triggerShake() {
        const border = document.querySelector('.canvas-border');
        if (!border) return;
        border.classList.add('shake');
        setTimeout(() => border.classList.remove('shake'), 250);
    }

    // Locks the piece into the board matrix
    lockPiece() {
        const matrix = this.currentPiece.matrix;
        const px = this.currentPiece.x;
        const py = this.currentPiece.y;

        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c] !== 0) {
                    const blockY = py + r;
                    const blockX = px + c;

                    if (blockY >= 0) {
                        this.grid[blockY][blockX] = matrix[r][c];
                    }
                }
            }
        }

        this.clearLines();
        this.spawnPiece();
    }

    // Line clearing and score counting
    clearLines() {
        let linesCleared = 0;
        
        for (let y = ROWS - 1; y >= 0; y--) {
            if (this.grid[y].every(cell => cell !== 0)) {
                // Clear row
                const color = COLORS[this.grid[y].find(cell => cell !== 0) || 1];
                this.grid.splice(y, 1);
                // Prepend empty row
                this.grid.unshift(Array(COLS).fill(0));
                linesCleared++;
                
                // Blast neon particles at the cleared row
                const logicalWidth = this.canvas.width / Math.min(2, window.devicePixelRatio || 1);
                this.particles.createLineClear(y + linesCleared - 1, color, logicalWidth);
                y++; // re-check the same index since rows shifted
            }
        }

        if (linesCleared > 0) {
            this.audio.playClear();
            this.lines += linesCleared;
            
            // Score allocation (standard Nintendo Tetris-like guidelines scaled)
            const lineScores = [0, 100, 300, 500, 800];
            this.score += lineScores[linesCleared] * this.level;
            
            // Level Up logic (every 10 lines)
            const nextLevel = Math.floor(this.lines / 10) + 1;
            if (nextLevel > this.level) {
                this.level = nextLevel;
                this.audio.playLevelUp();
                // Speed adjustment formulas: speed increases as level increases
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 80);
            }

            this.updateScoreUI();
            this.triggerShake();
        }
    }

    updateScoreUI() {
        document.getElementById('score').innerText = String(this.score).padStart(6, '0');
        document.getElementById('level').innerText = this.level;
        document.getElementById('lines').innerText = this.lines;

        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('neo-tetris-highscore', this.highScore);
            this.updateHighScoreUI();
        }
    }

    updateHighScoreUI() {
        document.getElementById('high-score').innerText = String(this.highScore).padStart(6, '0');
    }

    pressLeft() {
        if (!this.inputs.left) {
            this.inputs.left = true;
            this.inputs.right = false; // Left takes precedence
            this.move(-1);
            this.lastInputDirection = -1;
            this.dasTimer = 0;
            this.arrTimer = 0;
        }
    }

    releaseLeft() {
        this.inputs.left = false;
        if (this.inputs.right) {
            this.lastInputDirection = 1;
            this.dasTimer = 0;
            this.arrTimer = 0;
        } else {
            this.lastInputDirection = 0;
        }
    }

    pressRight() {
        if (!this.inputs.right) {
            this.inputs.right = true;
            this.inputs.left = false; // Right takes precedence
            this.move(1);
            this.lastInputDirection = 1;
            this.dasTimer = 0;
            this.arrTimer = 0;
        }
    }

    releaseRight() {
        this.inputs.right = false;
        if (this.inputs.left) {
            this.lastInputDirection = -1;
            this.dasTimer = 0;
            this.arrTimer = 0;
        } else {
            this.lastInputDirection = 0;
        }
    }

    pressDown() {
        if (!this.inputs.down) {
            this.inputs.down = true;
            this.softDrop();
            this.softDropTimer = 0;
        }
    }

    releaseDown() {
        this.inputs.down = false;
    }

    clearInputs() {
        this.inputs.left = false;
        this.inputs.right = false;
        this.inputs.down = false;
        this.lastInputDirection = 0;
        this.dasTimer = 0;
        this.arrTimer = 0;
        this.softDropTimer = 0;
    }

    // State actions
    start() {
        this.clearInputs();
        if (this.loopRequestId) {
            cancelAnimationFrame(this.loopRequestId);
            this.loopRequestId = null;
        }
        this.grid = this.createGrid();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.dropInterval = 1000;
        this.holdPiece = null;
        this.nextQueue = [];
        this.isGameOver = false;
        this.isPaused = false;
        this.isPlaying = true;

        this.spawnPiece();
        this.updateScoreUI();
        
        // Hide overlay screen
        document.getElementById('overlay').classList.remove('active');
        document.querySelector('.canvas-border').classList.add('game-active');

        // BGM starting
        this.audio.startBGM();
        
        this.lastTime = performance.now();
        this.loopRequestId = requestAnimationFrame(this.gameLoopBound);
    }

    pause() {
        if (!this.isPlaying || this.isGameOver) return;
        this.isPaused = !this.isPaused;
        const overlay = document.getElementById('overlay');
        
        if (this.isPaused) {
            this.clearInputs();
            document.getElementById('overlay-title').innerText = "PAUSED";
            document.getElementById('overlay-subtitle').innerText = "游戏已暂停，按 P 键继续";
            document.getElementById('start-btn').innerText = "RESUME";
            overlay.classList.add('active');
            this.audio.stopBGM();
        } else {
            overlay.classList.remove('active');
            this.audio.startBGM();
            this.lastTime = performance.now();
            this.loopRequestId = requestAnimationFrame(this.gameLoopBound);
        }
    }

    gameOver() {
        this.clearInputs();
        this.isPlaying = false;
        this.isGameOver = true;
        this.loopRequestId = null;
        
        document.getElementById('overlay-title').innerText = "GAME OVER";
        document.getElementById('overlay-subtitle').innerText = `得分: ${this.score}\n挑战成功，请再次开始！`;
        document.getElementById('start-btn').innerText = "PLAY AGAIN";
        document.getElementById('overlay').classList.add('active');
        document.querySelector('.canvas-border').classList.remove('game-active');
        
        this.audio.stopBGM();
        this.audio.playGameOver();
    }

    gameLoop(timestamp) {
        if (!this.isPlaying || this.isPaused || this.isGameOver) {
            this.loopRequestId = null;
            return;
        }

        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        // 1. DAS & ARR Auto-Shift Logic
        if (this.lastInputDirection !== 0) {
            const isKeyHeld = (this.lastInputDirection === -1 && this.inputs.left) || 
                              (this.lastInputDirection === 1 && this.inputs.right);
            if (isKeyHeld) {
                this.dasTimer += deltaTime;
                if (this.dasTimer >= this.dasDelay) {
                    this.arrTimer += deltaTime;
                    while (this.arrTimer >= this.arrInterval) {
                        this.move(this.lastInputDirection);
                        this.arrTimer -= this.arrInterval;
                    }
                }
            } else {
                this.lastInputDirection = 0;
            }
        }

        // 2. Soft Drop Auto-Repeat Logic
        if (this.inputs.down) {
            this.softDropTimer += deltaTime;
            while (this.softDropTimer >= this.softDropInterval) {
                this.softDrop();
                this.softDropTimer -= this.softDropInterval;
            }
        }

        // 3. Lock delay / Gravity loop
        if (this.currentPiece) {
            if (this.isLanding()) {
                this.lockDelayCounter += deltaTime;
                if (this.lockDelayCounter >= this.lockDelayLimit) {
                    this.lockPiece();
                }
            } else {
                this.lockDelayCounter = 0;
                this.dropCounter += deltaTime;
                if (this.dropCounter > this.dropInterval) {
                    this.autoDrop();
                }
            }
        }

        this.particles.update();
        this.render();

        this.loopRequestId = requestAnimationFrame(this.gameLoopBound);
    }

    // --- Drawing & Rendering System ---
    render() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cw = this.canvas.width / dpr;
        const ch = this.canvas.height / dpr;
        const size = cw / COLS;

        // Clear and draw grid background
        this.ctx.fillStyle = '#040508';
        this.ctx.fillRect(0, 0, cw, ch);

        // Draw faint electronic cyber grid lines
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
        this.ctx.lineWidth = 1;
        for (let x = 0; x <= COLS; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * size, 0);
            this.ctx.lineTo(x * size, ch);
            this.ctx.stroke();
        }
        for (let y = 0; y <= ROWS; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * size);
            this.ctx.lineTo(cw, y * size);
            this.ctx.stroke();
        }

        // Draw settled grid blocks
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                if (this.grid[y][x] !== 0) {
                    this.drawBlock(this.ctx, x, y, size, this.grid[y][x], false);
                }
            }
        }

        // Draw current falling piece + projection ghost piece
        if (this.currentPiece) {
            // 1. Ghost Piece
            const matrix = this.currentPiece.matrix;
            for (let r = 0; r < matrix.length; r++) {
                for (let c = 0; c < matrix[r].length; c++) {
                    if (matrix[r][c] !== 0) {
                        this.drawBlock(this.ctx, this.currentPiece.x + c, this.ghostY + r, size, matrix[r][c], true);
                    }
                }
            }

            // 2. Active Piece
            for (let r = 0; r < matrix.length; r++) {
                for (let c = 0; c < matrix[r].length; c++) {
                    if (matrix[r][c] !== 0) {
                        // Spawning hidden checks
                        if (this.currentPiece.y + r >= 0) {
                            this.drawBlock(this.ctx, this.currentPiece.x + c, this.currentPiece.y + r, size, matrix[r][c], false);
                        }
                    }
                }
            }
        }

        // Render line elimination particles
        this.particles.draw(this.ctx);

        // Render Sidebar hold & previews
        this.drawHold();
        this.drawNexts();
    }

    // Draws single grid block (utilizing pre-rendered templates)
    drawBlock(ctx, x, y, size, colorIndex, isGhost) {
        const template = isGhost 
            ? this.ghostBlockTemplates[colorIndex] 
            : this.activeBlockTemplates[colorIndex];
        if (template) {
            ctx.drawImage(template, Math.round(x * size), Math.round(y * size), size, size);
        }
    }

    // Pre-renders block graphics to off-screen canvases to optimize performance
    createBlockTemplates(size) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const physicalSize = Math.round(size * dpr);
        
        if (this._lastTemplateSize === physicalSize) return;
        this._lastTemplateSize = physicalSize;

        this.activeBlockTemplates = [];
        this.ghostBlockTemplates = [];
        
        for (let i = 0; i <= 7; i++) {
            if (i === 0) {
                this.activeBlockTemplates.push(null);
                this.ghostBlockTemplates.push(null);
                continue;
            }
            
            const activeCanvas = document.createElement('canvas');
            activeCanvas.width = physicalSize;
            activeCanvas.height = physicalSize;
            const activeCtx = activeCanvas.getContext('2d');
            activeCtx.scale(dpr, dpr);
            this.drawSingleBlockDirect(activeCtx, size, i, false);
            this.activeBlockTemplates.push(activeCanvas);
            
            const ghostCanvas = document.createElement('canvas');
            ghostCanvas.width = physicalSize;
            ghostCanvas.height = physicalSize;
            const ghostCtx = ghostCanvas.getContext('2d');
            ghostCtx.scale(dpr, dpr);
            this.drawSingleBlockDirect(ghostCtx, size, i, true);
            this.ghostBlockTemplates.push(ghostCanvas);
        }
    }

    // Direct block rendering onto the template canvas
    drawSingleBlockDirect(ctx, size, colorIndex, isGhost) {
        const colorData = COLOR_DATA[colorIndex];
        if (!colorData) return;

        const color = colorData.hex;
        const padding = 2;
        const rx = padding;
        const ry = padding;
        const rSize = size - padding * 2;
        const radius = 4; // rounded corner

        ctx.save();
        if (isGhost) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.15;
            this.roundRect(ctx, rx - 1, ry - 1, rSize + 2, rSize + 2, radius + 0.5);
            ctx.stroke();

            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.globalAlpha = 0.45;
            this.roundRect(ctx, rx, ry, rSize, rSize, radius);
            ctx.stroke();
        } else {
            ctx.fillStyle = colorData.glow12;
            this.roundRect(ctx, rx - 3, ry - 3, rSize + 6, rSize + 6, radius + 1.5);
            ctx.fill();

            ctx.fillStyle = colorData.glow25;
            this.roundRect(ctx, rx - 1.5, ry - 1.5, rSize + 3, rSize + 3, radius + 0.5);
            ctx.fill();

            const gradient = ctx.createLinearGradient(rx, ry, rx + rSize, ry + rSize);
            gradient.addColorStop(0, '#ffffff');
            gradient.addColorStop(0.2, color);
            gradient.addColorStop(1, colorData.darkHex);
            
            ctx.fillStyle = gradient;
            this.roundRect(ctx, rx, ry, rSize, rSize, radius);
            ctx.fill();

            ctx.strokeStyle = 'rgba(255,255,255,0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(rx + 2, ry + rSize - 4);
            ctx.lineTo(rx + 2, ry + 2);
            ctx.lineTo(rx + rSize - 4, ry + 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Helper for rounded rectangles
    roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    // Darkens color for 3D depth border
    darkenColor(hex, percent) {
        let num = parseInt(hex.replace("#",""), 16),
        amt = Math.round(2.55 * percent * 100),
        R = (num >> 16) - amt,
        G = (num >> 8 & 0x00FF) - amt,
        B = (num & 0x0000FF) - amt;
        return "#" + (0x1000000 + (R<0?0:R>255?255:R)*0x10000 + (G<0?0:G>255?255:G)*0x100 + (B<0?0:B>255?255:B)).toString(16).slice(1);
    }

    // Renders hold block canvas
    drawHold() {
        const ctx = this.holdCtx;
        if (!ctx) return;
        const { width: w, height: h } = this.getLogicalCanvasSize(this.holdCanvas);
        ctx.clearRect(0, 0, w, h);

        if (this.holdPiece) {
            const matrix = SHAPES[this.holdPiece];
            const size = Math.min(w, h) * 0.18;
            const colorIdx = SHAPE_NAMES.indexOf(this.holdPiece) + 1;
            const offsetX = (w - matrix[0].length * size) / 2;
            const offsetY = (h - matrix.length * size) / 2;

            for (let r = 0; r < matrix.length; r++) {
                for (let c = 0; c < matrix[r].length; c++) {
                    if (matrix[r][c] !== 0) {
                        this.drawPreviewBlock(ctx, offsetX + c * size, offsetY + r * size, size, colorIdx);
                    }
                }
            }
        }
    }

    // Renders upcoming blocks previews
    drawNexts() {
        this.fillQueue();
        
        this.nextCtxs.forEach((ctx, idx) => {
            const canvas = this.nextCanvases[idx];
            const { width: w, height: h } = this.getLogicalCanvasSize(canvas);
            ctx.clearRect(0, 0, w, h);

            const type = this.nextQueue[idx];
            const matrix = SHAPES[type];
            // Main next preview is larger, secondary sub-previews are smaller
            const size = Math.min(w, h) * (idx === 0 ? 0.2 : 0.2);
            const colorIdx = SHAPE_NAMES.indexOf(type) + 1;
            
            const offsetX = (w - matrix[0].length * size) / 2;
            const offsetY = (h - matrix.length * size) / 2;

            for (let r = 0; r < matrix.length; r++) {
                for (let c = 0; c < matrix[r].length; c++) {
                    if (matrix[r][c] !== 0) {
                        this.drawPreviewBlock(ctx, offsetX + c * size, offsetY + r * size, size, colorIdx);
                    }
                }
            }
        });
    }

    getLogicalCanvasSize(canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        return {
            width: canvas.width / dpr,
            height: canvas.height / dpr
        };
    }

    drawPreviewBlock(ctx, x, y, size, colorIndex) {
        const colorData = COLOR_DATA[colorIndex];
        if (!colorData) return;

        const color = colorData.hex;
        const padding = 1.5;
        const rx = x + padding;
        const ry = y + padding;
        const rSize = size - padding * 2;
        const radius = 3;

        ctx.save();
        // Faint glow using pre-calculated values
        ctx.fillStyle = colorData.glow25;
        this.roundRect(ctx, rx - 1.5, ry - 1.5, rSize + 3, rSize + 3, radius + 0.5);
        ctx.fill();

        ctx.fillStyle = color;
        this.roundRect(ctx, rx, ry, rSize, rSize, radius);
        ctx.fill();
        ctx.restore();
    }

    // Themes cycling
    toggleTheme() {
        document.body.classList.remove(...this.themes.filter(t => t !== ''));
        this.currentThemeIndex = (this.currentThemeIndex + 1) % this.themes.length;
        const newTheme = this.themes[this.currentThemeIndex];
        if (newTheme) {
            document.body.classList.add(newTheme);
        }
    }
}

// --- Initialize and Event Handlers ---
window.addEventListener('DOMContentLoaded', () => {
    // Detect mobile or touch screen layout dynamically
    const isMobile = window.innerWidth <= 800 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    if (isMobile) {
        document.documentElement.classList.add('mobile-document');
        document.body.classList.add('mobile-shell');
    }

    const game = new Game();
    const mobileStage = document.body.classList.contains('mobile-shell')
        ? document.querySelector('.game-container')
        : null;

    function getLayoutSize(element) {
        const computed = window.getComputedStyle(element);
        const width = parseFloat(computed.width) || element.clientWidth || element.getBoundingClientRect().width;
        const height = parseFloat(computed.height) || element.clientHeight || element.getBoundingClientRect().height;
        return { width, height };
    }

    function syncMobileScale() {
        if (!mobileStage) return;

        const viewport = window.visualViewport || window;
        const safeGap = 16;
        const availableWidth = Math.max(1, viewport.width - safeGap);
        const availableHeight = Math.max(1, viewport.height - safeGap);
        const scale = Math.min(
            availableWidth / 390,
            availableHeight / 844
        );

        document.documentElement.style.setProperty('--mobile-scale', String(Math.max(0.2, scale)));
        document.documentElement.style.setProperty('--mobile-viewport-width', `${Math.round(viewport.width)}px`);
        document.documentElement.style.setProperty('--mobile-viewport-height', `${Math.round(viewport.height)}px`);
    }

    // Resize handler for responsive sizing of canvases (crisp drawings)
    function resizeCanvas() {
        const gameCanvas = document.getElementById('game-canvas');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const rect = getLayoutSize(gameCanvas);
        
        // Match resolution to styling dimensions multiplied by pixel ratio
        gameCanvas.width = Math.round(rect.width * dpr);
        gameCanvas.height = Math.round(rect.height * dpr);
        game.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const size = gameCanvas.width / dpr / COLS;
        game.createBlockTemplates(size);

        game.previewCanvases.forEach((canvas, index) => {
            const previewRect = getLayoutSize(canvas);
            const fallbackWidth = Number(canvas.getAttribute('width')) || previewRect.width || 100;
            const fallbackHeight = Number(canvas.getAttribute('height')) || previewRect.height || 100;
            const cssWidth = previewRect.width || fallbackWidth;
            const cssHeight = previewRect.height || fallbackHeight;

            canvas.width = Math.round(cssWidth * dpr);
            canvas.height = Math.round(cssHeight * dpr);
            game.previewContexts[index].setTransform(dpr, 0, 0, dpr, 0, 0);
        });
        
        game.render();
    }

    let resizeRafId = null;
    function scheduleResize() {
        if (resizeRafId) {
            cancelAnimationFrame(resizeRafId);
        }

        resizeRafId = requestAnimationFrame(() => {
            resizeRafId = null;
            syncMobileScale();
            resizeCanvas();
        });
    }

    window.addEventListener('resize', scheduleResize);
    window.visualViewport?.addEventListener('resize', scheduleResize);
    window.visualViewport?.addEventListener('scroll', scheduleResize);
    syncMobileScale();
    scheduleResize();
    // Timeout to make sure styling finishes painting
    setTimeout(scheduleResize, 200);

    // Keyboard Inputs
    window.addEventListener('keydown', e => {
        // Prevent default browser scrolling
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
            e.preventDefault();
        }

        if (e.code === 'KeyP' || e.code === 'Escape') {
            game.pause();
            return;
        }

        if (!game.isPlaying || game.isPaused || game.isGameOver) return;

        switch (e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                game.pressLeft();
                break;
            case 'ArrowRight':
            case 'KeyD':
                game.pressRight();
                break;
            case 'ArrowUp':
            case 'KeyX':
                game.rotate(1); // clockwise
                break;
            case 'KeyZ':
                game.rotate(-1); // counter-clockwise
                break;
            case 'ArrowDown':
            case 'KeyS':
                game.pressDown();
                break;
            case 'Space':
                game.hardDrop();
                break;
            case 'KeyC':
            case 'ShiftLeft':
            case 'ShiftRight':
                game.hold();
                break;
        }
    });

    window.addEventListener('keyup', e => {
        if (!game.isPlaying || game.isPaused || game.isGameOver) return;

        switch (e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                game.releaseLeft();
                break;
            case 'ArrowRight':
            case 'KeyD':
                game.releaseRight();
                break;
            case 'ArrowDown':
            case 'KeyS':
                game.releaseDown();
                break;
        }
    });

    // Button Clicks
    document.getElementById('start-btn').addEventListener('click', () => {
        // Initialize/resume Audio Context on user gesture
        game.audio.init();
        if (game.isPaused) {
            game.pause();
        } else {
            game.start();
        }
    });

    const setupToggleButton = (desktopId, mobileId, action, updateUI) => {
        const desktopBtn = document.getElementById(desktopId);
        const mobileBtn = document.getElementById(mobileId);
        
        const handler = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            game.audio.init();
            const state = action();
            if (updateUI) {
                if (desktopBtn) updateUI(desktopBtn, state);
                if (mobileBtn) updateUI(mobileBtn, state);
            }
        };

        if (desktopBtn) desktopBtn.addEventListener('click', handler);
        if (mobileBtn) mobileBtn.addEventListener('click', handler);
    };

    setupToggleButton('sound-btn', 'sound-btn-mobile', 
        () => {
            const isMuted = game.audio.toggleMute();
            if (isMuted) {
                game.audio.stopBGM();
            } else if (game.isPlaying && !game.isPaused) {
                game.audio.startBGM();
            }
            return isMuted;
        },
        (btn, isMuted) => {
            if (btn.classList.contains('mobile-only-btn')) {
                btn.textContent = isMuted ? '🔇' : '🔊';
            } else {
                btn.innerHTML = isMuted ? 
                    `<span class="icon">🔇</span>` : 
                    `<span class="icon">🔊</span>`;
            }
        }
    );

    setupToggleButton('theme-btn', 'theme-btn-mobile', 
        () => {
            game.toggleTheme();
            return null;
        }
    );

    // Mobile Controller buttons
    const bindMobileBtn = (id, action) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        
        const trigger = (e) => {
            e.preventDefault();
            game.audio.init();
            action();
        };

        btn.addEventListener('pointerdown', trigger);
    };

    // Helper to bind holding buttons (mobile & desktop clicking)
    const setupHoldMobileBtn = (id, pressAction, releaseAction) => {
        const btn = document.getElementById(id);
        if (!btn) return;

        const start = (e) => {
            e.preventDefault();
            if (e.pointerId !== undefined && btn.setPointerCapture) {
                btn.setPointerCapture(e.pointerId);
            }
            game.audio.init();
            pressAction();
        };

        const end = (e) => {
            e.preventDefault();
            if (e.pointerId !== undefined && btn.releasePointerCapture) {
                try {
                    btn.releasePointerCapture(e.pointerId);
                } catch (_) {
                    // Pointer capture can already be released if the pointer leaves the button.
                }
            }
            releaseAction();
        };

        btn.addEventListener('pointerdown', start);
        btn.addEventListener('pointerup', end);
        btn.addEventListener('pointercancel', end);
        btn.addEventListener('lostpointercapture', end);
    };

    // Setup holding for Left, Right and Down
    setupHoldMobileBtn('m-left', () => game.pressLeft(), () => game.releaseLeft());
    setupHoldMobileBtn('m-right', () => game.pressRight(), () => game.releaseRight());
    setupHoldMobileBtn('m-down', () => game.pressDown(), () => game.releaseDown());

    // Single-tap bindings
    bindMobileBtn('m-rot-cw', () => game.rotate(1));
    bindMobileBtn('m-rot-ccw', () => game.rotate(-1));
    bindMobileBtn('m-drop', () => game.hardDrop());
    bindMobileBtn('m-pause', () => game.pause());
});
