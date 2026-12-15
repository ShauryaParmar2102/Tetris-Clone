// Defines the seven Tetris shapes using 2D arrays.
// 1 represents a filled block and 0 represents an empty space.
const SHAPES = [
    // I - Straight piece
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
    ],
    // J - J-shaped piece
    [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0],
    ],
    // L - L-shaped piece
    [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0],
    ],
    // O - Square piece
    [
        [1, 1],
        [1, 1],
    ],
    // S - S-shaped piece
    [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0],
    ],
    // T - T-shaped piece
    [
        [1, 1, 1],
        [0, 1, 0],
        [0, 0, 0],
    ],
    // Z - Z-shaped piece
    [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0],
    ],
];

// Stores the colour of each Tetris shape.
// Each colour corresponds to the same index in SHAPES.
const SHAPE_COLORS = [
    '#00BCD4',
    '#485FE5',
    '#FF9800',
    '#FFEB3B',
    '#4CAF50',
    '#A629BC',
    '#F44336',
];

// Defines the colours used throughout the game's interface.
const COLOR_SIDEBAR_BORDER = '#ddd';
const COLOR_EMPTY_BLOCK = '#343434';
const COLOR_GAME_OVER_OVERLAY = '#000000bb';
const COLOR_FONT = '#FFF';

// Defines the size of each block in pixels.
const BLOCK_SIZE = 60;

// Sets the background colour of the game.
const BLOCK_BACKGROUND = '#292929';

// Defines the initial falling speed of the pieces.
const GRAVITY_SPEED = 1;

// Controls how gradually the falling speed increases.
const GRAVITY_ACCELERATION = 0.00001;

// After reaching this progress, the piece moves down.
const GRAVITY_THRESHOLD = 1000;

// Defines the number of columns and rows in the playing grid.
const GRID_COLS = 10;
const GRID_ROWS = 20;

// Calculates the dimensions of the playing grid in pixels.
const GRID_WIDTH = GRID_COLS * BLOCK_SIZE;
const GRID_HEIGHT = GRID_ROWS * BLOCK_SIZE;

// Defines the sidebar border thickness and width in blocks.
const SIDEBAR_BORDER = 20;
const SIDEBAR_WIDTH_BLOCKS = 6;

// Limits the maximum frame time in milliseconds.
const MAX_DT = 100;

// Determines how long a key must be held before repeating.
const INPUT_REPEAT_THRESHOLD = 400;

// Determines the interval between repeated input actions.
const INPUT_REPEAT_INTERVAL = 5;

// Maps keyboard keys to their corresponding game actions.
const KEY_TO_INPUT_TYPE = {
    a: 'moveLeft',
    d: 'moveRight',
    s: 'moveDown',
    w: 'rotate',
    ' ': 'hardDrop',
    r: 'restart',
};

// Calculates the sidebar width in pixels.
const SIDEBAR_WIDTH = SIDEBAR_WIDTH_BLOCKS * BLOCK_SIZE;

// Calculates the starting position of the sidebar content.
const SIDEBAR_CONTENT_X = GRID_COLS * BLOCK_SIZE + SIDEBAR_BORDER + BLOCK_SIZE;
const SIDEBAR_CONTENT_Y = BLOCK_SIZE;

// Calculates the total dimensions of the canvas.
const CANVAS_WIDTH = GRID_COLS * BLOCK_SIZE + SIDEBAR_BORDER + SIDEBAR_WIDTH;
const CANVAS_HEIGHT = GRID_ROWS * BLOCK_SIZE;

// Represents an empty cell in the playing grid.
const BLOCK_EMPTY = -1;

// Defines the different stages of keyboard input.
const INPUT_STATE_INITIAL = 0;
const INPUT_STATE_CHARGING = 1;
const INPUT_STATE_REPEATING = 2;

// Initialises the canvas and returns its 2D drawing context.
function initCanvas() {
    const canvas = document.getElementById('game');

    // Sets the dimensions of the canvas.
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    canvas.style.visability = 'visible';

    return canvas.getContext('2d');
}

