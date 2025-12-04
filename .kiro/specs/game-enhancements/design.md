# Design Document

## Overview

This design extends the Squeegee game with three major enhancement areas: persistent score tracking with game history, enhanced visual trail rendering with striped patterns, and particle-based visual effects for collision and high score events. The implementation maintains the existing vanilla JavaScript architecture while adding localStorage integration and canvas-based particle systems.

## Architecture

### High-Level Structure

The enhancements integrate into the existing game architecture through:

1. **Storage Layer**: New module for localStorage operations handling score persistence and game history
2. **Visual Effects System**: Particle engine for explosions and confetti animations
3. **Enhanced Rendering**: Modified trail rendering with stripe patterns
4. **UI Extensions**: Additional UI elements for displaying high scores and game history

### Component Interaction

```
Game Loop
    ├─> Update Game State
    ├─> Storage Manager (read/write scores)
    ├─> Particle System (update particles)
    └─> Render Pipeline
        ├─> Draw Striped Trail
        ├─> Draw Particles
        └─> Draw Kiro
```

## Components and Interfaces

### Storage Manager

Handles all localStorage operations for scores and game history.

```javascript
const StorageManager = {
    // Get high score from storage
    getHighScore: () => number,
    
    // Save new high score
    setHighScore: (score: number) => void,
    
    // Add game session to history
    addGameSession: (score: number, level: string, timestamp: number) => void,
    
    // Get game history (max 10 sessions)
    getGameHistory: () => Array<{score, level, timestamp}>,
    
    // Check if current score is a new high score
    isNewHighScore: (score: number) => boolean
}
```

### Particle System

Manages particle-based visual effects for explosions and confetti.

```javascript
const ParticleSystem = {
    particles: [],
    
    // Create explosion particles at position
    createExplosion: (x: number, y: number) => void,
    
    // Create confetti particles
    createConfetti: () => void,
    
    // Update all active particles
    update: () => void,
    
    // Render all active particles
    render: (ctx: CanvasRenderingContext2D) => void,
    
    // Clear all particles
    clear: () => void
}

// Particle object structure
Particle {
    x: number,
    y: number,
    vx: number,  // velocity x
    vy: number,  // velocity y
    life: number,  // remaining lifetime (0-1)
    color: string,
    size: number,
    type: 'explosion' | 'confetti'
}
```

### Trail Renderer

Enhanced trail rendering with stripe patterns.

```javascript
const TrailRenderer = {
    // Render trail with striped pattern
    drawStripedTrail: (ctx: CanvasRenderingContext2D, trail: Array, kiro: Object) => void,
    
    // Calculate stripe segments based on direction
    calculateStripeSegments: (trail: Array) => Array<{x, y, width, height, color}>,
    
    // Colors for stripes
    DARK_PURPLE: '#790ECB',
    LIGHT_PURPLE: '#a855f7'
}
```

### UI Manager

Handles display of high scores and game history.

```javascript
const UIManager = {
    // Update high score display
    updateHighScoreDisplay: (highScore: number) => void,
    
    // Show new high score message with confetti
    showNewHighScoreMessage: () => void,
    
    // Toggle game history view
    toggleGameHistory: () => void,
    
    // Render game history list
    renderGameHistory: (history: Array) => void
}
```

## Data Models

### Game Session

```javascript
{
    score: number,           // Final score for the session
    level: string,           // 'beginner' | 'intermediate' | 'expert'
    timestamp: number,       // Unix timestamp
    isHighScore: boolean     // Whether this was a high score
}
```

### Particle

```javascript
{
    x: number,              // Canvas x position
    y: number,              // Canvas y position
    vx: number,             // Velocity in x direction
    vy: number,             // Velocity in y direction
    life: number,           // Remaining lifetime (1.0 to 0.0)
    decay: number,          // Rate of life decay per frame
    color: string,          // Particle color (hex or rgba)
    size: number,           // Particle radius in pixels
    type: string            // 'explosion' | 'confetti'
}
```

### Storage Schema

LocalStorage keys and value structures:

```javascript
// Key: 'squeegee_highScore'
// Value: number (integer)

// Key: 'squeegee_gameHistory'
// Value: JSON string of array
[
    {
        score: number,
        level: string,
        timestamp: number,
        isHighScore: boolean
    },
    // ... up to 10 sessions
]
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated:
- Properties 1.1 and 1.3 both test storage operations and can be combined into a comprehensive storage round-trip property
- Properties 2.1, 2.2, and 2.3 all test trail rendering and can be verified together
- Properties 5.2 and 5.3 both test history display and can be combined
- Properties 5.4 and 5.5 both test history size limits and can be combined

### Storage Properties

**Property 1: Score persistence round-trip**
*For any* valid score and difficulty level, saving a game session and then loading from storage should preserve the score and level values exactly.
**Validates: Requirements 1.1**

**Property 2: High score monotonicity**
*For any* sequence of game scores, the stored high score should never decrease and should always equal the maximum score seen so far.
**Validates: Requirements 1.3**

**Property 3: Game history size limit**
*For any* number of game sessions added to history, the stored history should never exceed 10 sessions, and when an 11th session is added, the oldest session should be removed.
**Validates: Requirements 5.4, 5.5**

**Property 4: History ordering**
*For any* game history, all sessions should be ordered by timestamp with the most recent first, and each rendered session should include both score and difficulty level.
**Validates: Requirements 5.2, 5.3**

### Visual Effects Properties

**Property 5: Striped trail rendering**
*For any* trail with at least two segments, the rendered output should contain alternating dark purple (#790ECB) and light purple stripes aligned parallel to the movement direction, with continuity maintained across direction changes.
**Validates: Requirements 2.1, 2.2, 2.3**

**Property 6: Explosion particle radiation**
*For any* collision position, the created explosion particles should all have velocity vectors pointing away from the collision point (radial distribution).
**Validates: Requirements 3.1, 3.2**

**Property 7: Confetti triggering**
*For any* pair of scores (current, previous), confetti particles should be created if and only if current score exceeds previous high score.
**Validates: Requirements 4.1**

**Property 8: Confetti particle behavior**
*For any* confetti particle set, all particles should have downward velocity (positive vy) and the set should contain at least three distinct colors.
**Validates: Requirements 4.2, 4.3**

**Property 9: Game history completeness**
*For any* game history, rendering the history should produce output that includes all sessions with their scores and levels visible.
**Validates: Requirements 5.1**

## Error Handling

### Storage Errors

1. **localStorage Unavailable**: If localStorage is not available (private browsing, quota exceeded), gracefully degrade to session-only scores
2. **Corrupted Data**: If stored data is invalid JSON or has wrong structure, reset to empty state
3. **Quota Exceeded**: If storage quota is exceeded, remove oldest history entries until save succeeds

### Particle System Errors

1. **Performance Degradation**: If particle count exceeds 200, stop creating new particles until count drops
2. **Invalid Positions**: Clamp particle positions to canvas bounds to prevent rendering errors

### Rendering Errors

1. **Empty Trail**: Handle empty trail array without errors (no stripes to render)
2. **Invalid Colors**: Fallback to default colors if specified colors are invalid

## Testing Strategy

### Unit Testing

We'll use minimal unit tests focused on:
- Storage manager initialization with empty localStorage
- Particle creation with specific parameters
- Color constant validation
- UI element existence checks

### Property-Based Testing

We'll use **fast-check** (JavaScript property-based testing library) for comprehensive testing:

**Configuration**:
- Minimum 100 iterations per property test
- Each test tagged with format: `**Feature: game-enhancements, Property {number}: {property_text}**`
- One property-based test per correctness property

**Test Generators**:
- `arbitraryScore()`: Generate random valid scores (0-10000)
- `arbitraryLevel()`: Generate random difficulty levels ('beginner', 'intermediate', 'expert')
- `arbitraryGameSession()`: Generate random game session objects
- `arbitraryTrail()`: Generate random trail arrays with positions and directions
- `arbitraryPosition()`: Generate random canvas positions
- `arbitraryParticle()`: Generate random particle objects

**Property Tests**:
1. Score persistence round-trip (Property 1)
2. High score monotonicity across sequences (Property 2)
3. History size limit enforcement (Property 3)
4. History ordering and completeness (Property 4)
5. Striped trail pattern validation (Property 5)
6. Explosion particle radiation (Property 6)
7. Confetti triggering conditions (Property 7)
8. Confetti particle properties (Property 8)
9. Game history rendering completeness (Property 9)

### Integration Testing

- End-to-end game flow with score saving
- Visual verification of particle effects
- localStorage persistence across page reloads

## Implementation Notes

### Performance Considerations

1. **Particle Limits**: Cap active particles at 200 to maintain 60 FPS
2. **Storage Throttling**: Debounce localStorage writes to avoid excessive I/O
3. **Rendering Optimization**: Use requestAnimationFrame for smooth particle animations

### Browser Compatibility

- localStorage API (supported in all modern browsers)
- Canvas 2D context (existing requirement)
- No external dependencies required

### Visual Design

- Use Kiro brand colors (purple-500: #790ECB)
- Maintain existing dark theme aesthetic
- Particle effects should feel satisfying but not overwhelming
- Smooth transitions between game states

## Future Enhancements

Potential future additions (out of scope for MVP):
- Online leaderboards
- Achievement system
- Sound effects for collisions and high scores
- Customizable trail colors
- Game replay functionality
