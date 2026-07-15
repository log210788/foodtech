// Online ESL Lesson Engine - Core UI Logic (app.js)

// State management
let currentUnitIndex = 0;
let currentLessonIndex = 0;
let activeGameMode = "flashcards";

// Sub-game states
let flashcardIndex = 0;
let flashcardFlipped = false;

let unscramblerIndex = 0;
let unscramblerSentenceObj = null;
let unscramblerWordPool = []; // Array of { id, word, isUsed }
let unscramblerAssembled = []; // Array of { id, word }
let unscramblerStatus = "pending"; // pending, success, error

let arcadeIndex = 0;
let arcadeScore = 0;
let arcadeWrongAnswers = 0;
let arcadeIsAnswered = false;
let arcadeShowResults = false;

// DOM Elements cache
let elements = {};

// Web Audio API Synthesizer (Zero-dependency Retro Sound Engine)
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playPop() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(550, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.08);
  } catch (e) {
    console.log("Audio failed to play", e);
  }
}

function playChime() {
  try {
    const ctx = getAudioContext();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // Ascending C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const time = ctx.currentTime + index * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      
      gain.gain.setValueAtTime(0.1, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.18);
      
      osc.start(time);
      osc.stop(time + 0.18);
    });
  } catch (e) {
    console.log("Audio failed to play", e);
  }
}

function playBuzz() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.22);
    
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.22);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) {
    console.log("Audio failed to play", e);
  }
}

// Mascot updates manager
function updateMascot(state, text) {
  const characterEl = document.getElementById("mascot-character");
  const bubbleEl = document.getElementById("mascot-bubble");
  if (!characterEl || !bubbleEl) return;
  
  bubbleEl.textContent = text;
  
  switch(state) {
    case "happy":
      characterEl.textContent = "🦉✨";
      characterEl.style.animation = "wiggle 0.5s ease-in-out 3";
      break;
    case "sad":
      characterEl.textContent = "🦉💦";
      characterEl.style.animation = "shake 0.5s ease-in-out";
      break;
    case "thinking":
      characterEl.textContent = "🦉💭";
      characterEl.style.animation = "float-anim-slow 4s ease-in-out infinite";
      break;
    case "normal":
    default:
      characterEl.textContent = "🦉";
      characterEl.style.animation = "float-anim-slow 4s ease-in-out infinite";
      break;
  }
}

function cacheElements() {
  elements = {
    sidebar: document.getElementById("sidebar"),
    sidebarContent: document.getElementById("sidebar-content"),
    toggleSidebarBtn: document.getElementById("toggle-sidebar-btn"),
    closeSidebarBtn: document.getElementById("close-sidebar-btn"),
    
    lessonUnitTitle: document.getElementById("lesson-unit-title"),
    lessonTitle: document.getElementById("lesson-title"),
    
    modeButtons: {
      flashcards: document.getElementById("mode-btn-flashcards"),
      unscrambler: document.getElementById("mode-btn-unscrambler"),
      arcade: document.getElementById("mode-btn-arcade")
    },
    
    gameViewport: document.getElementById("game-viewport"),
    
    streamToggle: document.getElementById("stream-toggle"),
    liveModeIndicator: document.getElementById("live-mode-indicator")
  };
}

// Initialise the application
window.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  setupEventListeners();
  
  if (typeof ESL_DATA !== "undefined" && ESL_DATA.length > 0) {
    renderSidebar();
    selectLesson(0, 0); // Load first lesson by default
  } else {
    elements.gameViewport.innerHTML = `
      <div class="game-container" style="justify-content: center; align-items: center; text-align: center;">
        <span style="font-size: 3rem;">⚠️</span>
        <h2 style="font-family: var(--font-display); margin-top: 10px;">ESL_DATA Not Found</h2>
        <p style="color: var(--text-muted); margin-top: 8px;">Please check data.js is loaded correctly.</p>
      </div>
    `;
  }
});