// Creates an empty two-dimensional playing grid.
function makeEmptyGrid() {
    return Array.from({ length: GRID_ROWS }, () => {
        // Fills every cell in each row with BLOCK_EMPTY.
        return Array(GRID_COLS).fill(BLOCK_EMPTY);
    });
}

// Returns random value from {0, 1, ..., n - 1}
function getRandomIndex(n) {
    return Math.floor(Math.random() * n)
}

// Randomly selects the ID of one of the seven Tetris shapes.
function getRandomShapeId() {
    return getRandomIndex(SHAPES.length);
}

// Creates a new Tetris piece with a shape and starting position.
function createCurrentPiece(shapeId) {
    const shape = SHAPES[shapeId]

    return {
        shapeId,
        shape,
        position: {
            // Selects a random horizontal position within the grid.
            x: getRandomIndex(GRID_COLS - shape[0].length + 1),

            // Starts the piece at the top of the grid.
            y: 0,
        },
    };
}

// Creates the initial state of a new game.
function getInitialState() {
    // Randomly selects the first piece.
    const initialShapeId = getRandomShapeId();

    return {
        // Indicates whether the game has ended.
        isGameOver: false,

        // Starts the player's score at zero.
        score: 0,

        // Tracks the total number of rows cleared.
        rowsCleared: 0,

        // Stores the progress and speed of gravity.
        gravity: {
            progress: 0,
            speed: GRAVITY_SPEED,
        },

        // Creates the first active piece.
        currentPiece: createCurrentPiece(initialShapeId),

        // Randomly selects the next piece.
        nextShapeId: getRandomShapeId(),

        // Creates an empty playing grid.
        grid: makeEmptyGrid(),
    };
}

// Checks whether a shape can fit at a particular grid position
// without colliding with walls, the floor or existing blocks.
function canGridFitShape(grid, shape, shapeX, shapeY) {
    return shape.every((row, i) => {
        // Calculates the vertical position of the shape's row.
        const gridY = shapeY + i;

        return row.every((isSolid, j) => {
            // Ignores empty spaces within the shape.
            if (!isSolid) {
                return true;
            }

            // Below the floor - collision
            if (gridY >= grid.length) {
                return false;
            }

            // Outside the walls - collision
            const gridX = shapeX + j;
            if (gridX < 0 || gridX >= grid[0].length) {
                return false;
            }

            // Finally, check if the place is free
            return grid[gridY][gridX] === BLOCK_EMPTY;
        });
    });
}

// Attempts to move the current piece in a specified direction.
function moveCurrentPiece(grid, currentPiece, moveX, moveY) {
    // Extracts the shape and its current position.
    const {shape, position} = currentPiece;
    const {x, y} = position;

    // Checks whether the piece can fit at the new position.
    const canMove = canGridFitShape(grid, shape, x + moveX, y + moveY)

    // Only updates the position if there is no collision.
    if(canMove) {
        position.x += moveX;
        position.y += moveY;
    }

    // Returns whether the movement was successful.
    return canMove;
}

// Rotates a shape's 2D array 90 degrees clockwise.
function rotate(shape) {
    // Creates a new array by converting columns into rows
    // and reversing the order of the original rows.
    return Array.from( { length: shape[0].length }, (_, i) => 
        Array.from(
            {length: shape.length},
            (_, j) => shape[shape.length - 1 - j][i]
        )
    )
}

// Attempts to rotate the currently active Tetris piece.
function rotateCurrentPiece(grid, currentPiece) {
    const {shape, position} = currentPiece;

    // Generates the rotated version of the shape.
    const newShape = rotate(shape);

    // Only applies the rotation if the new shape fits in the grid.
    if (canGridFitShape(grid, newShape, position.x, position.y)) {
        currentPiece.shape = newShape;
    }
}

