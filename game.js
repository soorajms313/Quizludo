const CELL_SIZE = 50;
const BOARD_OFFSET_X = 25; // to center 15x15 (750px) in 800px container
const BOARD_OFFSET_Y = 25;
// Generate Path (0 to 51)
const trackPath = [
    [1,8], [2,8], [3,8], [4,8], [5,8], // P1 start is at index 0
    [6,9], [6,10], [6,11], [6,12], [6,13], [6,14],
    [7,14],
    [8,14], [8,13], [8,12], [8,11], [8,10], [8,9], // P4 start is at index 13
    [9,8], [10,8], [11,8], [12,8], [13,8], [14,8],
    [14,7],
    [14,6], [13,6], [12,6], [11,6], [10,6], [9,6], // P3 start is at index 26
    [8,5], [8,4], [8,3], [8,2], [8,1], [8,0],
    [7,0],
    [6,0], [6,1], [6,2], [6,3], [6,4], [6,5], // P2 start is at index 39
    [5,6], [4,6], [3,6], [2,6], [1,6], [0,6],
    [0,7],
    [0,8]
];
const safeIndices = [0, 8, 13, 21, 26, 34, 39, 47];
// Home paths
const homePaths = {
    0: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]], // P1 (Red)
    1: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]], // P2 (Green)
    2: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]], // P3 (Yellow)
    3: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]  // P4 (Blue)
};
const START_INDICES = { 0: 0, 1: 39, 2: 26, 3: 13 }; // P1, P2, P3, P4
const HOME_ENTER_INDICES = { 0: 50, 1: 37, 2: 24, 3: 11 }; 
const questionsDb = [
    { id: 1, difficulty: "Easy", question: "What is the time complexity of retrieving an element from an array via its index?", options: ["O(1)", "O(n)", "O(log n)", "O(n^2)"], correct: 0 },
    { id: 2, difficulty: "Medium", question: "Which data structure operates on a Last-In, First-Out (LIFO) basis?", options: ["Queue", "Stack", "Binary Tree", "Max-Heap"], correct: 1 },
    { id: 3, difficulty: "Hard", question: "In an AVL tree, what is the maximum allowable difference in height between left and right subtrees?", options: ["0", "1", "2", "3"], correct: 1 },
    { id: 4, difficulty: "Easy", question: "Which of the following uses a First-In, First-Out (FIFO) method?", options: ["Stack", "Queue", "Hash Table", "Graph"], correct: 1 },
    { id: 5, difficulty: "Medium", question: "What is the worst-case time complexity of QuickSort?", options: ["O(n log n)", "O(n)", "O(n^2)", "O(log n)"], correct: 2 },
    { id: 6, difficulty: "Hard", question: "Which traversal method of a Binary Search Tree visits nodes in ascending order?", options: ["Pre-order", "In-order", "Post-order", "Level-order"], correct: 1 }
];
const players = {
    0: { id: 0, joined: false, keys: ['1','2','3','4'], color: 'var(--p1-color)', baseId: 'base-0' },
    1: { id: 1, joined: false, keys: ['q','w','e','r'], color: 'var(--p2-color)', baseId: 'base-1' },
    2: { id: 2, joined: false, keys: ['u','i','o','p'], color: 'var(--p3-color)', baseId: 'base-2' },
    3: { id: 3, joined: false, keys: ['z','x','c','v'], color: 'var(--p4-color)', baseId: 'base-3' }
};
let tokens = []; // { id, player, state (BASE, TRACK, HOME, DONE), posIndex, dom }
let gameState = 'LOBBY_STATE'; // LOBBY_STATE, TURN_DIFFICULTY_STATE, TURN_QUESTION_STATE, TURN_RESOLUTION_STATE, GAME_OVER_STATE
let currentQuestion = null;
let timerInt = null;
let timeLeft = 0;
let phaseStartTime = 0;
let activePlayerIndex = 0;
function initBoard() {
    const board = document.getElementById('board');
    // Draw track
    trackPath.forEach((pos, idx) => {
        let node = document.createElement('div');
        node.className = 'node' + (safeIndices.includes(idx) ? ' safe' : '');
        node.style.left = (pos[0] * CELL_SIZE + BOARD_OFFSET_X + CELL_SIZE/2) + 'px';
        node.style.top = (pos[1] * CELL_SIZE + BOARD_OFFSET_Y + CELL_SIZE/2) + 'px';
        node.id = 'node-' + idx;
        board.appendChild(node);
    });
    // Draw home paths
    for (let p in homePaths) {
        homePaths[p].forEach((pos, idx) => {
            let node = document.createElement('div');
            node.className = 'home-node';
            node.style.backgroundColor = players[p].color;
            node.style.left = (pos[0] * CELL_SIZE + BOARD_OFFSET_X + CELL_SIZE/2) + 'px';
            node.style.top = (pos[1] * CELL_SIZE + BOARD_OFFSET_Y + CELL_SIZE/2) + 'px';
            board.appendChild(node);
        });
    }
    // Init Tokens
    for (let p = 0; p < 4; p++) {
        const base = document.getElementById(players[p].baseId);
        
        let overlay = document.createElement('div');
        overlay.className = 'join-overlay';
        overlay.id = `join-overlay-${p}`;
        overlay.innerText = `JOIN AS P${p+1}`;
        overlay.onclick = () => playerJoin(p);
        base.appendChild(overlay);

        for (let i = 0; i < 4; i++) {
            let spot = document.createElement('div');
            spot.className = 'base-spot';
            spot.id = `base-spot-${p}-${i}`;
            base.appendChild(spot);
            let t = document.createElement('div');
            t.className = `token p${p+1}`;
            t.innerText = i + 1;
            t.id = `token-${p}-${i}`;
            document.getElementById('game-container').appendChild(t);
            
            tokens.push({ id: t.id, player: p, tokenIdx: i, state: 'BASE', posIndex: -1, dom: t });
            updateTokenPos(tokens[tokens.length-1]);
        }
    }
}
function renderControls(phase) {
    for (let p = 0; p < 4; p++) {
        const controls = document.getElementById(`controls-${p}`);
        if (!controls) continue;
        controls.innerHTML = ''; // clear
        if (!players[p].joined && phase === 'LOBBY_STATE') {
            controls.innerHTML = `<button onclick="playerJoin(${p})">JOIN P${p+1}</button>`;
        } else if (players[p].joined) {
            if (p === activePlayerIndex) {
                if (phase === 'TURN_DIFFICULTY_STATE' && !players[p].ready) {
                    controls.innerHTML = `
                        <button onclick="submitInput(${p}, 0)">Easy</button>
                        <button onclick="submitInput(${p}, 1)">Med</button>
                        <button onclick="submitInput(${p}, 2)">Hard</button>
                    `;
                } else if (phase === 'TURN_QUESTION_STATE' && !players[p].ready) {
                    controls.innerHTML = `
                        <button onclick="submitInput(${p}, 0)">1</button>
                        <button onclick="submitInput(${p}, 1)">2</button>
                        <button onclick="submitInput(${p}, 2)">3</button>
                        <button onclick="submitInput(${p}, 3)">4</button>
                    `;
                } else {
                    controls.innerHTML = `<span style="font-size:0.7rem; color:var(--text-muted)">WAITING...</span>`;
                }
            } else {
                if (phase !== 'LOBBY_STATE' && phase !== 'GAME_OVER_STATE') {
                    controls.innerHTML = `<span style="font-size:0.7rem; color:var(--text-muted)">OPPONENT TURN</span>`;
                }
            }
        }
    }
}
function updateTokenPos(t) {
    let x, y;
    if (t.state === 'BASE') {
        const spot = document.getElementById(`base-spot-${t.player}-${t.tokenIdx}`);
        const rect = spot.getBoundingClientRect();
        const containerRect = document.getElementById('game-container').getBoundingClientRect();
        x = rect.left - containerRect.left + rect.width/2;
        y = rect.top - containerRect.top + rect.height/2;
    } else if (t.state === 'TRACK') {
        const pos = trackPath[t.posIndex];
        x = pos[0] * CELL_SIZE + BOARD_OFFSET_X + CELL_SIZE/2;
        y = pos[1] * CELL_SIZE + BOARD_OFFSET_Y + CELL_SIZE/2;
    } else if (t.state === 'HOME') {
        const pos = homePaths[t.player][t.posIndex];
        x = pos[0] * CELL_SIZE + BOARD_OFFSET_X + CELL_SIZE/2;
        y = pos[1] * CELL_SIZE + BOARD_OFFSET_Y + CELL_SIZE/2;
    } else if (t.state === 'DONE') {
        x = 400 + (Math.random()*40 - 20); // Center root directory
        y = 400 + (Math.random()*40 - 20);
    }
    t.dom.style.left = x + 'px';
    t.dom.style.top = y + 'px';
}
function setUI(phase) {
    document.getElementById('lobby-ui').classList.remove('active');
    document.getElementById('trivia-ui').classList.remove('active');
    document.getElementById('game-over-ui').classList.remove('active');
    
    if (phase !== 'LOBBY_STATE' && phase !== 'GAME_OVER_STATE') {
        document.getElementById('phase-header').innerText = `PLAYER ${activePlayerIndex + 1}'S TURN`;
    } else {
        document.getElementById('phase-header').innerText = phase;
    }
    
    if (phase === 'LOBBY_STATE') document.getElementById('lobby-ui').classList.add('active');
    else if (phase === 'GAME_OVER_STATE') document.getElementById('game-over-ui').classList.add('active');
    else document.getElementById('trivia-ui').classList.add('active');
    
    renderControls(phase);
}
function startTurnDifficulty() {
    gameState = 'TURN_DIFFICULTY_STATE';
    
    let p = players[activePlayerIndex];
    p.ready = false;
    p.difficulty = null;
    p.answerIdx = null;
    p.answerTime = null;

    setUI(gameState);
    document.getElementById('question-text').innerText = `Player ${activePlayerIndex+1}, Select Difficulty Tier:`;
    document.getElementById('options-container').innerHTML = `
        <div class="option-btn">Easy</div>
        <div class="option-btn">Medium</div>
        <div class="option-btn">Hard</div>
    `;
    // Clear statuses of others
    for(let i=0; i<4; i++) {
        if(i === activePlayerIndex) document.getElementById(`p${i+1}-status`).innerText = `P${i+1}: Choosing Tier`;
        else if (players[i].joined) document.getElementById(`p${i+1}-status`).innerText = `P${i+1}: Waiting`;
        else document.getElementById(`p${i+1}-status`).innerText = `P${i+1}: Offline`;
    }
    timeLeft = 10;
    document.getElementById('timer').innerText = timeLeft;
    
    timerInt = setInterval(() => {
        timeLeft--;
        document.getElementById('timer').innerText = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(timerInt);
            if(!p.ready) {
                p.difficulty = 'Medium';
                p.ready = true;
            }
            startTurnQuestion();
        }
    }, 1000);
}
function startTurnQuestion() {
    gameState = 'TURN_QUESTION_STATE';
    
    let p = players[activePlayerIndex];
    p.ready = false;

    setUI(gameState);
    
    let targetDiff = p.difficulty;
    let filtered = questionsDb.filter(q => q.difficulty === targetDiff);
    currentQuestion = filtered[Math.floor(Math.random() * filtered.length)];
    document.getElementById('question-text').innerText = `[${currentQuestion.difficulty}] ${currentQuestion.question}`;
    let optsHtml = '';
    currentQuestion.options.forEach((opt, i) => {
        optsHtml += `<div class="option-btn">${opt}</div>`;
    });
    document.getElementById('options-container').innerHTML = optsHtml;
    document.getElementById('options-container').innerHTML = optsHtml;
    document.getElementById(`p${activePlayerIndex+1}-status`).innerText = `P${activePlayerIndex+1}: Thinking...`;
    timeLeft = 20;
    phaseStartTime = Date.now();
    document.getElementById('timer').innerText = timeLeft;
    
    timerInt = setInterval(() => {
        timeLeft--;
        document.getElementById('timer').innerText = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(timerInt);
            p.ready = true;
            p.answerIdx = -1; // timed out
            startTurnResolution();
        }
    }, 1000);
}
function getBaseMovement(diff) {
    if(diff === 'Easy') return 2;
    if(diff === 'Medium') return 4;
    if(diff === 'Hard') return 6;
    return 0;
}
let extraTurnGranted = false;
let pendingMoves = 0;

