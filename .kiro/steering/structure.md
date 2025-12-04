# Project Structure

## Root Files
```
├── index.html          # Main HTML file with canvas and UI screens
├── game.js             # Core game logic, state management, and rendering
├── style.css           # All visual styling and layout
├── kiro-logo.png       # Player character sprite
└── scratchpad          # Development notes/scratch work
```

## Code Organization

### game.js Architecture
- **Constants** - Grid size, canvas dimensions, speed settings
- **Game State** - Current state (start/playing/gameOver), score, level
- **Player Object** - Kiro position, direction, and movement queue
- **Trail System** - Array of position segments for collision detection
- **Event Handlers** - Keyboard input and level selection
- **Game Loop** - Update and render cycle using requestAnimationFrame

### Key Game Systems
1. **Movement System** - Frame-based movement with direction queuing
2. **Collision Detection** - Wall and trail intersection checks
3. **Scoring System** - Points awarded on direction changes
4. **Rendering Pipeline** - Trail drawing followed by player sprite

### HTML Structure
- `.game-container` - Main wrapper
- `.score-board` - Score display
- `#gameCanvas` - 600x600px game area
- `.screen` elements - Start and game over overlays

## Conventions
- Grid-based coordinates (0-19 on each axis)
- 30px grid cell size
- Frame counting for speed control
- Direction queuing to prevent invalid 180° turns