// Manages keyboard input timing and repeated actions.
function handleInputState(input, dt) {
    // Returns false if the key is not currently active.
    if (!input) {
        return false;
    }

    // Adds the elapsed frame time to the input timer.
    input.timer += dt;

    // Determines the action based on the current input state.
    switch(input.state) {
        // Performs the action immediately when the key is first pressed.
        case INPUT_STATE_INITIAL:
        input.state = INPUT_STATE_CHARGING;
        return true;

    // Waits until the key has been held long enough to repeat.
    case INPUT_STATE_CHARGING:
        const isCharged = input.timer >= INPUT_REPEAT_THRESHOLD;

        if(isCharged) {
            input.state = INPUT_STATE_REPEATING;
            input.timer = 0;
        }

        return isCharged;

    // Repeats the action at the specified interval.
    case INPUT_STATE_REPEATING:
        const shouldRepeat = input.timer >= INPUT_REPEAT_INTERVAL;

        if (shouldRepeat) {
            input.timer = 0;
        }

        return shouldRepeat;
    }
}

// Updates the current piece based on the player's keyboard inputs.
function updateCurrentPiece(state, inputs, dt) {
    const { grid, currentPiece } = state;

    // Checks whether a particular input action should be performed.
    const isInputActive = (inputType) => handleInputState(inputs[inputType], dt);

    // Moves the piece one column to the left when A is pressed.
    if (isInputActive('moveLeft')) {
        moveCurrentPiece(grid, currentPiece, -1, 0);
    }

    // Moves the piece one column to the right when D is pressed.
    if (isInputActive('moveRight')) {
        moveCurrentPiece(grid, currentPiece, 1, 0);
    }

    // Rotates the piece clockwise when W is pressed.
    if (isInputActive('rotate')) {
        rotateCurrentPiece(grid, currentPiece);
    }

    // Moves the piece down when S is pressed.
    if (isInputActive('moveDown')) {
        moveCurrentPieceDown(state);
    }

    // Instantly drops the piece when the spacebar is pressed.
    if (isInputActive('hardDrop')) {
        // Continues moving down until the piece cannot move further.
        while (moveCurrentPieceDown(state)) {}
    }
}

// Attaches a landed Tetris piece permanently to the playing grid.
function attachToGrid(grid, currentPiece) {
    const {shapeId, shape, position} = currentPiece;

    // Loops through every row and column of the shape.
    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[0].length; j++) {

            // Only attaches filled blocks to the grid.
            if (shape[i][j]) {

                // Stores the shape ID in the corresponding grid cell.
                grid[position.y + i][position.x + j] = shapeId;
            }
        }
    }
}

// Removes completed rows and shifts remaining rows down.
function clearCompleteLines(grid) {
    // Tracks the number of completed rows.
    let clearedLines = 0;

    // Checks every row starting from the bottom of the grid.
    for (let i = grid.length -1 ; i >= 0; i--) {

        // Checks whether every cell in the row is occupied.
        if (grid[i].every(cell => cell !== BLOCK_EMPTY)) {
            clearedLines++;

        // Moves incomplete rows down to fill the cleared spaces.
        } else if (clearedLines > 0) {
            grid[i + clearedLines] = [...grid[i]]
        }
    }

    // Clear top rows
    for (let i = 0; i < clearedLines; i++) {
        grid[i].fill(BLOCK_EMPTY);
    }

    // Returns the number of completed rows removed.
    return clearedLines;
}

// Handles what happens when the current piece lands.
function handleCurrentPieceLanding(state) {
    // Permanently attaches the landed piece to the grid.
    attachToGrid(state.grid, state.currentPiece);

    // Removes completed lines from the grid.
    const clearedLines = clearCompleteLines(state.grid);

    // Awards points based on how many lines are cleared at once.
    const lineScores = [0, 100, 300, 500, 800];

    // Awards 10 points for landing a piece,
    // plus bonus points for clearing complete lines.
    state.score += 10 + (lineScores[clearedLines] || 0);

    // Updates the total number of rows cleared.
    state.rowsCleared += clearedLines;

    // Creates a new piece using the next shape ID.
    const newPiece = createCurrentPiece(state.nextShapeId);
    const {shape, position} = newPiece;

    // Checks whether the new piece can spawn successfully.
    if (canGridFitShape(state.grid, shape, position.x, position.y)) {

        // Makes the new piece the active piece.
        state.currentPiece = newPiece;

        // Randomly selects another upcoming piece.
        state.nextShapeId = getRandomShapeId();

    } else {
        // Ends the game if the new piece cannot fit.
        state.isGameOver = true;
    }
}