function startTurnResolution() {
    gameState = 'TURN_RESOLUTION_STATE';
    setUI(gameState);
    document.getElementById('timer').innerText = "--";
    
    let p = players[activePlayerIndex];
    let totalMove = 0;
    
    if (p.answerIdx === currentQuestion.correct) {
        totalMove = getBaseMovement(p.difficulty);
        document.getElementById(`p${activePlayerIndex+1}-status`).innerText = `P${activePlayerIndex+1}: Correct! (+${totalMove})`;
        if(totalMove === 6) extraTurnGranted = true;
    } else {
        document.getElementById(`p${activePlayerIndex+1}-status`).innerText = `P${activePlayerIndex+1}: Incorrect (0)`;
    }

    if(totalMove > 0) {
        let validTokens = getValidTokens(activePlayerIndex, totalMove);
        if(validTokens.length === 0) {
            document.getElementById(`p${activePlayerIndex+1}-status`).innerText += ` - Skipped! (Need Hard difficulty to deploy from Base)`;
            setTimeout(checkGameOverOrNext, 3500);
        } else if (validTokens.length === 1) {
            executeMove(validTokens[0], totalMove, () => {
                checkGameOverOrNext();
            });
        } else {
            startTokenSelection(validTokens, totalMove);
        }
    } else {
        setTimeout(checkGameOverOrNext, 2000);
    }
}