// Setup event listeners
function setupEventListeners() {
  // Sidebar Toggles
  elements.toggleSidebarBtn.addEventListener("click", () => {
    playPop();
    elements.sidebar.classList.toggle("collapsed");
  });
  
  elements.closeSidebarBtn.addEventListener("click", () => {
    playPop();
    elements.sidebar.classList.add("collapsed");
  });
  
  // Game Mode Toggles
  elements.modeButtons.flashcards.addEventListener("click", () => {
    playPop();
    setGameMode("flashcards");
  });
  elements.modeButtons.unscrambler.addEventListener("click", () => {
    playPop();
    setGameMode("unscrambler");
  });
  elements.modeButtons.arcade.addEventListener("click", () => {
    playPop();
    setGameMode("arcade");
  });
  
  // Live Stream Mode Toggle (For Zoom / TikTok Live presentation view)
  elements.streamToggle.addEventListener("click", () => {
    playPop();
    document.body.classList.toggle("live-stream-mode");
    const active = document.body.classList.contains("live-stream-mode");
    elements.streamToggle.classList.toggle("active", active);
    elements.liveModeIndicator.textContent = active ? "Live Mode: ON (High Contrast & Large Font)" : "Live Mode: OFF";
  });
}

// Render units and lessons in sidebar
function renderSidebar() {
  elements.sidebarContent.innerHTML = "";
  
  ESL_DATA.forEach((unit, uIdx) => {
    const unitGroup = document.createElement("div");
    unitGroup.classList.add("unit-group");
    
    const unitTitle = document.createElement("div");
    unitTitle.classList.add("unit-title");
    unitTitle.textContent = unit.title;
    unitGroup.appendChild(unitTitle);
    
    const lessonList = document.createElement("ul");
    lessonList.classList.add("lesson-list");
    
    unit.lessons.forEach((lesson, lIdx) => {
      const item = document.createElement("li");
      item.classList.add("lesson-item");
      item.dataset.unit = uIdx;
      item.dataset.lesson = lIdx;
      
      // Highlight active
      if (uIdx === currentUnitIndex && lIdx === currentLessonIndex) {
        item.classList.add("active");
      }
      
      item.innerHTML = `
        <span class="lesson-icon">📖</span>
        <span class="lesson-text">${lesson.title}</span>
      `;
      
      item.addEventListener("click", () => {
        playPop();
        selectLesson(uIdx, lIdx);
        // Collapses sidebar on smaller screens once selection is made
        if (window.innerWidth <= 1024) {
          elements.sidebar.classList.add("collapsed");
        }
      });
      
      lessonList.appendChild(item);
    });
    
    unitGroup.appendChild(lessonList);
    elements.sidebarContent.appendChild(unitGroup);
  });
}