// Attempts to move the current piece down by one row.
function moveCurrentPieceDown(state) {
    // Resets gravity progress whenever a downward movement is attempted.
    state.gravity.progress = 0;

    // Attempts to move the piece one row down.
    const didMove = moveCurrentPiece(state.grid, state.currentPiece, 0, 1);

    // Handles the piece landing if it cannot move down.
    if(!didMove) {
        handleCurrentPieceLanding(state)
    }

    // Returns whether the downward movement was successful.
    return didMove;
}

// Controls the automatic falling movement of Tetris pieces.
function updateGravity(state, dt) {
    // Gradually increases the falling speed over time.
    state.gravity.speed += GRAVITY_ACCELERATION * dt;

    // Accumulates gravity progress using the elapsed frame time.
    state.gravity.progress += state.gravity.speed * dt;

    // Moves the piece down when gravity reaches the threshold.
    if (state.gravity.progress >= GRAVITY_THRESHOLD) {
        moveCurrentPieceDown(state);
    }
}

// Resets the game to its original starting state.
function resetGameState(state) {
    // Replaces the current state's properties with initial values.
    Object.assign(state, getInitialState())
}

// Updates the game's logic during each frame.
function update(state, inputs, dt) {
    // Checks whether the game has ended.
    if (state.isGameOver) {

        // Restarts the game when R is pressed.
        if (inputs.restart) {
            resetGameState(state);
        }

    } else {
        // Updates the active piece using keyboard inputs.
        updateCurrentPiece(state, inputs, dt);

        // Updates the automatic falling movement.
        updateGravity(state, dt);
    }
}

// Draws an individual coloured block on the canvas.
function DrawBlock(ctx, color, x, y) {
    // Sets the block's colour.
    ctx.fillStyle = color;

    // Draws the block with a small gap between neighbouring blocks.
    ctx.fillRect(x + 1, y + 1, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
} 

// Draws an entire Tetris shape on the canvas.
function drawShape(ctx, shape, colorId, x, y) {
    // Retrieves the colour associated with the shape.
    const color = SHAPE_COLORS[colorId];

    // Loops through the rows and columns of the shape.
    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[0].length; j++) {

            // Only draws filled blocks within the shape.
            if (shape[i][j]) {

                // Converts the shape's array position into pixel coordinates.
                DrawBlock(ctx, color, x + j * BLOCK_SIZE, y + i * BLOCK_SIZE);
            }
        }
    }
}