function checkGameOverOrNext() {
    let winner = checkGameOver();
    if(winner !== -1) {
        gameState = 'GAME_OVER_STATE';
        setUI(gameState);
        document.getElementById('winner-text').innerText = `Player ${winner+1} System Control Secured`;
    } else {
        setTimeout(nextTurn, 1000);
    }
}

function nextTurn() {
    if(extraTurnGranted) {
        extraTurnGranted = false;
        startTurnDifficulty();
        return;
    }
    let loopProtect = 0;
    do {
        activePlayerIndex = (activePlayerIndex + 1) % 4;
        loopProtect++;
    } while (!players[activePlayerIndex].joined && loopProtect < 4);
    
    if (loopProtect >= 4) return; // shouldn't happen if game started
    startTurnDifficulty();
}

function getValidTokens(pIdx, moves) {
    return tokens.filter(t => {
        if(t.player !== pIdx) return false;
        if(t.state === 'DONE') return false;
        if(t.state === 'BASE') return moves === 6; // Hard difficulty required to deploy
        if(t.state === 'TRACK') {
            let distToHome = (HOME_ENTER_INDICES[pIdx] - t.posIndex + 52) % 52;
            if(moves > distToHome) {
                let remaining = moves - distToHome;
                if(remaining > 6) return false;
            }
            return true;
        }
        if(t.state === 'HOME') {
            return t.posIndex + moves <= 5; // Can only move if it doesn't overshoot 5
        }
        return false;
    });
}