// Select a lesson and start active view
function selectLesson(unitIndex, lessonIndex) {
  currentUnitIndex = unitIndex;
  currentLessonIndex = lessonIndex;
  
  // Update sidebar active states
  const items = elements.sidebarContent.querySelectorAll(".lesson-item");
  items.forEach(item => {
    const u = parseInt(item.dataset.unit);
    const l = parseInt(item.dataset.lesson);
    if (u === unitIndex && l === lessonIndex) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
  
  const unit = ESL_DATA[unitIndex];
  const lesson = unit.lessons[lessonIndex];
  
  // Update header text
  elements.lessonUnitTitle.textContent = unit.title;
  elements.lessonTitle.textContent = lesson.title;
  
  // Reset game states
  initFlashcards();
  initUnscrambler();
  initArcade();
  
  // Update Mascot greeting
  updateMascot("normal", `Welcome! Let's learn ${lesson.title}! 🦉`);
  
  // Show active view
  renderActiveGame();
}

// Toggle between game views
function setGameMode(mode) {
  activeGameMode = mode;
  
  // Update toggle button states
  Object.keys(elements.modeButtons).forEach(m => {
    if (m === mode) {
      elements.modeButtons[m].classList.add("active");
    } else {
      elements.modeButtons[m].classList.remove("active");
    }
  });
  
  if (mode === "flashcards") {
    updateMascot("normal", "Click the cards to flip them and learn! 🔄");
  } else if (mode === "unscrambler") {
    updateMascot("thinking", "Let's unscramble these puzzle blocks! 🧩");
  } else if (mode === "arcade") {
    updateMascot("thinking", "Welcome to the Word Arcade quiz! Get ready! 🎮");
  }
  
  renderActiveGame();
}

// Coordinate rendering
function renderActiveGame() {
  if (activeGameMode === "flashcards") {
    renderFlashcards();
  } else if (activeGameMode === "unscrambler") {
    renderUnscrambler();
  } else if (activeGameMode === "arcade") {
    renderArcade();
  }
}

// ============================================================================
// IMAGE PATH HELPERS
// ============================================================================

function getImagePath(word) {
  const clean = word.toLowerCase()
    .replace(/[^a-z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return `images/${clean}.png`;
}

function getSentenceImagePath(sentence) {
  const clean = sentence.toLowerCase()
    .replace(/[^a-z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return `images/${clean}.png`;
}

// ============================================================================
// GAME: FLASHCARDS
// ============================================================================

function initFlashcards() {
  flashcardIndex = 0;
  flashcardFlipped = false;
}

function renderFlashcards() {
  const lesson = ESL_DATA[currentUnitIndex].lessons[currentLessonIndex];
  const vocabList = lesson.vocabulary || [];
  
  if (vocabList.length === 0) {
    elements.gameViewport.innerHTML = `
      <div class="game-container" style="justify-content: center; align-items: center;">
        <span style="font-size: 3rem;">📝</span>
        <h3 style="font-family: var(--font-display); margin-top: 12px;">No vocabulary items in this lesson.</h3>
      </div>
    `;
    return;
  }
  
  const item = vocabList[flashcardIndex];
  const badgeClass = (item.type || "Phrase").toLowerCase();
  
  elements.gameViewport.innerHTML = `
    <div class="game-container">
      <div style="text-align: center;">
        <h2 style="font-family: var(--font-display); color: var(--secondary); font-size: 1.5rem;">Interactive Flashcards</h2>
        <p style="color: var(--text-muted); margin-top: 4px;">Click the card to flip and learn!</p>
      </div>
      
      <div class="flashcard-wrapper">
        <div class="flashcard ${flashcardFlipped ? "flipped" : ""}" id="esl-flashcard">
          <!-- Front of Card: Image ONLY with fallback -->
          <div class="card-face card-front">
            <div class="flashcard-image-container">
              <img class="flashcard-image" src="${getImagePath(item.word)}" alt="${item.word}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
              <div class="flashcard-text-fallback" style="display: none;">
                <span class="vocab-badge ${badgeClass}">${item.type || "Word"}</span>
                <div class="card-emoji">${item.emoji || "✏️"}</div>
                <div class="card-word">${item.word}</div>
              </div>
            </div>
            <div class="card-hint">Click to flip 🔄</div>
          </div>
          
          <!-- Back of Card: Notebook Page (Word, Phonetics, Definition, Example) -->
          <div class="card-face card-back">
            <span class="vocab-badge ${badgeClass}" style="margin-left: 0;">${item.type || "Word"}</span>
            <div class="card-word-back">${item.word}</div>
            <div class="card-phonetic">${item.phonetic || ""}</div>
            <div class="card-definition">${item.definition}</div>
            <div class="card-example">"${item.example}"</div>
            <div class="card-hint" style="color: var(--secondary); margin-left: 0; margin-top: 15px;">Click to flip back 🔄</div>
          </div>
        </div>
      </div>
      
      <div class="game-controls">
        <button class="control-btn" id="fc-prev" ${flashcardIndex === 0 ? "disabled" : ""}>
          ⬅️ Back
        </button>
        <span class="game-progress">${flashcardIndex + 1} / ${vocabList.length}</span>
        <button class="control-btn" id="fc-next" ${flashcardIndex === vocabList.length - 1 ? "disabled" : ""}>
          Next ➡️
        </button>
      </div>
    </div>
  `;
  
  // Flashcard flip listener
  const card = document.getElementById("esl-flashcard");
  card.addEventListener("click", () => {
    playPop();
    flashcardFlipped = !flashcardFlipped;
    card.classList.toggle("flipped", flashcardFlipped);
    if (flashcardFlipped) {
      updateMascot("normal", `Let's practice the example sentence! 🗣️`);
    } else {
      updateMascot("normal", `Can you say the word: "${item.word}"? 🗣️`);
    }
  });
  
  // Navigation listeners
  document.getElementById("fc-prev").addEventListener("click", () => {
    playPop();
    if (flashcardIndex > 0) {
      flashcardIndex--;
      flashcardFlipped = false;
      updateMascot("normal", `Repeat after me! 🗣️`);
      renderFlashcards();
    }
  });
  
  document.getElementById("fc-next").addEventListener("click", () => {
    playPop();
    if (flashcardIndex < vocabList.length - 1) {
      flashcardIndex++;
      flashcardFlipped = false;
      updateMascot("normal", `New word! Ready? 🗣️`);
      renderFlashcards();
    }
  });
}

// ============================================================================
// GAME: SENTENCE UNSCRAMBLER
// ============================================================================

function initUnscrambler() {
  unscramblerIndex = 0;
  unscramblerSentenceObj = null;
  unscramblerWordPool = [];
  unscramblerAssembled = [];
  unscramblerStatus = "pending";
}

function loadUnscramblerSentence() {
  const lesson = ESL_DATA[currentUnitIndex].lessons[currentLessonIndex];
  const grammarList = lesson.grammar || [];
  
  if (grammarList.length === 0 || unscramblerIndex >= grammarList.length) {
    return false;
  }
  
  unscramblerSentenceObj = grammarList[unscramblerIndex];
  
  // Split grammar sentence into words
  const rawWords = unscramblerSentenceObj.sentence.split(/\s+/);
  
  // Create word array with unique IDs so duplicates are handled separately
  unscramblerWordPool = rawWords.map((word, idx) => ({
    id: `w_${idx}`,
    word: word,
    isUsed: false
  }));
  
  // Shuffle words pool
  unscramblerWordPool.sort(() => Math.random() - 0.5);
  
  unscramblerAssembled = [];
  unscramblerStatus = "pending";
  return true;
}

function renderUnscrambler() {
  const lesson = ESL_DATA[currentUnitIndex].lessons[currentLessonIndex];
  const grammarList = lesson.grammar || [];
  
  if (grammarList.length === 0) {
    elements.gameViewport.innerHTML = `
      <div class="game-container" style="justify-content: center; align-items: center;">
        <span style="font-size: 3rem;">🧩</span>
        <h3 style="font-family: var(--font-display); margin-top: 12px;">No grammar sentences in this lesson.</h3>
      </div>
    `;
    return;
  }
  
  // Auto load first sentence if not loaded yet
  if (!unscramblerSentenceObj) {
    loadUnscramblerSentence();
  }
  
  // Determine progress state
  const isFinished = unscramblerIndex >= grammarList.length;
  
  if (isFinished) {
    elements.gameViewport.innerHTML = `
      <div class="game-container">
        <div class="results-panel">
          <div class="results-emoji">🏆</div>
          <h2 class="results-title">Brilliant Job!</h2>
          <p class="results-score">You unscrambled all target grammar sentences in this lesson.</p>
          <button class="control-btn" style="margin-top: 15px;" id="unscramble-restart">
            🔄 Play Again
          </button>
        </div>
      </div>
    `;
    
    updateMascot("happy", "Incredible! You solved all the grammar puzzles! 🏆");
    
    document.getElementById("unscramble-restart").addEventListener("click", () => {
      playPop();
      initUnscrambler();
      renderUnscrambler();
    });
    return;
  }
  
  // English for Everyone visual structural formulas diagram
  let formulaHtml = "";
  if (unscramblerSentenceObj.formula && unscramblerSentenceObj.formula.length > 0) {
    formulaHtml = `
      <div class="grammar-formula-row">
        <span class="grammar-formula-title">Sentence Map:</span>
        ${unscramblerSentenceObj.formula.map(f => `
          <span class="grammar-formula-block formula-${f.color}" title="${f.text}">${f.label}</span>
        `).join('<span style="font-weight:700; color:var(--text-muted); font-size:1.2rem;">+</span>')}
      </div>
    `;
  }
  
  // Setup HTML workspace structure
  elements.gameViewport.innerHTML = `
    <div class="game-container">
      <div style="text-align: center;">
        <h2 style="font-family: var(--font-display); color: var(--accent-orange); font-size: 1.5rem;">Sentence Unscrambler</h2>
        <p style="color: var(--text-muted); margin-top: 4px;">Assemble the grammar sentence in the correct order!</p>
      </div>
      
      <div class="unscramble-workspace">
        <!-- Left Side: Visual Illustration Context Card -->
        <div class="unscramble-image-card">
          <img class="unscramble-image" src="${getSentenceImagePath(unscramblerSentenceObj.sentence)}" alt="Visual Context" onerror="this.parentNode.style.display='none'; document.querySelector('.unscramble-controls-side').style.width='100%';" />
        </div>
        
        <!-- Right Side: Scramble controls -->
        <div class="unscramble-controls-side">
          <!-- Visual Grammar Diagram -->
          ${formulaHtml}
          
          <div class="unscramble-hint-box">
            <strong>💡 Hint:</strong> ${unscramblerSentenceObj.hint}
          </div>
          
          <!-- Slot where words are assembled -->
          <div class="assembled-slots ${unscramblerStatus === "success" ? "success" : ""} ${unscramblerStatus === "error" ? "error" : ""}" id="unscramble-slots">
            <!-- Populated dynamically -->
          </div>
          
          <!-- Scattered word buttons -->
          <div class="word-pool" id="unscramble-pool">
            <!-- Populated dynamically -->
          </div>
        </div>
      </div>
      
      <div class="game-controls" style="margin-top: 24px;">
        <button class="control-btn" id="unscramble-reset">🔄 Reset</button>
        <span class="game-progress">Sentence ${unscramblerIndex + 1} / ${grammarList.length}</span>
        <button class="control-btn" id="unscramble-skip" ${unscramblerStatus === "success" ? "" : "disabled"}>
          Next Sentence ➡️
        </button>
      </div>
    </div>
  `;
  
  renderUnscramblerElements();
  
  // Connect primary control action listeners
  document.getElementById("unscramble-reset").addEventListener("click", () => {
    playPop();
    resetActiveSentence();
    updateMascot("thinking", "Cleared! Let's start building again! 🧱");
  });
  
  document.getElementById("unscramble-skip").addEventListener("click", () => {
    playPop();
    unscramblerIndex++;
    unscramblerSentenceObj = null;
    updateMascot("thinking", "Let's load the next sentence map! 🧭");
    renderUnscrambler();
  });
}

function renderUnscramblerElements() {
  const slotsDiv = document.getElementById("unscramble-slots");
  const poolDiv = document.getElementById("unscramble-pool");
  
  slotsDiv.innerHTML = "";
  poolDiv.innerHTML = "";
  
  // 1. Render assembled words (if any)
  if (unscramblerAssembled.length === 0) {
    slotsDiv.innerHTML = `<span style="color: var(--text-muted); pointer-events: none; font-size: 1.15rem;">Click the toy blocks below to build...</span>`;
  } else {
    unscramblerAssembled.forEach((item, index) => {
      const pill = document.createElement("button");
      pill.classList.add("word-pill", "word-pill-slot");
      pill.textContent = item.word;
      pill.title = "Click to remove word";
      
      pill.addEventListener("click", (e) => {
        if (unscramblerStatus === "success") return; // Keep stable if already completed
        playPop();
        removeWordFromAssembled(item.id);
        updateMascot("thinking", "Removed a block! What goes there? 🤔");
      });
      
      slotsDiv.appendChild(pill);
    });
  }
  
  // 2. Render word pool
  unscramblerWordPool.forEach((item) => {
    const pill = document.createElement("button");
    pill.classList.add("word-pill");
    pill.textContent = item.word;
    
    if (item.isUsed) {
      pill.classList.add("selected");
    } else {
      pill.addEventListener("click", (e) => {
        if (unscramblerStatus === "success") return;
        playPop();
        addWordToAssembled(item, e);
      });
    }
    
    poolDiv.appendChild(pill);
  });
}

function addWordToAssembled(wordObj, event) {
  // Update states
  wordObj.isUsed = true;
  unscramblerAssembled.push({ id: wordObj.id, word: wordObj.word });
  
  // Clear any existing error state
  unscramblerStatus = "pending";
  
  renderUnscramblerElements();
  
  // Update mascot thinking tips
  updateMascot("thinking", "Assembling the block chain... 🧱");
  
  // If pool is fully depleted, perform target sentence match check
  const allUsed = unscramblerWordPool.every(w => w.isUsed);
  if (allUsed) {
    checkUnscrambledSentence(event);
  }
}

function removeWordFromAssembled(wordId) {
  // Remove from assembled list
  unscramblerAssembled = unscramblerAssembled.filter(w => w.id !== wordId);
  
  // Return to pool list
  const poolWord = unscramblerWordPool.find(w => w.id === wordId);
  if (poolWord) poolWord.isUsed = false;
  
  unscramblerStatus = "pending";
  renderUnscramblerElements();
}

function resetActiveSentence() {
  unscramblerWordPool.forEach(w => w.isUsed = false);
  unscramblerAssembled = [];
  unscramblerStatus = "pending";
  renderUnscramblerElements();
}

function checkUnscrambledSentence(event) {
  const target = unscramblerSentenceObj.sentence;
  const current = unscramblerAssembled.map(w => w.word).join(" ");
  
  if (current === target) {
    unscramblerStatus = "success";
    document.getElementById("unscramble-slots").classList.add("success");
    document.getElementById("unscramble-skip").removeAttribute("disabled");
    
    playChime();
    updateMascot("happy", "Bingo! You formed the sentence perfectly! 🎉");
    
    // Sparkle effect
    let clientX = window.innerWidth / 2;
    let clientY = window.innerHeight / 2;
    if (event && event.clientX) {
      clientX = event.clientX;
      clientY = event.clientY;
    }
    createParticles(clientX, clientY);
  } else {
    unscramblerStatus = "error";
    const slots = document.getElementById("unscramble-slots");
    slots.classList.add("error");
    
    playBuzz();
    updateMascot("sad", "Uh oh! The block order is incorrect. Let's fix it! 💧");
    
    // Automatically reset visual error borders after animation completes
    setTimeout(() => {
      slots.classList.remove("error");
    }, 600);
  }
}

// ============================================================================
// GAME: WORD ARCADE (MULTIPLE CHOICE)
// ============================================================================

let arcadeQuestions = [];

function initArcade() {
  arcadeIndex = 0;
  arcadeScore = 0;
  arcadeWrongAnswers = 0;
  arcadeIsAnswered = false;
  arcadeShowResults = false;
  
  const lesson = ESL_DATA[currentUnitIndex].lessons[currentLessonIndex];
  const vocabList = lesson.vocabulary || [];
  
  // Get all vocabulary words in the system for distractor generation
  const allVocabWords = [];
  ESL_DATA.forEach(unit => {
    unit.lessons.forEach(l => {
      if (l.vocabulary) {
        l.vocabulary.forEach(v => {
          if (!allVocabWords.includes(v.word)) {
            allVocabWords.push(v.word);
          }
        });
      }
    });
  });

  arcadeQuestions = vocabList.map(item => {
    const correctAns = item.word;
    const otherWords = allVocabWords.filter(w => w !== correctAns);
    // Shuffle and pick 3 distractors
    otherWords.sort(() => Math.random() - 0.5);
    const distractors = otherWords.slice(0, 3);
    
    const options = [correctAns, ...distractors];
    options.sort(() => Math.random() - 0.5);
    
    return {
      word: item.word,
      image: getImagePath(item.word),
      options: options,
      answer: correctAns,
      emoji: item.emoji,
      definition: item.definition
    };
  });
  
  // Shuffle arcade questions
  arcadeQuestions.sort(() => Math.random() - 0.5);
}

function renderArcade() {
  if (arcadeQuestions.length === 0) {
    elements.gameViewport.innerHTML = `
      <div class="game-container" style="justify-content: center; align-items: center;">
        <span style="font-size: 3rem;">🎮</span>
        <h3 style="font-family: var(--font-display); margin-top: 12px;">No arcade quiz questions in this lesson.</h3>
      </div>
    `;
    return;
  }
  
  if (arcadeShowResults) {
    const scorePct = Math.round((arcadeScore / arcadeQuestions.length) * 100);
    let emoji = "🏆";
    let message = "Excellent work!";
    let mascotFace = "happy";
    
    if (scorePct < 50) {
      emoji = "💪";
      mascotFace = "sad";
      message = "Keep practicing!";
    } else if (scorePct < 80) {
      emoji = "🌟";
      mascotFace = "happy";
      message = "Great effort!";
    }
    
    elements.gameViewport.innerHTML = `
      <div class="game-container">
        <div class="results-panel">
          <div class="results-emoji">${emoji}</div>
          <h2 class="results-title">${message}</h2>
          <p class="results-score">Final Score: <strong>${arcadeScore}</strong> out of ${arcadeQuestions.length} (${scorePct}%)</p>
          <button class="control-btn" style="margin-top: 15px;" id="arcade-restart">
            🎮 Play Again
          </button>
        </div>
      </div>
    `;
    
    updateMascot(mascotFace, `Quiz complete! You scored ${arcadeScore}/${arcadeQuestions.length}! ${scorePct >= 80 ? "Superb! ⭐" : "Let's review!"}`);
    
    document.getElementById("arcade-restart").addEventListener("click", () => {
      playPop();
      initArcade();
      renderArcade();
    });
    return;
  }
  
  const currentQ = arcadeQuestions[arcadeIndex];
  const progressPct = ((arcadeIndex) / arcadeQuestions.length) * 100;
  
  elements.gameViewport.innerHTML = `
    <div class="game-container">
      <div class="arcade-container">
        <!-- Stats Headboard -->
        <div class="arcade-score-row">
          <div>Score: <span class="arcade-score">${arcadeScore}</span></div>
          <div class="arcade-hearts">
            ${"❤️".repeat(Math.max(0, 3 - arcadeWrongAnswers))}
            ${"🖤".repeat(Math.min(3, arcadeWrongAnswers))}
          </div>
        </div>
        
        <!-- Score Bar -->
        <div class="arcade-progress-bar">
          <div class="arcade-progress-fill" style="width: ${progressPct}%"></div>
        </div>
        
        <!-- Large Illustration / Fallback Bubble -->
        <div class="arcade-media-section">
          <div class="arcade-image-wrapper">
            <img class="arcade-image" src="${currentQ.image}" alt="Identify the illustration" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <div class="arcade-text-fallback" style="display: none;">
              <div class="fallback-emoji">${currentQ.emoji || "❓"}</div>
              <div class="fallback-text">${currentQ.definition}</div>
            </div>
          </div>
        </div>
        
        <!-- Interactive Multi-Choice Grid -->
        <div class="arcade-options-grid" id="arcade-options-grid">
          <!-- Populated dynamically -->
        </div>
      </div>
      
      <div style="text-align: center; color: var(--text-muted); font-size: 1rem; font-family: var(--font-display); font-weight:700;">
        Question ${arcadeIndex + 1} of ${arcadeQuestions.length}
      </div>
    </div>
  `;
  
  // Render options buttons
  const optionsGrid = document.getElementById("arcade-options-grid");
  const letterLabels = ["A", "B", "C", "D"];
  
  currentQ.options.forEach((option, idx) => {
    const btn = document.createElement("button");
    btn.classList.add("option-btn");
    btn.innerHTML = `
      <span class="option-badge">${letterLabels[idx]}</span>
      <span class="option-text">${option}</span>
    `;
    
    btn.addEventListener("click", (e) => {
      if (arcadeIsAnswered) return;
      playPop();
      handleArcadeAnswer(option, btn, e);
    });
    
    optionsGrid.appendChild(btn);
  });
}

function handleArcadeAnswer(selectedOption, buttonElement, event) {
  arcadeIsAnswered = true;
  const currentQ = arcadeQuestions[arcadeIndex];
  
  const isCorrect = (selectedOption === currentQ.answer);
  
  // Disable option grid button hover items
  const buttons = document.querySelectorAll(".option-btn");
  buttons.forEach(btn => btn.disabled = true);
  
  if (isCorrect) {
    arcadeScore++;
    buttonElement.classList.add("correct");
    
    playChime();
    updateMascot("happy", "Correct! You are a superstar! ⭐");
    
    // Sparkle effect
    let clientX = window.innerWidth / 2;
    let clientY = window.innerHeight / 2;
    if (event && event.clientX) {
      clientX = event.clientX;
      clientY = event.clientY;
    }
    createParticles(clientX, clientY);
  } else {
    arcadeWrongAnswers++;
    buttonElement.classList.add("incorrect");
    
    playBuzz();
    updateMascot("sad", `Oh! The correct answer was: "${currentQ.answer}"! 💡`);
    
    // Highlight correct option so student learns
    buttons.forEach(btn => {
      const textSpan = btn.querySelector(".option-text");
      if (textSpan && textSpan.textContent === currentQ.answer) {
        btn.classList.add("correct");
      }
    });
  }
  
  // Auto-transition to next question
  setTimeout(() => {
    arcadeIndex++;
    arcadeIsAnswered = false;
    
    if (arcadeIndex >= arcadeQuestions.length || arcadeWrongAnswers >= 3) {
      arcadeShowResults = true;
    }
    
    renderArcade();
  }, 1800);
}

// ============================================================================
// PARTICLE EXPLOSION GENERATOR (SPARKLY EMOJIS & CIRCLES)
// ============================================================================

function createParticles(x, y) {
  const container = document.body;
  const colors = ['#38bdf8', '#c084fc', '#facc15', '#4ade80', '#f87171', '#fb923c'];
  const emojis = ['⭐', '🎉', '✨', '🎈', '🍭', '🎨', '🧸', '🦄'];
  
  // Create 45 particles for a big celebratory burst!
  for (let i = 0; i < 45; i++) {
    const isEmoji = Math.random() > 0.55;
    const particle = document.createElement("div");
    
    if (isEmoji) {
      particle.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      particle.style.fontSize = `${Math.random() * 1.5 + 1.2}rem`;
      particle.style.position = 'absolute';
      particle.style.pointerEvents = 'none';
      particle.style.zIndex = '1000';
    } else {
      particle.classList.add("particle");
      const size = Math.random() * 12 + 8;
      particle.style.width = `${size}px`;
      particle.style.height = `${size}px`;
      particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    }
    
    // Spawn anchor coordinate
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    
    // Add custom animation parameters for standard circular explosions
    particle.style.animation = 'explode 0.9s cubic-bezier(0.1, 0.8, 0.3, 1) forwards';
    
    // Polar speed vector offsets mapped to custom CSS properties
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 200 + 80;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    
    particle.style.setProperty("--dx", `${dx}px`);
    particle.style.setProperty("--dy", `${dy}px`);
    
    container.appendChild(particle);
    
    // Cleanup reference after animation
    setTimeout(() => {
      particle.remove();
    }, 900);
  }
}