// Renders the entire game interface during each frame.
function render(ctx, state) {
    // Clears the previous frame by drawing the background.
    ctx.fillStyle = BLOCK_BACKGROUND;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Extracts the information required to render the game.
    const {grid, currentPiece, nextShapeId} = state;

    // Loops through every cell in the playing grid.
    for (let i = 0; i <grid.length; i++ ) {
        for (let j = 0; j < grid[i].length; j++) {
            const colorId = grid[i][j];

            // Uses the empty block colour or the corresponding shape colour.
            const color = colorId === BLOCK_EMPTY ? COLOR_EMPTY_BLOCK : SHAPE_COLORS[colorId];

            // Draws the grid cell at its pixel position.
            DrawBlock(ctx, color, j * BLOCK_SIZE, i * BLOCK_SIZE);
        }
    }

    // Draws the currently active Tetris piece.
    drawShape(
        ctx,
        currentPiece.shape,
        currentPiece.shapeId,
        currentPiece.position.x * BLOCK_SIZE,
        currentPiece.position.y * BLOCK_SIZE
    )

    // Draws a preview of the next Tetris piece in the sidebar.
    drawShape(
        ctx, 
        SHAPES[nextShapeId], 
        nextShapeId, 
        SIDEBAR_CONTENT_X, 
        BLOCK_SIZE
    );

    // Draws the border separating the playing grid and sidebar.
    ctx.fillStyle = COLOR_SIDEBAR_BORDER;
    ctx.fillRect(GRID_COLS * BLOCK_SIZE, 0, SIDEBAR_BORDER, CANVAS_HEIGHT);

    // Configures the font, colour and alignment of the score text.
    ctx.font = 'bold 32px monospace';
    ctx.fillStyle = COLOR_FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Formats the score with leading zeros to at least seven digits.
    const score = `${state.score}`.padStart(7, 0);

    // Displays the score label and current score in the sidebar.
    ctx.fillText('Score:', SIDEBAR_CONTENT_X, SIDEBAR_CONTENT_Y + BLOCK_SIZE * 5);
    ctx.fillText(score, SIDEBAR_CONTENT_X, SIDEBAR_CONTENT_Y + BLOCK_SIZE * 6);

    // Displays the total number of rows cleared.
    ctx.fillText('Rows:', SIDEBAR_CONTENT_X, SIDEBAR_CONTENT_Y + BLOCK_SIZE * 8);

    ctx.fillText(state.rowsCleared.toString(), SIDEBAR_CONTENT_X, SIDEBAR_CONTENT_Y + BLOCK_SIZE * 9);

    // STATE GAME OVER
    if (state.isGameOver) {
        // Draws a dark transparent overlay over the playing grid.
        ctx.fillStyle = COLOR_GAME_OVER_OVERLAY;
        ctx.fillRect(0, 0, GRID_WIDTH, GRID_HEIGHT);

        // Configures the appearance and alignment of the game-over text.
        ctx.fillStyle = COLOR_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Displays the game-over message in the centre of the grid.
        ctx.fillText('Game Over!', GRID_WIDTH / 2, GRID_HEIGHT / 2);
    }
}

// Sets up keyboard event listeners to collect player inputs.
function startCollectingInputs(inputs) {

    // Handles both key press and key release events.
    function handleKeyEvent(event, inputValue) {

        // Ignores automatic keyboard repeat events because
        // input repetition is handled by handleInputState().
        if (event.repeat) {
            return;
        }

        // Finds the game action associated with the pressed key.
        const inputType = KEY_TO_INPUT_TYPE[event.key];

        // Updates the input object if the key has a mapped action.
        if (inputType) {
            inputs[inputType] = inputValue;
        }
    }

    // Creates a new input state when a key is pressed.
    window.addEventListener('keydown', (event) => handleKeyEvent(event, { state: INPUT_STATE_INITIAL, timer: 0 }));

    // Clears the input state when a key is released.
    window.addEventListener('keyup', (event) => handleKeyEvent(event, undefined));
}

// Initialises the game and starts the main game loop.
function main() {
    // Initialises the canvas drawing context.
    const ctx = initCanvas();

    // Creates the initial game state.
    const state = getInitialState();

    // Initialises all keyboard actions as inactive.
    const inputs = {
        moveLeft: false,
        moveRight: false,
        moveDown: false,
        rotate: false,
        hardDrop: false,
        restart: false,
    };

    // Starts listening for keyboard inputs.
    startCollectingInputs(inputs);

    // Stores the time before the first game frame.
    let previousTime = performance.now();

    // Main game loop that runs continuously.
    function loop(currentTime) {

        // Calculates the elapsed time since the previous frame.
        // Limits the elapsed time to prevent excessively large updates.
        const dt = Math.min(currentTime - previousTime, MAX_DT);

        // Stores the current frame time for the next iteration.
        previousTime = currentTime;

        // Updates game logic, movement, collisions and gravity.
        update(state, inputs, dt);

        // Draws the updated game state on the canvas.
        render(ctx, state);

        // Schedules the next frame of the game loop.
        requestAnimationFrame(loop);
    }

    // Starts the game loop.
    requestAnimationFrame(loop);
}

// Executes the main function to start the game.
main();