# Implementation Plan

- [x] 1. Implement Storage Manager for score persistence
  - Create StorageManager module with localStorage operations
  - Implement getHighScore, setHighScore, addGameSession, getGameHistory methods
  - Add error handling for localStorage unavailability and corrupted data
  - Initialize high score to zero when no previous data exists
  - Implement 10-session history limit with automatic oldest-session removal
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 5.4, 5.5_

- [ ]* 1.1 Write property test for score persistence
  - **Property 1: Score persistence round-trip**
  - **Validates: Requirements 1.1**

- [ ]* 1.2 Write property test for high score monotonicity
  - **Property 2: High score monotonicity**
  - **Validates: Requirements 1.3**

- [ ]* 1.3 Write property test for history size limit
  - **Property 3: Game history size limit**
  - **Validates: Requirements 5.4, 5.5**

- [x] 2. Integrate score persistence into game flow
  - Update endGame() function to save score and level to storage
  - Load and display high score on start screen
  - Update game over screen to show both current score and high score
  - Add logic to detect and handle new high score achievements
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ]* 2.1 Write unit test for game over screen display
  - Test that both current score and high score are displayed
  - _Requirements: 1.2_

- [x] 3. Implement striped trail rendering
  - Create TrailRenderer module with drawStripedTrail function
  - Calculate stripe segments based on trail positions and directions
  - Implement alternating dark purple (#790ECB) and light purple (#a855f7) pattern
  - Ensure stripes are parallel to movement direction
  - Maintain stripe continuity across direction changes
  - Replace existing trail rendering in drawGame() with striped version
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [ ]* 3.1 Write property test for striped trail rendering
  - **Property 5: Striped trail rendering**
  - **Validates: Requirements 2.1, 2.2, 2.3**

- [ ]* 3.2 Write unit tests for trail color constants
  - Verify dark purple uses #790ECB
  - Verify light purple variant is defined
  - _Requirements: 2.4, 2.5_

- [x] 4. Implement particle system with explosion and confetti effects
  - Create ParticleSystem module with particle array and update/render methods
  - Implement Particle object structure with position, velocity, life, color, size, type
  - Create createExplosion() function that generates radially-distributed particles at collision point
  - Create createConfetti() function that generates falling particles with multiple colors
  - Implement particle update logic with velocity, gravity, and life decay
  - Implement particle rendering on canvas
  - Add particle system update and render calls to game loop
  - Cap active particles at 200 for performance
  - _Requirements: 3.1, 3.2, 3.4, 4.1, 4.2, 4.3_

- [ ]* 4.1 Write property test for explosion particle radiation
  - **Property 6: Explosion particle radiation**
  - **Validates: Requirements 3.1, 3.2**

- [ ]* 4.2 Write property test for confetti triggering
  - **Property 7: Confetti triggering**
  - **Validates: Requirements 4.1**

- [ ]* 4.3 Write property test for confetti particle behavior
  - **Property 8: Confetti particle behavior**
  - **Validates: Requirements 4.2, 4.3**

- [ ]* 4.4 Write unit test for explosion particle colors
  - Verify explosion uses purple and white colors
  - _Requirements: 3.4_

- [x] 5. Add game history UI and high score celebration
  - Create game history view UI with toggle button
  - Implement renderGameHistory() function to display past sessions
  - Sort and display sessions by timestamp (most recent first)
  - Show score and difficulty level for each session
  - Add "New High Score!" message display on game over screen
  - Trigger confetti animation when new high score is achieved
  - Integrate explosion effect into collision handling in endGame()
  - _Requirements: 4.5, 5.1, 5.2, 5.3_

- [ ]* 5.1 Write property test for history ordering and completeness
  - **Property 4: History ordering**
  - **Validates: Requirements 5.2, 5.3**

- [ ]* 5.2 Write property test for game history rendering
  - **Property 9: Game history completeness**
  - **Validates: Requirements 5.1**

- [ ]* 5.3 Write unit test for new high score message
  - Verify "New High Score!" message appears
  - _Requirements: 4.5_

- [x] 6. Final checkpoint - Ensure all features work together
  - Test complete game flow: play game, trigger collision with explosion, save score
  - Verify high score updates and confetti appears for new records
  - Test game history view displays correctly
  - Verify striped trail renders properly during gameplay
  - Ensure localStorage persistence works across page reloads
  - Confirm all visual effects perform smoothly at 60 FPS
  - Ask the user if questions arise
