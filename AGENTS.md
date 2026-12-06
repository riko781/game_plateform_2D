# AGENTS.md for game_plateform_2D

## Entry Points
- Main game: `/src/main.js` (Phaser scene setup)
- Player state machine: `/src/state/StateMachine.js`
- Levels: `/src/levels/{1,2,3}.js`, managed by `LevelManager.js`
- Player class: `/src/Player.js`
- Entry HTML: `/index.html`

## Development Commands
```bash
npm run dev        # Vite dev server (opens browser)
npm run build      # Build for production to ./dist
npm run preview    # Preview built site locally
npm run deploy     # Deploy to gh-pages
```

## Project Structure
- `/src/` - Game logic: Player, Enemy, platforms, doors, leviers, state machine
- `/src/state/` - State classes (Idle, Jump, Dash, Dead, Winner, etc.)
- `/src/core/GameplayConstants.js` - Constants: GRAVITY, SPEED, JUMP_FORCE, timing values
- `/src/levels/` - Level definitions using Tiled tilemap JSONs
- `/assets/` - Game assets: spritesheets (`player-Sheet.png`, `enemy-Sheet.png`), tiles, maps
- `/vite.config.js` - Sets Vite base path for gh-pages deployment

## Touches Clavier (AZERTY)

| Touche | Action |
|--------|--------|
| **←** (Curseur gauche) | Avancer / Mouvement droit |
| **→** (Curseur droite) | Reculer / Mouvement gauche |
| **↑** (Curseur haut) | Dash / Boost rapide (1 frame seulement) |
| **Espace** | Sauter (avec buffer de saut et coyote time) |
| **H** | Attaquer / Interagir avec ennemis/portes |

## Testing & Linting
- No test suite configured yet (no Jest/Vitest/Mocha)
- No lint/format config present (.eslintrc, .prettierrc)
- Add tests to `/tests/` or use existing patterns in `/src/`

## State Machine Pattern
Player uses state machine with `transitionTo()` method. Each state has:
- `enter(player)` - Called on transition into state
- `update(player, delta)` - Runs each frame; may return next state
- States are singletons imported from `/src/state/StateMachine.js`

## Build Order for Full Verification
```bash
npm run dev      # Start dev server and verify game runs live
# or for production:
npm run build    # Produces ./dist/
npm run preview  # Verify built output locally
npm run deploy   # Deploy to GitHub Pages
```

## Common Operations
- Add new level: Create file in `/src/levels/`, register in `LevelManager.js` levels array
- Modify player behavior: Edit `/src/state/StateMachine.js` state classes
- Add enemies: Extend `/src/Enemy.js` or create new entity files
- Change timing/mechanics: Edit `/src/core/GameplayConstants.js`

## Quirks & Gotchas
1. **Dev server**: Opens browser automatically; check console for asset load errors
2. **Assets folder**: Ensure sprites and tilemap images exist before running dev
3. **Base URL**: `vite.config.js` sets base path - required for gh-pages deployment
4. **Tiled maps**: Level JSONs in `/assets/maps/` - validate Tiled export format
5. **Physics**: Uses Arcade physics with gravity defined in constants