function startTokenSelection(validTokens, moves) {
    gameState = 'TURN_SELECT_TOKEN_STATE';
    setUI(gameState);
    pendingMoves = moves;
    
    document.getElementById(`p${activePlayerIndex+1}-status`).innerText = `P${activePlayerIndex+1}: Select Token`;
    document.getElementById('phase-header').innerText = `P${activePlayerIndex+1}: SELECT TOKEN TO MOVE`;
    
    validTokens.forEach(t => {
        t.dom.classList.add('valid-move');
        t.dom.onclick = () => {
            if(gameState !== 'TURN_SELECT_TOKEN_STATE') return;
            // Clear all
            validTokens.forEach(vt => {
                vt.dom.classList.remove('valid-move');
                vt.dom.onclick = null;
            });
            executeMove(t, pendingMoves, () => {
                checkGameOverOrNext();
            });
        };
    });
}
function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
}
function getPixelCoords(t) {
    let x, y;
    if (t.state === 'TRACK') {
        const pos = trackPath[t.posIndex];
        x = pos[0] * CELL_SIZE + BOARD_OFFSET_X + CELL_SIZE/2;
        y = pos[1] * CELL_SIZE + BOARD_OFFSET_Y + CELL_SIZE/2;
    } else if (t.state === 'HOME') {
        const pos = homePaths[t.player][t.posIndex];
        x = pos[0] * CELL_SIZE + BOARD_OFFSET_X + CELL_SIZE/2;
        y = pos[1] * CELL_SIZE + BOARD_OFFSET_Y + CELL_SIZE/2;
    } else if (t.state === 'DONE') {
        x = 400; y = 400;
    }
    return {x, y};
}
function animateLerpToken(token, startCoords, endCoords, duration, callback) {
    let startTime = performance.now();
    function step(currentTime) {
        let elapsed = currentTime - startTime;
        let progress = Math.min(elapsed / duration, 1);
        
        let x = lerp(startCoords.x, endCoords.x, progress);
        let y = lerp(startCoords.y, endCoords.y, progress);
        
        token.dom.style.left = x + 'px';
        token.dom.style.top = y + 'px';
        
        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            if(callback) callback();
        }
    }
    requestAnimationFrame(step);
}
function executeMove(targetToken, moves, onComplete) {
    let p = targetToken.player;
    if(targetToken.state === 'BASE') {
        targetToken.state = 'TRACK';
        targetToken.posIndex = START_INDICES[p];
        let pCoords = getPixelCoords(targetToken);
        animateLerpToken(targetToken, {x: parseFloat(targetToken.dom.style.left), y: parseFloat(targetToken.dom.style.top)}, pCoords, 500, () => {
            checkCapture(targetToken);
            onComplete();
        });
    } else {
        moveTokenStepByStep(targetToken, moves, () => {
            if(targetToken.state === 'DONE') extraTurnGranted = true; // Reached center
            checkCapture(targetToken);
            onComplete();
        });
    }
}
function moveTokenStepByStep(token, stepsLeft, callback) {
    if(stepsLeft <= 0 || token.state === 'DONE') {
        callback();
        return;
    }
    
    let startCoords = getPixelCoords(token);
    
    // Determine next logical position
    if (token.state === 'TRACK') {
        if(token.posIndex === HOME_ENTER_INDICES[token.player]) {
            token.state = 'HOME';
            token.posIndex = 0;
        } else {
            token.posIndex = (token.posIndex + 1) % 52;
        }
    } else if (token.state === 'HOME') {
        if(token.posIndex === 5) {
            token.state = 'DONE';
        } else {
            token.posIndex++;
        }
    }
    let endCoords = getPixelCoords(token);
    animateLerpToken(token, startCoords, endCoords, 200, () => {
        moveTokenStepByStep(token, stepsLeft - 1, callback);
    });
}
function checkCapture(landingToken) {
    if(landingToken.state !== 'TRACK') return;
    if(safeIndices.includes(landingToken.posIndex)) return; // Safe zone
    
    tokens.forEach(t => {
        if(t.player !== landingToken.player && t.state === 'TRACK' && t.posIndex === landingToken.posIndex) {
            // Capture! Send t back to base
            t.state = 'BASE';
            t.posIndex = -1;
            updateTokenPos(t);
            extraTurnGranted = true;
        }
    });
}
function checkGameOver() {
    for(let p=0; p<4; p++) {
        let doneCount = tokens.filter(t => t.player === p && t.state === 'DONE').length;
        if(doneCount === 4) return p;
    }
    return -1;
}
// Input Handling via UI Buttons
window.playerJoin = function(p) {
    if (gameState === 'LOBBY_STATE' && !players[p].joined) {
        players[p].joined = true;
        document.getElementById(`p${p+1}-join`).innerText = "READY";
        document.getElementById(`p${p+1}-join`).classList.add('ready');
        document.getElementById('start-btn').style.display = 'block';

        let overlay = document.getElementById(`join-overlay-${p}`);
        if(overlay) overlay.style.display = 'none';

        for(let i=0; i<4; i++) {
            let t = document.getElementById(`token-${p}-${i}`);
            if(t) t.classList.add('visible');
        }

        renderControls(gameState);
    }
};
window.submitInput = function(p, val) {
    if (p !== activePlayerIndex) return; // Only active player can input
    if (gameState === 'TURN_DIFFICULTY_STATE' && players[p].joined && !players[p].ready) {
        if(val === 0) players[p].difficulty = 'Easy';
        else if(val === 1) players[p].difficulty = 'Medium';
        else if(val === 2) players[p].difficulty = 'Hard';
        
        players[p].ready = true;
        document.getElementById(`p${p+1}-status`).innerText = `P${p+1}: Ready!`;
        renderControls(gameState);
        
        clearInterval(timerInt);
        startTurnQuestion();
        
    } else if (gameState === 'TURN_QUESTION_STATE' && players[p].joined && !players[p].ready) {
        if(val >= 0 && val < currentQuestion.options.length) {
            players[p].answerIdx = val;
            players[p].answerTime = Date.now() - phaseStartTime;
            players[p].ready = true;
            document.getElementById(`p${p+1}-status`).innerText = `P${p+1}: Submitted`;
            renderControls(gameState);
            
            clearInterval(timerInt);
            startTurnResolution();
        }
    }
};
document.getElementById('start-btn').addEventListener('click', () => {
    // Find first joined player
    for(let i=0; i<4; i++) {
        if(players[i].joined) {
            activePlayerIndex = i;
            break;
        }
    }
    startTurnDifficulty();
});
document.getElementById('restart-btn').addEventListener('click', () => {
    location.reload();
});
window.onload = initBoard;