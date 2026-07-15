// Live Classroom Script for Teacher Lewis

// State Variables
let role = 'teacher'; // 'teacher' or 'student'
let userName = '';
let roomId = '';
let userId = 'user_' + Math.random().toString(36).substring(2, 9);
let currentPage = 12; // Start on Unit 1 (page 12 of PDF)
const totalPages = 226;

let activeTool = 'draw'; // 'draw', 'highlight', 'eraser'
let brushColor = '#ff5a1f'; // Preply Coral by default
let brushSize = 5;
let isDrawing = false;
let currentStroke = [];
let drawings = []; // Page drawings: Array of { tool, color, size, points: [{x, y}] }
let lockStudentDrawing = false;
let followTeacher = true; // Student setting
let pageStencilMask = null;

// Global Audio Player Variables
let currentAudioPlayer = null;
let currentAudioPlayingId = null;

// Interactive elements and answers
let bookStructure = null;
let staticInteractiveData = {}; // Loaded from JSON file
let customInteractiveData = {}; // Saved locally by teacher in localStorage
let sessionInputs = {}; // Student values: { inputId: value }
let answersChecked = false;
let answersRevealed = false;

// Sync system
let syncMode = 'local'; // 'local' or 'firebase'
let syncChannel = null; // BroadcastChannel for local sync
let firebaseApp = null;
let firebaseDb = null;
let firebaseRefs = {}; // Active Firebase DB references

// Visual Editor State
let authoringMode = false;
let editorElements = []; // Current visual elements being edited on screen
let selectedEditorBox = null; // Box clicked to edit properties
let selectedTapWordCard = null; // Track selected card for mobile tap-to-place: { el, word, id }

// Spread View state
let sideBySideMode = localStorage.getItem("side_by_side_mode") === "true";
let activePageSide = 'left'; // 'left', 'right' or 'single'

let leftPageState = {
    pageNum: null,
    drawings: [],
    sessionInputs: {},
    answersChecked: false,
    answersRevealed: false,
    pageStencilMask: null,
    editorElements: []
};

let rightPageState = {
    pageNum: null,
    drawings: [],
    sessionInputs: {},
    answersChecked: false,
    answersRevealed: false,
    pageStencilMask: null,
    editorElements: []
};

// Cached elements for both sides
let canvasLeft, ctxLeft;
let pageImageLeft;
let overlayContainerLeft;
let pageLoadingOverlayLeft;

let canvasRight, ctxRight;
let pageImageRight;
let overlayContainerRight;
let pageLoadingOverlayRight;

// Firebase references for both pages in Spread View
let firebaseRefsLeft = {};
let firebaseRefsRight = {};

// HTML Elements Cached (main/active)
let canvas, ctx;
let pageImage;
let overlayContainer;
let wordPoolContainer;
let wordPoolSection;
let pageLoadingOverlay;

// Helper to switch context between left and right pages
function switchToSide(side) {
    if (!sideBySideMode) {
        activePageSide = 'single';
        canvas = canvasLeft;
        ctx = ctxLeft;
        pageImage = pageImageLeft;
        overlayContainer = overlayContainerLeft;
        pageLoadingOverlay = pageLoadingOverlayLeft;
        currentPage = leftPageState.pageNum || currentPage;
        drawings = leftPageState.drawings;
        sessionInputs = leftPageState.sessionInputs;
        answersChecked = leftPageState.answersChecked;
        answersRevealed = leftPageState.answersRevealed;
        pageStencilMask = leftPageState.pageStencilMask;
        editorElements = leftPageState.editorElements;
        return;
    }

    activePageSide = side;
    const state = (side === 'right') ? rightPageState : leftPageState;
    
    // Switch DOM elements
    canvas = (side === 'right') ? canvasRight : canvasLeft;
    ctx = canvas ? canvas.getContext("2d") : null;
    pageImage = (side === 'right') ? pageImageRight : pageImageLeft;
    overlayContainer = (side === 'right') ? overlayContainerRight : overlayContainerLeft;
    pageLoadingOverlay = (side === 'right') ? pageLoadingOverlayRight : pageLoadingOverlayLeft;
    
    // Switch page variables
    currentPage = state.pageNum;
    drawings = state.drawings;
    sessionInputs = state.sessionInputs;
    answersChecked = state.answersChecked;
    answersRevealed = state.answersRevealed;
    pageStencilMask = state.pageStencilMask;
    editorElements = state.editorElements;
}

// DOM Content Loaded Handler
document.addEventListener("DOMContentLoaded", async () => {
    // Cache common DOM elements
    canvasLeft = document.getElementById("drawing-canvas-left");
    ctxLeft = canvasLeft.getContext("2d");
    pageImageLeft = document.getElementById("book-page-image-left");
    overlayContainerLeft = document.getElementById("interactive-overlay-container-left");
    pageLoadingOverlayLeft = document.getElementById("page-loading-overlay-left");

    canvasRight = document.getElementById("drawing-canvas-right");
    ctxRight = canvasRight.getContext("2d");
    pageImageRight = document.getElementById("book-page-image-right");
    overlayContainerRight = document.getElementById("interactive-overlay-container-right");
    pageLoadingOverlayRight = document.getElementById("page-loading-overlay-right");

    // Initialize defaults to left
    canvas = canvasLeft;
    ctx = ctxLeft;
    pageImage = pageImageLeft;
    overlayContainer = overlayContainerLeft;
    pageLoadingOverlay = pageLoadingOverlayLeft;

    wordPoolContainer = document.getElementById("word-pool-container");
    wordPoolSection = document.getElementById("word-pool-section");

    // Setup toggle view button active state initially
    const spreadBtn = document.getElementById("side-by-side-btn");
    if (spreadBtn) {
        if (sideBySideMode) {
            spreadBtn.classList.add("active");
            document.getElementById("viewport-stage").classList.add("side-by-side-mode");
        } else {
            spreadBtn.classList.remove("active");
            document.getElementById("viewport-stage").classList.remove("side-by-side-mode");
        }
    }

    // Initialize drawings canvas resolution handlers
    window.addEventListener("resize", resizeCanvas);
    
    // Load local storage custom database configuration
    loadFirebaseConfigFromLocal();

    // Load Book Table of Contents structure JSON
    await loadBookStructure();
    
    // Load Interactive coordinates JSON
    await loadInteractiveData();

    // Default join credentials based on history
    const savedName = localStorage.getItem('esl_user_name');
    const savedRoom = localStorage.getItem('esl_room_id');
    const savedRole = localStorage.getItem('esl_user_role');
    
    if (savedName) document.getElementById("user-name").value = savedName;
    if (savedRoom) document.getElementById("room-id").value = savedRoom;
    if (savedRole) {
        selectRole(savedRole);
    }

    // Set up Local BroadcastChannel sync fallback
    try {
        syncChannel = new BroadcastChannel('teacher_lewis_live_sync');
        syncChannel.onmessage = handleLocalSyncMessage;
        console.log("BroadcastChannel sync enabled.");
    } catch (e) {
        console.warn("BroadcastChannel not supported in this browser. Local multi-tab sync will not work.", e);
    }
    
    // Auto collapse sidebars on mobile/tablet screen sizes
    if (window.innerWidth <= 768) {
        const sideChapters = document.getElementById("sidebar-chapters");
        const sideSession = document.getElementById("sidebar-session");
        if (sideChapters) sideChapters.classList.add("collapsed");
        if (sideSession) sideSession.classList.add("collapsed");
    }
});

// Select Role inside Join Screen
window.selectRole = function(selectedRole) {
    role = selectedRole;
    const teacherBtn = document.getElementById("role-teacher-btn");
    const studentBtn = document.getElementById("role-student-btn");
    const nameInput = document.getElementById("user-name");

    teacherBtn.classList.remove("active");
    studentBtn.classList.remove("active");

    if (role === 'teacher') {
        teacherBtn.classList.add("active");
        nameInput.value = "Teacher Lewis";
    } else {
        studentBtn.classList.add("active");
        nameInput.value = "Student Anya";
    }
};

// Join Classroom Live
window.handleJoinClass = async function(event) {
    if (event) event.preventDefault();

    userName = document.getElementById("user-name").value.trim();
    roomId = document.getElementById("room-id").value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');

    if (!userName || !roomId) {
        alert("Please enter a valid Name and Classroom ID!");
        return;
    }

    // Save inputs
    localStorage.setItem('esl_user_name', userName);
    localStorage.setItem('esl_room_id', roomId);
    localStorage.setItem('esl_user_role', role);

    document.getElementById("join-portal").style.display = "none";
    document.getElementById("app-container").style.display = "flex";

    // Set body role classes
    document.body.classList.remove("teacher-mode", "student-mode");
    document.body.classList.add(role === 'teacher' ? 'teacher-mode' : 'student-mode');

    // Update Room Badge labels
    document.getElementById("session-room-id").textContent = roomId;

    // Check Firebase configuration
    const hasFirebase = !!localStorage.getItem("esl_firebase_config");
    if (hasFirebase) {
        console.log("Initializing Firebase Realtime Database Sync...");
        const fbConfigText = localStorage.getItem("esl_firebase_config");
        try {
            const config = JSON.parse(fbConfigText);
            await setupFirebaseSync(config);
        } catch (err) {
            console.error("Invalid Firebase Config in LocalStorage:", err);
            alert("Firebase configuration error! Falling back to Local Tab Sync.");
            useLocalSyncMode();
        }
    } else {
        useLocalSyncMode();
    }

    // Load initial page contents
    await renderPage(currentPage);
    
    // Initialise drawing canvas events
    setupDrawingEvents();
    
    // Setup Drag-drop event listeners on page container
    setupDragDropPageEvents();

    console.log(`Joined Room: ${roomId} as ${userName} (${role})`);
};

// Start Solo Play (No Sync)
window.joinSolo = function() {
    role = 'teacher'; // Full access in solo mode
    userName = 'Solo Teacher';
    roomId = 'solo_play';
    
    document.getElementById("join-portal").style.display = "none";
    document.getElementById("app-container").style.display = "flex";
    document.body.classList.add('teacher-mode');
    document.getElementById("connection-indicator").className = "connection-status disconnected";
    document.getElementById("connection-text").textContent = "Solo Practice";
    
    renderPage(currentPage);
    setupDrawingEvents();
    setupDragDropPageEvents();
};

// Fallback to Local BroadcastChannel sync
function useLocalSyncMode() {
    syncMode = 'local';
    document.getElementById("connection-indicator").className = "connection-status connected";
    document.getElementById("connection-text").textContent = "Local Tab Sync";
    updateLocalParticipants();
}

// Update local participant list in Sidebar
function updateLocalParticipants() {
    const list = document.getElementById("participants-list");
    list.innerHTML = `
        <li><i class="fa-solid fa-chalkboard-user"></i> ${role === 'teacher' ? userName : 'Teacher Lewis'} ${role === 'teacher' ? '<span class="active-badge">You</span>' : ''}</li>
        <li><i class="fa-solid fa-child"></i> ${role === 'student' ? userName : 'ESL Student'} ${role === 'student' ? '<span class="active-badge">You</span>' : ''}</li>
    `;
    
    // Send join message to local sync channel
    broadcastSyncMessage('joined', { name: userName, role: role });
}

// Broadcast Local Message
function broadcastSyncMessage(type, data) {
    if (syncMode === 'local' && syncChannel) {
        syncChannel.postMessage({
            roomId: roomId,
            senderId: userId,
            type: type,
            data: data
        });
    }
}

// Receive Local Sync Messages
function handleLocalSyncMessage(event) {
    const msg = event.data;
    if (!msg || msg.roomId !== roomId || msg.senderId === userId) return;

    handleIncomingSyncData(msg.type, msg.data);
}

// General processor for incoming state updates (both Firebase and BroadcastChannel)
function handleIncomingSyncData(type, data) {
    switch (type) {
        case 'joined':
            console.log(`${data.name} joined as ${data.role}`);
            break;
            
        case 'page':
            // If student and set to follow teacher, navigate
            if (role === 'student' && followTeacher) {
                if (currentPage !== data.page) {
                    currentPage = data.page;
                    document.getElementById("current-page-input").value = currentPage;
                    renderPage(currentPage, false); // Don't broadcast it back
                }
            }
            break;
            
        case 'drawings':
            if (sideBySideMode && data.pageNum) {
                if (data.pageNum === leftPageState.pageNum) {
                    leftPageState.drawings = data.drawings || [];
                    drawPageStrokes('left');
                } else if (data.pageNum === rightPageState.pageNum) {
                    rightPageState.drawings = data.drawings || [];
                    drawPageStrokes('right');
                }
            } else {
                leftPageState.drawings = data.drawings || [];
                drawings = data.drawings || [];
                drawAllStrokes();
            }
            break;
            
        case 'inputs':
            if (sideBySideMode && data.pageNum) {
                if (data.pageNum === leftPageState.pageNum) {
                    leftPageState.sessionInputs = data.inputs || {};
                    leftPageState.answersChecked = !!data.answersChecked;
                    leftPageState.answersRevealed = !!data.answersRevealed;
                } else if (data.pageNum === rightPageState.pageNum) {
                    rightPageState.sessionInputs = data.inputs || {};
                    rightPageState.answersChecked = !!data.answersChecked;
                    rightPageState.answersRevealed = !!data.answersRevealed;
                }
            } else {
                leftPageState.sessionInputs = data.inputs || {};
                sessionInputs = data.inputs || {};
                answersChecked = !!data.answersChecked;
                answersRevealed = !!data.answersRevealed;
            }
            applySessionInputsToUI();
            break;
            
        case 'lockDrawing':
            lockStudentDrawing = !!data.locked;
            document.getElementById("lock-student-draw-checkbox").checked = lockStudentDrawing;
            if (role === 'student') {
                const canvasLeftEl = document.getElementById("drawing-canvas-left");
                const canvasRightEl = document.getElementById("drawing-canvas-right");
                const canvases = [canvasLeftEl, canvasRightEl].filter(Boolean);
                canvases.forEach(c => {
                    if (lockStudentDrawing) {
                        c.style.pointerEvents = 'none';
                        c.style.cursor = 'not-allowed';
                    } else {
                        c.style.pointerEvents = 'auto';
                        c.style.cursor = 'crosshair';
                    }
                });
            }
            break;
    }
}

// ==========================================================================
// FIREBASE SYNCHRONIZATION CONFIG
// ==========================================================================

async function setupFirebaseSync(config) {
    try {
        const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js');
        const { getDatabase, ref, set, onValue, update, remove, onDisconnect } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
        
        firebaseApp = initializeApp(config);
        firebaseDb = getDatabase(firebaseApp);
        syncMode = 'firebase';
        
        const ind = document.getElementById("connection-indicator");
        ind.className = "connection-status firebase";
        ind.textContent = "Firebase Sync";
        
        const rootRefPath = `rooms/${roomId}`;
        
        // Write active participant details
        const myParticipantRef = ref(firebaseDb, `${rootRefPath}/participants/${userId}`);
        set(myParticipantRef, {
            name: userName,
            role: role,
            online: true,
            lastActive: Date.now()
        });
        
        // Clean up on disconnect
        onDisconnect(myParticipantRef).remove();
        
        // Listen to participant list
        onValue(ref(firebaseDb, `${rootRefPath}/participants`), (snapshot) => {
            const val = snapshot.val();
            const list = document.getElementById("participants-list");
            list.innerHTML = "";
            if (val) {
                Object.values(val).forEach(user => {
                    const isMe = user.name === userName;
                    const icon = user.role === 'teacher' ? 'fa-chalkboard-user' : 'fa-child';
                    list.innerHTML += `
                        <li><i class="fa-solid ${icon}"></i> ${user.name} ${isMe ? '<span class="active-badge">You</span>' : ''}</li>
                    `;
                });
            } else {
                list.innerHTML = `<li class="empty-list-placeholder"><i class="fa-solid fa-user-clock"></i> Waiting for connections...</li>`;
            }
        });
        
        // Listen to room page changes
        onValue(ref(firebaseDb, `${rootRefPath}/currentPage`), (snapshot) => {
            const page = snapshot.val();
            if (page && page !== currentPage) {
                if (role === 'student' && followTeacher) {
                    currentPage = page;
                    document.getElementById("current-page-input").value = currentPage;
                    renderPage(currentPage, false);
                }
            }
        });
        
        // Listen to page inputs and drawing state
        setupPageFirebaseListeners(currentPage);
        
        console.log("Firebase Database initialization successful!");
    } catch (e) {
        console.error("Firebase connection setup failed. Falling back to local tab sync.", e);
        useLocalSyncMode();
    }
}

function setupPageFirebaseListeners(pageNum, side = 'single') {
    if (syncMode !== 'firebase' || !firebaseDb) return;
    
    // Clear old listeners if any
    const refs = (side === 'left') ? firebaseRefsLeft : ((side === 'right') ? firebaseRefsRight : firebaseRefs);
    if (refs.drawings) refs.drawings();
    if (refs.inputs) refs.inputs();
    if (refs.lockDrawing) refs.lockDrawing();
    
    const { ref, onValue } = imgSyncDbFunctions();
    const rootPath = `rooms/${roomId}/pages/page_${pageNum}`;
    
    // Drawings listener
    refs.drawings = onValue(ref(firebaseDb, `${rootPath}/drawings`), (snapshot) => {
        const val = snapshot.val();
        if (side === 'left') {
            leftPageState.drawings = val || [];
            drawPageStrokes('left');
        } else if (side === 'right') {
            rightPageState.drawings = val || [];
            drawPageStrokes('right');
        } else {
            drawings = val || [];
            drawAllStrokes();
        }
    });
    
    // Inputs answers listener
    refs.inputs = onValue(ref(firebaseDb, `${rootPath}/inputs`), (snapshot) => {
        const val = snapshot.val() || {};
        if (side === 'left') {
            leftPageState.sessionInputs = val.inputs || {};
            leftPageState.answersChecked = !!val.answersChecked;
            leftPageState.answersRevealed = !!val.answersRevealed;
        } else if (side === 'right') {
            rightPageState.sessionInputs = val.inputs || {};
            rightPageState.answersChecked = !!val.answersChecked;
            rightPageState.answersRevealed = !!val.answersRevealed;
        } else {
            sessionInputs = val.inputs || {};
            answersChecked = !!val.answersChecked;
            answersRevealed = !!val.answersRevealed;
        }
        applySessionInputsToUI();
    });
    
    // Lock drawing listener
    if (side === 'single' || side === 'left') {
        refs.lockDrawing = onValue(ref(firebaseDb, `rooms/${roomId}/lockStudentDrawing`), (snapshot) => {
            const val = snapshot.val();
            lockStudentDrawing = !!val;
            const checkbox = document.getElementById("lock-student-draw-checkbox");
            if (checkbox) checkbox.checked = lockStudentDrawing;
            if (role === 'student') {
                const canvasLeftEl = document.getElementById("drawing-canvas-left");
                const canvasRightEl = document.getElementById("drawing-canvas-right");
                const canvases = [canvasLeftEl, canvasRightEl].filter(Boolean);
                canvases.forEach(c => {
                    if (lockStudentDrawing) {
                        c.style.pointerEvents = 'none';
                        c.style.cursor = 'not-allowed';
                    } else {
                        c.style.pointerEvents = 'auto';
                        c.style.cursor = 'crosshair';
                    }
                });
            }
        });
    }
}

function imgSyncDbFunctions() {
    // Helper to extract imported firebase database functions
    return {
        ref: (db, path) => {
            const parts = path.split('/');
            // Accessing firebase SDK in ES6 module environment
            return window.firebaseDatabaseModule ? window.firebaseDatabaseModule.ref(db, path) : null;
        },
        onValue: (ref, callback) => {
            return window.firebaseDatabaseModule ? window.firebaseDatabaseModule.onValue(ref, callback) : null;
        }
    };
}

// Save custom firebase configuration pasted in settings tab
window.saveFirebaseConfig = function(event) {
    if (event) event.preventDefault();
    const text = document.getElementById("fb-config-text").value.trim();
    if (!text) {
        alert("Please paste a valid Firebase configuration JSON!");
        return;
    }
    
    try {
        JSON.parse(text); // Verify validity
        localStorage.setItem("esl_firebase_config", text);
        alert("Firebase config saved successfully! Re-join or refresh the page to apply changes.");
        location.reload();
    } catch (e) {
        alert("Invalid JSON format! Please make sure to copy the EXACT brackets from Firebase.");
    }
};

window.clearFirebaseConfig = function() {
    localStorage.removeItem("esl_firebase_config");
    alert("Firebase config cleared! Returning to Local Tab Sync fallbacks.");
    location.reload();
};

function loadFirebaseConfigFromLocal() {
    const saved = localStorage.getItem("esl_firebase_config");
    if (saved) {
        document.getElementById("fb-config-text").value = saved;
    }
}

// Helper to push database updates to both BroadcastChannel and Firebase
function syncPageData(type, payload) {
    if (syncMode === 'local') {
        const payloadWithPage = { ...payload, pageNum: currentPage };
        broadcastSyncMessage(type, payloadWithPage);
    } else if (syncMode === 'firebase' && firebaseDb) {
        const rootPath = `rooms/${roomId}`;
        
        import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js').then(({ ref, set, update }) => {
            if (type === 'page') {
                set(ref(firebaseDb, `${rootPath}/currentPage`), payload.page);
            } else if (type === 'drawings') {
                set(ref(firebaseDb, `${rootPath}/pages/page_${currentPage}/drawings`), payload.drawings);
            } else if (type === 'inputs') {
                set(ref(firebaseDb, `${rootPath}/pages/page_${currentPage}/inputs`), {
                    inputs: payload.inputs,
                    answersChecked: payload.answersChecked,
                    answersRevealed: payload.answersRevealed
                });
            } else if (type === 'lockDrawing') {
                set(ref(firebaseDb, `${rootPath}/lockStudentDrawing`), payload.locked);
            }
        });
    }
}

// Bind direct Firebase functions to window object dynamically
import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js').then(module => {
    window.firebaseDatabaseModule = module;
}).catch(err => {
    console.warn("Could not preload firebase database module", err);
});

// ==========================================================================
// 5. BOOK OUTLINES AND DATA LOADS
// ==========================================================================

async function loadBookStructure() {
    try {
        const response = await fetch('book_structure.json');
        bookStructure = await response.json();
        populateChaptersSidebar();
    } catch (e) {
        console.error("Could not load book_structure.json:", e);
        document.getElementById("chapters-list-container").innerHTML = `
            <div style="padding: 20px; color: var(--color-danger); font-size: 0.85rem;">
                <i class="fa-solid fa-triangle-exclamation"></i> Error loading book chapters index.
            </div>
        `;
    }
}

function populateChaptersSidebar() {
    const list = document.getElementById("chapters-list-container");
    if (!bookStructure || !bookStructure.outline) return;

    list.innerHTML = "";
    
    // Sort outline entries
    bookStructure.outline.forEach(item => {
        const activeClass = item.page === currentPage ? 'active' : '';
        // Only load main elements
        list.innerHTML += `
            <div class="chapter-item ${activeClass}" id="chap-item-${item.page}" onclick="jumpToPage(${item.page})">
                <span class="chapter-item-title" title="${item.title}">${item.title}</span>
                <span class="chapter-item-page">p. ${item.page}</span>
            </div>
        `;
    });
}

async function loadInteractiveData() {
    try {
        const response = await fetch('book_interactive_data.json');
        staticInteractiveData = await response.json();
    } catch (e) {
        console.error("Could not load book_interactive_data.json:", e);
    }
    
    // Load custom layouts created by teacher
    const savedCustomData = localStorage.getItem("custom_book_layouts");
    if (savedCustomData) {
        try {
            customInteractiveData = JSON.parse(savedCustomData);
        } catch(err) {
            console.error("Failed to parse custom book layouts:", err);
        }
    }
}

// Toggle Left/Right Sidebars
window.toggleSidebar = function(name) {
    if (name === 'chapters') {
        const side = document.getElementById("sidebar-chapters");
        side.classList.toggle("collapsed");
    } else if (name === 'session') {
        const side = document.getElementById("sidebar-session");
        side.classList.toggle("collapsed");
    }
};

window.filterChapters = function() {
    const q = document.getElementById("chapter-search").value.toLowerCase().trim();
    const items = document.querySelectorAll(".chapter-item");
    items.forEach(item => {
        const text = item.textContent.toLowerCase();
        if (text.includes(q)) {
            item.style.display = "flex";
        } else {
            item.style.display = "none";
        }
    });
};

// Navigate pages
window.navigatePage = function(direction) {
    if (sideBySideMode) {
        // In side-by-side mode, navigate by spreads (2 pages)
        const leftPageNum = currentPage % 2 === 0 ? currentPage : currentPage - 1;
        const target = leftPageNum + (direction > 0 ? 2 : -2);
        if (target >= 1 && target <= totalPages) {
            jumpToPage(target);
        }
    } else {
        const target = currentPage + direction;
        if (target >= 1 && target <= totalPages) {
            jumpToPage(target);
        }
    }
};

window.jumpToPage = function(pageNum) {
    pageNum = parseInt(pageNum);
    if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
        document.getElementById("current-page-input").value = currentPage;
        return;
    }
    
    currentPage = pageNum;
    document.getElementById("current-page-input").value = currentPage;

    // Highlight in outline
    document.querySelectorAll(".chapter-item").forEach(item => item.classList.remove("active"));
    const outlineItem = document.getElementById(`chap-item-${currentPage}`);
    if (outlineItem) {
        outlineItem.classList.add("active");
        outlineItem.scrollIntoView({ block: 'nearest' });
    }

    renderPage(currentPage);
};

// Toggle Side-by-Side Mode
window.toggleSideBySide = function() {
    sideBySideMode = !sideBySideMode;
    localStorage.setItem("side_by_side_mode", sideBySideMode);

    const spreadBtn = document.getElementById("side-by-side-btn");
    const viewportStage = document.getElementById("viewport-stage");

    if (spreadBtn) {
        if (sideBySideMode) {
            spreadBtn.classList.add("active");
            viewportStage.classList.add("side-by-side-mode");
        } else {
            spreadBtn.classList.remove("active");
            viewportStage.classList.remove("side-by-side-mode");
            
            // Hide the right container and reset its variables
            document.getElementById("page-container-right").style.display = "none";
            document.getElementById("interactive-overlay-container-right").innerHTML = "";
            
            // Clear right firebase listeners
            if (firebaseRefsRight.drawings) firebaseRefsRight.drawings();
            if (firebaseRefsRight.inputs) firebaseRefsRight.inputs();
        }
    }

    // Force re-render of current page layout
    renderPage(currentPage, false);
    
    // Resize canvases after DOM structure updates
    setTimeout(resizeCanvas, 50);
};

// Helper to draw pages' strokes depending on side
function drawPageStrokes(side) {
    const backupCanvas = canvas;
    const backupCtx = ctx;
    const backupDrawings = drawings;
    const backupCurrentStroke = currentStroke;
    const backupPageStencilMask = pageStencilMask;
    
    if (side === 'left') {
        canvas = canvasLeft;
        ctx = ctxLeft;
        drawings = leftPageState.drawings;
        currentStroke = (activePageSide === 'left') ? currentStroke : [];
        pageStencilMask = leftPageState.pageStencilMask;
    } else {
        canvas = canvasRight;
        ctx = ctxRight;
        drawings = rightPageState.drawings;
        currentStroke = (activePageSide === 'right') ? currentStroke : [];
        pageStencilMask = rightPageState.pageStencilMask;
    }
    
    drawAllStrokes(side === activePageSide);
    
    canvas = backupCanvas;
    ctx = backupCtx;
    drawings = backupDrawings;
    currentStroke = backupCurrentStroke;
    pageStencilMask = backupPageStencilMask;
}

// ==========================================================================
// 6. RENDER PAGE STATE & LAYOUT ELEMENTS
// ==========================================================================

async function renderPage(pageNum, shouldSync = true) {
    // Stop currently playing audio on page change
    stopCurrentAudio();
    
    // Broadcast page sync to student if teacher changes it
    if (shouldSync && role === 'teacher') {
        syncPageData('page', { page: pageNum });
    }

    const totalPagesLabel = document.getElementById("total-pages-label");

    if (sideBySideMode) {
        // Spread view: Left is even, Right is odd
        const leftPageNum = pageNum % 2 === 0 ? pageNum : pageNum - 1;
        const rightPageNum = leftPageNum + 1;

        leftPageState.pageNum = leftPageNum;
        rightPageState.pageNum = rightPageNum;

        // Render Left Page
        if (leftPageNum >= 1) {
            document.getElementById("page-container-left").style.display = "block";
            switchToSide('left');
            
            // Reset state
            leftPageState.drawings = [];
            leftPageState.sessionInputs = {};
            leftPageState.answersChecked = false;
            leftPageState.answersRevealed = false;
            
            switchToSide('left');
            overlayContainer.innerHTML = "";
            wordPoolContainer.innerHTML = "";
            wordPoolSection.style.display = "none";

            if (syncMode === 'firebase') {
                setupPageFirebaseListeners(leftPageNum, 'left');
            }

            clearCanvas();

            const pageKey = `page_${leftPageNum}`;
            const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];

            if (pageConfig) {
                if (pageConfig.inputs) renderInputsOverlay(pageConfig.inputs);
                if (pageConfig.targets) renderDragDropOverlay(pageConfig.targets, pageConfig.wordPool);
            }

            if (authoringMode) {
                renderAuthoringElements(pageConfig);
            }

            const fileNum = String(leftPageNum).padStart(3, '0');
            pageImage.src = `pages/page_${fileNum}.jpg`;

            pageImage.onload = () => {
                document.getElementById("page-loading-overlay-left").style.display = "none";
                resizeCanvas();
                generatePageStencilMask();
                drawPageStrokes('left');
            };
            document.getElementById("page-loading-overlay-left").style.display = "flex";
        } else {
            // Hide left container for page 0
            document.getElementById("page-container-left").style.display = "none";
        }

        // Render Right Page
        if (rightPageNum <= totalPages) {
            document.getElementById("page-container-right").style.display = "block";
            switchToSide('right');

            // Reset state
            rightPageState.drawings = [];
            rightPageState.sessionInputs = {};
            rightPageState.answersChecked = false;
            rightPageState.answersRevealed = false;
            
            switchToSide('right');
            overlayContainer.innerHTML = "";

            if (syncMode === 'firebase') {
                setupPageFirebaseListeners(rightPageNum, 'right');
            }

            clearCanvas();

            const pageKey = `page_${rightPageNum}`;
            const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];

            if (pageConfig) {
                if (pageConfig.inputs) renderInputsOverlay(pageConfig.inputs);
                if (pageConfig.targets) renderDragDropOverlay(pageConfig.targets, pageConfig.wordPool);
            }

            if (authoringMode) {
                renderAuthoringElements(pageConfig);
            }

            const fileNum = String(rightPageNum).padStart(3, '0');
            pageImage.src = `pages/page_${fileNum}.jpg`;

            pageImage.onload = () => {
                document.getElementById("page-loading-overlay-right").style.display = "none";
                resizeCanvas();
                generatePageStencilMask();
                drawPageStrokes('right');
            };
            document.getElementById("page-loading-overlay-right").style.display = "flex";
        } else {
            document.getElementById("page-container-right").style.display = "none";
        }

        // Default active context back to left page
        switchToSide('left');

        // Setup double-page instructions bar
        const instructionBar = document.getElementById("instruction-bar");
        const instructionText = document.getElementById("instruction-text");
        instructionBar.style.display = "flex";

        const leftKey = `page_${leftPageNum}`;
        const rightKey = `page_${rightPageNum}`;
        const leftConf = customInteractiveData[leftKey] || staticInteractiveData[leftKey];
        const rightConf = customInteractiveData[rightKey] || staticInteractiveData[rightKey];

        const leftInst = leftConf ? leftConf.instruction : "";
        const rightInst = rightConf ? rightConf.instruction : "";

        if (leftInst && rightInst) {
            instructionText.textContent = `${leftInst} | ${rightInst}`;
        } else if (leftInst || rightInst) {
            instructionText.textContent = leftInst || rightInst;
        } else {
            instructionText.textContent = "Complete the interactive tasks on the pages.";
        }

        // Update range labels
        if (totalPagesLabel) {
            totalPagesLabel.innerHTML = `& ${rightPageNum} / ${totalPages}`;
        }

        // Render combined Word Pool
        applySessionInputsToUI();
    } else {
        // Single page view: left container acts as the main viewport container
        document.getElementById("page-container-left").style.display = "block";
        document.getElementById("page-container-right").style.display = "none";
        
        leftPageState.pageNum = pageNum;
        switchToSide('left');

        // Reset page states
        leftPageState.drawings = [];
        leftPageState.sessionInputs = {};
        leftPageState.answersChecked = false;
        leftPageState.answersRevealed = false;
        
        switchToSide('left');

        // Clear elements on screen
        overlayContainer.innerHTML = "";
        wordPoolContainer.innerHTML = "";
        wordPoolSection.style.display = "none";

        // Setup active listeners for Firebase on page change
        if (syncMode === 'firebase') {
            setupPageFirebaseListeners(pageNum, 'left');
        }

        // Clear drawings canvas
        clearCanvas();

        // Check custom layout vs static layouts for this page
        const pageKey = `page_${pageNum}`;
        const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];

        // Read instructions tag
        const instructionBar = document.getElementById("instruction-bar");
        const instructionText = document.getElementById("instruction-text");
        
        if (pageConfig) {
            instructionBar.style.display = "flex";
            instructionText.textContent = pageConfig.instruction || "Complete the interactive tasks on the page.";
            
            // Render inputs
            if (pageConfig.inputs) {
                renderInputsOverlay(pageConfig.inputs);
            }
            // Render drag targets
            if (pageConfig.targets) {
                renderDragDropOverlay(pageConfig.targets, pageConfig.wordPool);
            }
        } else {
            instructionBar.style.display = "flex";
            instructionText.textContent = "Use the drawing pen above to draw, write, circle, or match items on this page.";
        }

        // Load custom editor boxes if visual authoring is turned on
        if (authoringMode) {
            renderAuthoringElements(pageConfig);
        }

        const fileNum = String(pageNum).padStart(3, '0');
        const imagePath = `pages/page_${fileNum}.jpg`;
        pageImage.src = imagePath;

        // Trigger image onload resize checks
        pageImage.onload = () => {
            document.getElementById("page-loading-overlay-left").style.display = "none";
            resizeCanvas();
            generatePageStencilMask();
            drawPageStrokes('left');
        };
        document.getElementById("page-loading-overlay-left").style.display = "flex";

        if (totalPagesLabel) {
            totalPagesLabel.innerHTML = `/ ${totalPages}`;
        }
    }
};

function handlePageImageError(img) {
    pageLoadingOverlay.style.display = "none";
    // Fallback if images not generated
    img.src = "preply.png";
    alert(`Could not load pages/page_${currentPage}.jpg. Please make sure render_book.py ran successfully and generated JPEGs in the pages/ folder.`);
}

// Render normal overlays (Text and Dropdowns)
function renderInputsOverlay(inputs) {
    inputs.forEach(input => {
        const div = document.createElement("div");
        div.className = "interactive-element";
        div.style.left = `${input.left}%`;
        div.style.top = `${input.top}%`;
        div.style.width = `${input.width}%`;
        div.style.height = `${input.height}%`;
        div.id = `wrapper_${input.id}`;

        if (input.type === 'text') {
            const box = document.createElement("input");
            box.type = "text";
            box.className = "overlay-text-input";
            box.placeholder = input.placeholder || "...";
            box.id = input.id;
            box.dataset.answer = input.answer;
            
            // Collaborate: Both Teacher and Student can type!
            box.addEventListener("input", () => {
                if (box.value.trim()) {
                    box.classList.add("filled");
                } else {
                    box.classList.remove("filled");
                }
                handleInputUpdate(input.id, box.value);
            });
            
            div.appendChild(box);
        } else if (input.type === 'select') {
            const box = document.createElement("select");
            box.className = "overlay-select-input";
            box.id = input.id;
            box.dataset.answer = input.answer;

            if (input.options) {
                const firstOpt = input.options[0];
                const hasPlaceholder = firstOpt === "Choose..." || firstOpt === "" || firstOpt === "-";
                
                if (!hasPlaceholder) {
                    const placeholderEl = document.createElement("option");
                    placeholderEl.value = "";
                    placeholderEl.textContent = "\u00A0"; // Clean empty space (non-breaking space prevents collapse)
                    box.appendChild(placeholderEl);
                }

                input.options.forEach(opt => {
                    if (!hasPlaceholder && (opt === "Choose..." || opt === "")) return;
                    
                    const optEl = document.createElement("option");
                    optEl.value = (opt === "Choose..." || opt === "") ? "" : opt;
                    optEl.textContent = opt === "" ? "\u00A0" : opt; // Keep Choose... or actual option text, map only empty option to non-breaking space
                    box.appendChild(optEl);
                });
            }
            
            // Set initial filled state
            if (box.value) {
                box.classList.add("filled");
            }
            
            // Collaborate: Both Teacher and Student can select options!
            box.addEventListener("change", () => {
                if (box.value) {
                    box.classList.add("filled");
                } else {
                    box.classList.remove("filled");
                }
                handleInputUpdate(input.id, box.value);
            });

            // Double click to clear selection
            box.addEventListener("dblclick", (e) => {
                e.stopPropagation();
                box.value = "";
                box.classList.remove("filled");
                handleInputUpdate(input.id, "");
            });
            
            div.appendChild(box);
        } else if (input.type === 'choice') {
            const box = document.createElement("div");
            box.className = "overlay-choice-input";
            box.id = input.id;
            box.dataset.groupId = input.groupId;
            box.dataset.value = input.value;
            box.dataset.answer = input.answer;
            box.textContent = input.value;
            
            box.addEventListener("click", () => {
                selectChoiceLocally(input.groupId, input.value);
                handleInputUpdate(input.groupId, input.value);
            });
            
            div.appendChild(box);
        } else if (input.type === 'audio') {
            const btn = document.createElement("button");
            btn.className = "overlay-audio-button";
            btn.id = input.id;
            btn.title = `Play Audio: ${input.answer || 'Practice Book'}`;
            btn.innerHTML = `<i class="fa-solid fa-play"></i>`;
            
            btn.addEventListener("dblclick", (e) => e.stopPropagation());
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                playAudioFile(input.answer, input.id);
            });
            
            div.appendChild(btn);
        } else if (input.type === 'vertical-select') {
            const container = document.createElement("div");
            container.className = "vertical-select-container";
            container.id = input.id;
            container.dataset.answer = input.answer;
            
            if (input.options) {
                input.options.forEach(opt => {
                    const btn = document.createElement("button");
                    btn.className = "vertical-select-btn";
                    btn.dataset.value = opt;
                    btn.textContent = opt;
                    
                    btn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        const currentVal = sessionInputs[input.id];
                        const newVal = currentVal === opt ? "" : opt;
                        handleInputUpdate(input.id, newVal, container);
                    });
                    
                    container.appendChild(btn);
                });
            }
            div.appendChild(container);
        }

        overlayContainer.appendChild(div);
    });
}

// Local helper to highlight selected name circles
function selectChoiceLocally(groupId, value) {
    const choices = document.querySelectorAll(`.overlay-choice-input[data-group-id="${groupId}"]`);
    choices.forEach(choice => {
        choice.classList.remove("selected");
        if (choice.dataset.value === value) {
            choice.classList.add("selected");
        }
    });
}

// Render Drag and Drop Target Elements & Word Pool
function renderDragDropOverlay(targets, wordPool) {
    // Show word pool container
    wordPoolSection.style.display = "flex";
    
    // 1. Render Drop Targets on the page
    targets.forEach(target => {
        const div = document.createElement("div");
        div.className = "interactive-element";
        div.style.left = `${target.left}%`;
        div.style.top = `${target.top}%`;
        div.style.width = `${target.width}%`;
        div.style.height = `${target.height}%`;
        div.id = `wrapper_${target.id}`;

        const dropTarget = document.createElement("div");
        dropTarget.className = "overlay-drop-target";
        dropTarget.id = target.id;
        dropTarget.dataset.answer = target.answer;
        dropTarget.dataset.label = target.label || "";
        
        div.appendChild(dropTarget);
        overlayContainer.appendChild(div);
    });

    // 2. Render Cards in the Word Pool
    if (wordPool) {
        wordPool.forEach((word, idx) => {
            createDraggableCard(word, `card_${idx}`);
        });
    }
}

function createDraggableCard(word, cardId) {
    const card = document.createElement("div");
    card.className = "draggable-word-card";
    card.draggable = true;
    card.id = cardId;
    card.textContent = word;

    // Collaborate: Both Teacher and Student can drag cards!
    card.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", word);
        e.dataTransfer.setData("card-id", cardId);
        card.classList.add("dragging");
    });
    
    card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
    });

    // Mobile/Click Tap selection flow
    card.addEventListener("click", (e) => {
        if (selectedTapWordCard) {
            selectedTapWordCard.el.classList.remove("tap-selected");
        }
        if (selectedTapWordCard && selectedTapWordCard.id === cardId) {
            selectedTapWordCard = null;
        } else {
            selectedTapWordCard = { el: card, word: word, id: cardId };
            card.classList.add("tap-selected");
        }
        e.stopPropagation();
    });

    wordPoolContainer.appendChild(card);
}

// Helper to find the page side of an element
function getPageSideOfElement(element) {
    if (!sideBySideMode) return 'single';
    if (element.closest('#page-container-left')) return 'left';
    if (element.closest('#page-container-right')) return 'right';
    return 'single';
}

// Student input typing handler
function handleInputUpdate(id, value, element) {
    const side = element ? getPageSideOfElement(element) : activePageSide;
    const backupSide = activePageSide;
    if (side === 'left' || side === 'right') {
        switchToSide(side);
    }

    sessionInputs[id] = value;
    applySessionInputsToUI();
    syncPageData('inputs', {
        inputs: sessionInputs,
        answersChecked: answersChecked,
        answersRevealed: answersRevealed
    });

    if (side === 'left' || side === 'right') {
        switchToSide(backupSide);
    }
}

// Appying Synced state outputs back into inputs
function applySessionInputsToUI() {
    // 1. First, apply elements to the board targets
    const applyToInputs = (state) => {
        Object.keys(state.sessionInputs).forEach(id => {
            const inputEl = document.getElementById(id);
            if (inputEl) {
                // Text box or Dropdown
                if (inputEl.tagName === 'INPUT' || inputEl.tagName === 'SELECT') {
                    inputEl.value = state.sessionInputs[id];
                    if (state.sessionInputs[id]) {
                        inputEl.classList.add("filled");
                    } else {
                        inputEl.classList.remove("filled");
                    }
                } 
                // Vertical Select Container
                else if (inputEl.classList.contains('vertical-select-container')) {
                    const selectedVal = state.sessionInputs[id];
                    const buttons = inputEl.querySelectorAll('.vertical-select-btn');
                    buttons.forEach(btn => {
                        btn.classList.remove('selected');
                        if (btn.dataset.value === selectedVal) {
                            btn.classList.add('selected');
                        }
                    });
                }
                // Drag-drop target
                else if (inputEl.className.includes('overlay-drop-target')) {
                    inputEl.innerHTML = "";
                    const val = state.sessionInputs[id];
                    if (val) {
                        inputEl.classList.add("filled");
                        
                        const card = document.createElement("div");
                        card.className = "draggable-word-card dragged-card-inside";
                        card.draggable = true;
                        card.id = `dropped_${id}`;
                        card.textContent = val;
                        
                        // Allow dragging card out of slot!
                        card.addEventListener("dragstart", (e) => {
                            e.dataTransfer.setData("text/plain", val);
                            e.dataTransfer.setData("card-id", card.id);
                            e.dataTransfer.setData("source-target-id", id);
                            card.classList.add("dragging");
                        });
                        
                        card.addEventListener("dragend", () => {
                            card.classList.remove("dragging");
                        });
                        
                        // Tap selection/return flow for cards inside target
                        card.addEventListener("click", (e) => {
                            if (selectedTapWordCard) {
                                selectedTapWordCard.el.classList.remove("tap-selected");
                            }
                            if (selectedTapWordCard && selectedTapWordCard.id === card.id) {
                                selectedTapWordCard = null;
                            } else {
                                selectedTapWordCard = { el: card, word: val, id: card.id };
                                card.classList.add("tap-selected");
                            }
                            e.stopPropagation();
                        });
                        
                        inputEl.appendChild(card);
                    } else {
                        inputEl.classList.remove("filled");
                    }
                }
            }
            
            // Highlight visual choices (circled names)
            selectChoiceLocally(id, state.sessionInputs[id]);
        });
    };

    if (sideBySideMode) {
        applyToInputs(leftPageState);
        applyToInputs(rightPageState);
    } else {
        applyToInputs(leftPageState);
    }

    // 2. Re-render the remaining words in the Word Pool
    if (sideBySideMode) {
        wordPoolContainer.innerHTML = "";
        let hasDragDrop = false;

        const renderPool = (state, side) => {
            const pageKey = `page_${state.pageNum}`;
            const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];
            if (pageConfig && pageConfig.type === 'dragdrop' && pageConfig.wordPool) {
                hasDragDrop = true;
                const usedWords = [];
                pageConfig.targets.forEach(t => {
                    if (state.sessionInputs[t.id]) {
                        usedWords.push(state.sessionInputs[t.id]);
                    }
                });
                pageConfig.wordPool.forEach((word, idx) => {
                    if (!usedWords.includes(word)) {
                        createDraggableCard(word, `card_${side}_${idx}`);
                    }
                });
            }
        };

        renderPool(leftPageState, 'left');
        renderPool(rightPageState, 'right');
        wordPoolSection.style.display = hasDragDrop ? "flex" : "none";
    } else {
        const pageKey = `page_${currentPage}`;
        const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];
        if (pageConfig && pageConfig.type === 'dragdrop' && pageConfig.wordPool) {
            wordPoolContainer.innerHTML = "";
            
            // Find which words are already used in active targets
            const usedWords = [];
            pageConfig.targets.forEach(t => {
                if (sessionInputs[t.id]) {
                    usedWords.push(sessionInputs[t.id]);
                }
            });
            
            // Render only words that have not been placed
            pageConfig.wordPool.forEach((word, idx) => {
                if (!usedWords.includes(word)) {
                    createDraggableCard(word, `card_${idx}`);
                }
            });
            wordPoolSection.style.display = "flex";
        } else {
            wordPoolSection.style.display = "none";
        }
    }

    // Apply color grading highlights if checked
    if (sideBySideMode) {
        const backupSide = activePageSide;
        
        switchToSide('left');
        if (answersChecked) {
            evaluateAllAnswersLocally();
        } else {
            clearEvaluationHighlights();
        }

        switchToSide('right');
        if (answersChecked) {
            evaluateAllAnswersLocally();
        } else {
            clearEvaluationHighlights();
        }

        switchToSide(backupSide);
    } else {
        if (answersChecked) {
            evaluateAllAnswersLocally();
        } else {
            clearEvaluationHighlights();
        }
    }
}

// ==========================================================================
// 7. DRAGGING AND DROPPING EVENT LISTENERS
// ==========================================================================

function setupDragDropPageEvents() {
    const attachEvents = (pageStage) => {
        if (!pageStage) return;

        // Page acts as drop target (to drop back card into pool)
        pageStage.addEventListener("dragover", (e) => e.preventDefault());
        
        // Delegated events for individual drop zones
        pageStage.addEventListener("dragenter", (e) => {
            const target = e.target.closest('.overlay-drop-target');
            if (target) {
                target.classList.add("drag-over");
            }
        });
        
        pageStage.addEventListener("dragleave", (e) => {
            const target = e.target.closest('.overlay-drop-target');
            if (target) {
                target.classList.remove("drag-over");
            }
        });
        
        pageStage.addEventListener("drop", (e) => {
            e.preventDefault();
            const dropZone = e.target.closest('.overlay-drop-target');
            const cardId = e.dataTransfer.getData("card-id");
            const word = e.dataTransfer.getData("text/plain");
            const sourceTargetId = e.dataTransfer.getData("source-target-id");
            
            const side = getPageSideOfElement(pageStage);
            const backupSide = activePageSide;
            switchToSide(side);

            if (dropZone && cardId && word) {
                dropZone.classList.remove("drag-over");
                
                // Clear source slot if dragged from another target
                if (sourceTargetId && sourceTargetId !== dropZone.id) {
                    sessionInputs[sourceTargetId] = "";
                    handleInputUpdate(sourceTargetId, "", document.getElementById(sourceTargetId));
                }
                
                // Set value in new target
                sessionInputs[dropZone.id] = word;
                
                handleInputUpdate(dropZone.id, word, dropZone);
            } else {
                // Dropped on background (outside target) -> Reset target card back to pool
                if (sourceTargetId) {
                    sessionInputs[sourceTargetId] = "";
                    handleInputUpdate(sourceTargetId, "", document.getElementById(sourceTargetId));
                }
            }
            switchToSide(backupSide);
        });
        
        // Tap-to-Place click flow for mobile / touch devices
        pageStage.addEventListener("click", (e) => {
            const dropZone = e.target.closest('.overlay-drop-target');
            
            const side = getPageSideOfElement(pageStage);
            const backupSide = activePageSide;
            switchToSide(side);

            if (dropZone) {
                // Tapped a drop zone target
                if (selectedTapWordCard) {
                    const word = selectedTapWordCard.word;
                    const sourceTargetId = selectedTapWordCard.el.id.startsWith("dropped_") ? selectedTapWordCard.el.id.replace("dropped_", "") : null;
                    
                    // If it was moved from another target, clear it
                    if (sourceTargetId && sourceTargetId !== dropZone.id) {
                        sessionInputs[sourceTargetId] = "";
                        handleInputUpdate(sourceTargetId, "", document.getElementById(sourceTargetId));
                    }
                    
                    // Place word
                    sessionInputs[dropZone.id] = word;
                    handleInputUpdate(dropZone.id, word, dropZone);
                    
                    // Clear selection
                    selectedTapWordCard.el.classList.remove("tap-selected");
                    selectedTapWordCard = null;
                } else {
                    // If no card is selected, but target is filled, clear it
                    if (sessionInputs[dropZone.id]) {
                        sessionInputs[dropZone.id] = "";
                        handleInputUpdate(dropZone.id, "", dropZone);
                    }
                }
            } else {
                // Tapped on page background (not on a target)
                // If a dropped card was selected, return it to the pool!
                if (selectedTapWordCard) {
                    const sourceTargetId = selectedTapWordCard.el.id.startsWith("dropped_") ? selectedTapWordCard.el.id.replace("dropped_", "") : null;
                    if (sourceTargetId) {
                        sessionInputs[sourceTargetId] = "";
                        handleInputUpdate(sourceTargetId, "", document.getElementById(sourceTargetId));
                    }
                    selectedTapWordCard.el.classList.remove("tap-selected");
                    selectedTapWordCard = null;
                }
            }
            switchToSide(backupSide);
        });
    };

    attachEvents(document.getElementById("page-container-left"));
    attachEvents(document.getElementById("page-container-right"));
}

// ==========================================================================
// 8. BRUSH DRAWING ENGINE ON CANVAS (RELATIVE COORDINATES)
// ==========================================================================

function setupDrawingEvents() {
    const handleStart = (e, side) => {
        if (role === 'student' && lockStudentDrawing) return;
        
        switchToSide(side);
        
        isDrawing = true;
        currentStroke = [];
        
        const pt = getRelativeCoords(e);
        currentStroke.push(pt);
    };
    
    const handleMove = (e, side) => {
        if (!isDrawing || activePageSide !== side || (role === 'student' && lockStudentDrawing)) return;
        
        const pt = getRelativeCoords(e);
        currentStroke.push(pt);
        
        if (pageStencilMask) {
            drawPageStrokes(side);
        } else {
            drawStrokeLocally(currentStroke, activeTool, brushColor, brushSize);
        }
    };
    
    const handleEnd = () => {
        if (!isDrawing) return;
        isDrawing = false;
        
        if (currentStroke.length > 1) {
            drawings.push({
                tool: activeTool,
                color: brushColor,
                size: brushSize,
                points: currentStroke
            });
            
            syncPageData('drawings', { drawings: drawings });
        }
        
        currentStroke = [];
    };
    
    // Mouse events Left
    canvasLeft.addEventListener("mousedown", (e) => handleStart(e, 'left'));
    canvasLeft.addEventListener("mousemove", (e) => handleMove(e, 'left'));
    canvasLeft.addEventListener("mouseup", handleEnd);
    canvasLeft.addEventListener("mouseleave", handleEnd);
    
    // Mouse events Right
    canvasRight.addEventListener("mousedown", (e) => handleStart(e, 'right'));
    canvasRight.addEventListener("mousemove", (e) => handleMove(e, 'right'));
    canvasRight.addEventListener("mouseup", handleEnd);
    canvasRight.addEventListener("mouseleave", handleEnd);
    
    // Touch events Left
    canvasLeft.addEventListener("touchstart", (e) => {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent("mousedown", { clientX: touch.clientX, clientY: touch.clientY });
        canvasLeft.dispatchEvent(mouseEvent);
        e.preventDefault();
    });
    canvasLeft.addEventListener("touchmove", (e) => {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent("mousemove", { clientX: touch.clientX, clientY: touch.clientY });
        canvasLeft.dispatchEvent(mouseEvent);
        e.preventDefault();
    });
    canvasLeft.addEventListener("touchend", (e) => {
        const mouseEvent = new MouseEvent("mouseup", {});
        canvasLeft.dispatchEvent(mouseEvent);
        e.preventDefault();
    });

    // Touch events Right
    canvasRight.addEventListener("touchstart", (e) => {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent("mousedown", { clientX: touch.clientX, clientY: touch.clientY });
        canvasRight.dispatchEvent(mouseEvent);
        e.preventDefault();
    });
    canvasRight.addEventListener("touchmove", (e) => {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent("mousemove", { clientX: touch.clientX, clientY: touch.clientY });
        canvasRight.dispatchEvent(mouseEvent);
        e.preventDefault();
    });
    canvasRight.addEventListener("touchend", (e) => {
        const mouseEvent = new MouseEvent("mouseup", {});
        canvasRight.dispatchEvent(mouseEvent);
        e.preventDefault();
    });
}

function resizeCanvas() {
    if (sideBySideMode) {
        if (canvasLeft && pageImageLeft) {
            canvasLeft.width = pageImageLeft.clientWidth;
            canvasLeft.height = pageImageLeft.clientHeight;
            drawPageStrokes('left');
        }
        if (canvasRight && pageImageRight) {
            canvasRight.width = pageImageRight.clientWidth;
            canvasRight.height = pageImageRight.clientHeight;
            drawPageStrokes('right');
        }
    } else {
        if (canvasLeft && pageImageLeft) {
            canvasLeft.width = pageImageLeft.clientWidth;
            canvasLeft.height = pageImageLeft.clientHeight;
            drawPageStrokes('left');
        }
    }
}

function startDrawing(e) {
    if (role === 'student' && lockStudentDrawing) return;
    
    isDrawing = true;
    currentStroke = [];
    
    const pt = getRelativeCoords(e);
    currentStroke.push(pt);
}

function drawPoint(e) {
    if (!isDrawing || (role === 'student' && lockStudentDrawing)) return;
    
    const pt = getRelativeCoords(e);
    currentStroke.push(pt);
    
    if (pageStencilMask) {
        drawAllStrokes(true);
    } else {
        // Draw current line locally for instant response
        drawStrokeLocally(currentStroke, activeTool, brushColor, brushSize);
    }
}

function stopDrawing() {
    if (!isDrawing) return;
    isDrawing = false;
    
    if (currentStroke.length > 1) {
        // Save current stroke into list
        drawings.push({
            tool: activeTool,
            color: brushColor,
            size: brushSize,
            points: currentStroke
        });
        
        // Sync entire page drawings list
        syncPageData('drawings', { drawings: drawings });
    }
    
    currentStroke = [];
}

// Convert absolute mouse positions to percentages relative to page layout
function getRelativeCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 100;
    const y = (e.clientY - rect.top) / rect.height * 100;
    return { x: parseFloat(x.toFixed(2)), y: parseFloat(y.toFixed(2)) };
}

// Draws all strokes stored in drawings list
function drawAllStrokes(includeCurrent = false) {
    clearCanvas();
    
    if (drawings && drawings.length > 0) {
        drawings.forEach(stroke => {
            drawStrokeLocally(stroke.points, stroke.tool, stroke.color, stroke.size);
        });
    }
    
    if (includeCurrent && currentStroke && currentStroke.length > 0) {
        drawStrokeLocally(currentStroke, activeTool, brushColor, brushSize);
    }
    
    // Apply stencil mask overlay inside the coloring exercise zone (Y: 10% to 44%)
    if (pageStencilMask) {
        ctx.save();
        const w = canvas.width;
        const h = canvas.height;
        const yStart = 0.10 * h;
        const yEnd = 0.44 * h;
        
        ctx.beginPath();
        ctx.rect(0, yStart, w, yEnd - yStart);
        ctx.clip();
        
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(pageStencilMask, 0, 0, w, h);
        
        ctx.restore();
    }
}

// Generate the stencil mask for coloring page (Page 16)
function generatePageStencilMask() {
    pageStencilMask = null;
    if (currentPage !== 16) return;
    
    const maskImg = new Image();
    maskImg.src = `pages/page_016_mask.png`;
    maskImg.onload = () => {
        pageStencilMask = maskImg;
        drawAllStrokes(); // Redraw drawings with the loaded mask!
        console.log("Coloring stencil mask loaded successfully from image!");
    };
    maskImg.onerror = (err) => {
        console.warn("Failed to load coloring mask image:", err);
    };
}

function drawStrokeLocally(points, tool, color, size) {
    if (points.length < 2) return;
    
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    
    // Set color values based on tool
    if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = size * 2.5; // Bigger radius for erasing
    } else if (tool === 'highlight') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color + '55'; // Overlay opacity (approx 33%)
        ctx.lineWidth = size * 3; // Highlighter thicker line
    } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
    }
    
    // Start drawing path
    const w = canvas.width;
    const h = canvas.height;
    
    ctx.moveTo(points[0].x * w / 100, points[0].y * h / 100);
    
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x * w / 100, points[i].y * h / 100);
    }
    
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; // Reset
}

function clearCanvas() {
    if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// Toolbar controls trigger functions
window.selectTool = function(tool) {
    activeTool = tool;
    document.querySelectorAll(".tool-btn").forEach(btn => btn.classList.remove("active"));
    document.getElementById(`tool-${tool}`).classList.add("active");
};

window.selectColor = function(color) {
    brushColor = color;
    document.querySelectorAll(".color-btn").forEach(btn => {
        btn.classList.remove("active");
        if (btn.style.backgroundColor === color) {
            btn.classList.add("active");
        }
    });
};

window.updateBrushSize = function(size) {
    brushSize = parseInt(size);
    document.getElementById("brush-size-val").textContent = `${size}px`;
};

window.clearDrawings = function() {
    if (confirm("Are you sure you want to delete all drawings on the visible page(s)?")) {
        if (sideBySideMode) {
            const backupSide = activePageSide;
            
            // Clear Left Page
            switchToSide('left');
            leftPageState.drawings = [];
            drawings = [];
            clearCanvas();
            syncPageData('drawings', { drawings: [] });
            
            // Clear Right Page
            switchToSide('right');
            rightPageState.drawings = [];
            drawings = [];
            clearCanvas();
            syncPageData('drawings', { drawings: [] });
            
            switchToSide(backupSide);
        } else {
            leftPageState.drawings = [];
            drawings = [];
            clearCanvas();
            syncPageData('drawings', { drawings: [] });
        }
    }
};

// ==========================================================================
// 9. TEACHER CONTROL & EVALUATION LOGIC
// ==========================================================================

// Teacher triggers "Check Answers"
window.checkClassAnswers = function() {
    if (sideBySideMode) {
        const backupSide = activePageSide;
        
        // Left
        switchToSide('left');
        leftPageState.answersChecked = true;
        answersChecked = true;
        evaluateAllAnswersLocally();
        syncPageData('inputs', {
            inputs: sessionInputs,
            answersChecked: true,
            answersRevealed: answersRevealed
        });
        
        // Right
        switchToSide('right');
        rightPageState.answersChecked = true;
        answersChecked = true;
        evaluateAllAnswersLocally();
        syncPageData('inputs', {
            inputs: sessionInputs,
            answersChecked: true,
            answersRevealed: answersRevealed
        });
        
        switchToSide(backupSide);
    } else {
        leftPageState.answersChecked = true;
        answersChecked = true;
        evaluateAllAnswersLocally();
        syncPageData('inputs', {
            inputs: sessionInputs,
            answersChecked: true,
            answersRevealed: answersRevealed
        });
    }
};

// Evaluates overlay fields locally against dataset
function evaluateAllAnswersLocally() {
    const pageKey = `page_${currentPage}`;
    const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];
    if (!pageConfig) return;

    // Check normal inputs
    const list = pageConfig.inputs || pageConfig.targets || [];
    list.forEach(item => {
        const inputEl = document.getElementById(item.id);
        const wrapper = document.getElementById(`wrapper_${item.id}`);
        if (!inputEl || !wrapper) return;
        
        let studentAns = "";
        if (inputEl.tagName === 'INPUT' || inputEl.tagName === 'SELECT') {
            studentAns = inputEl.value.trim().toLowerCase();
        } else if (inputEl.className.includes('overlay-choice-input')) {
            // Clickable choice: get value from parent sessionInputs (groupId is item.groupId)
            studentAns = (sessionInputs[item.groupId] || "").trim().toLowerCase();
        } else if (inputEl.classList.contains('vertical-select-container')) {
            // Vertical select container
            studentAns = (sessionInputs[item.id] || "").trim().toLowerCase();
        } else {
            // Drag target
            studentAns = (sessionInputs[item.id] || "").trim().toLowerCase();
        }
        
        const correctAns = item.answer.trim().toLowerCase();

        wrapper.classList.remove("correct", "incorrect");
        if (inputEl.className.includes('overlay-choice-input')) {
            inputEl.classList.remove("correct", "incorrect");
        }
        if (inputEl.classList.contains('vertical-select-container')) {
            inputEl.querySelectorAll('.vertical-select-btn').forEach(btn => {
                btn.classList.remove('correct', 'incorrect');
            });
        }
        
        if (studentAns === "") {
            // Keep neutral if blank
            return;
        }

        if (studentAns === correctAns) {
            wrapper.classList.add("correct");
            if (inputEl.className.includes('overlay-choice-input') && inputEl.classList.contains("selected")) {
                inputEl.classList.add("correct");
            }
            if (inputEl.classList.contains('vertical-select-container')) {
                inputEl.querySelectorAll('.vertical-select-btn.selected').forEach(btn => {
                    btn.classList.add("correct");
                });
            }
        } else {
            wrapper.classList.add("incorrect");
            if (inputEl.className.includes('overlay-choice-input') && inputEl.classList.contains("selected")) {
                inputEl.classList.add("incorrect");
            }
            if (inputEl.classList.contains('vertical-select-container')) {
                inputEl.querySelectorAll('.vertical-select-btn.selected').forEach(btn => {
                    btn.classList.add("incorrect");
                });
            }
        }
    });
}

function clearEvaluationHighlights() {
    document.querySelectorAll(".interactive-element").forEach(el => {
        el.classList.remove("correct", "incorrect");
    });
    document.querySelectorAll(".overlay-choice-input").forEach(el => {
        el.classList.remove("correct", "incorrect");
    });
    document.querySelectorAll(".vertical-select-btn").forEach(el => {
        el.classList.remove("correct", "incorrect");
    });
}

// Teacher triggers "Reveal Answers"
window.revealClassAnswers = function() {
    const revealForSide = (side) => {
        switchToSide(side);
        answersRevealed = true;
        
        const pageKey = `page_${currentPage}`;
        const pageConfig = customInteractiveData[pageKey] || staticInteractiveData[pageKey];
        if (pageConfig) {
            const list = pageConfig.inputs || pageConfig.targets || [];
            list.forEach(item => {
                sessionInputs[item.id] = item.answer;
            });
        }
        
        syncPageData('inputs', {
            inputs: sessionInputs,
            answersChecked: answersChecked,
            answersRevealed: true
        });
    };

    if (sideBySideMode) {
        const backupSide = activePageSide;
        revealForSide('left');
        revealForSide('right');
        switchToSide(backupSide);
    } else {
        revealForSide('left');
    }
    
    applySessionInputsToUI();
};

// Teacher resets inputs
window.resetClassAnswers = function() {
    const resetForSide = (side) => {
        switchToSide(side);
        answersChecked = false;
        answersRevealed = false;
        sessionInputs = {};
        
        if (side === 'left') {
            leftPageState.answersChecked = false;
            leftPageState.answersRevealed = false;
            leftPageState.sessionInputs = {};
        } else if (side === 'right') {
            rightPageState.answersChecked = false;
            rightPageState.answersRevealed = false;
            rightPageState.sessionInputs = {};
        }
        
        syncPageData('inputs', {
            inputs: {},
            answersChecked: false,
            answersRevealed: false
        });
    };

    if (sideBySideMode) {
        const backupSide = activePageSide;
        resetForSide('left');
        resetForSide('right');
        switchToSide(backupSide);
    } else {
        resetForSide('left');
    }
    
    renderPage(currentPage, false);
};

window.toggleLockStudentDrawing = function(isChecked) {
    lockStudentDrawing = isChecked;
    syncPageData('lockDrawing', { locked: lockStudentDrawing });
};

window.toggleFollowTeacher = function(isChecked) {
    followTeacher = isChecked;
    // Catch up page immediately if turning back on
    if (followTeacher && syncMode === 'firebase' && firebaseDb) {
        import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js').then(({ ref, get }) => {
            get(ref(firebaseDb, `rooms/${roomId}/currentPage`)).then(snapshot => {
                const page = snapshot.val();
                if (page && page !== currentPage) {
                    currentPage = page;
                    document.getElementById("current-page-input").value = currentPage;
                    renderPage(currentPage, false);
                }
            });
        });
    }
};

// Settings views tab switching
window.toggleSettingsModal = function() {
    const modal = document.getElementById("settingsModal");
    modal.classList.toggle("active");
};

window.switchSettingsTab = function(tabName) {
    document.querySelectorAll(".tab-header-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".settings-tab-view").forEach(view => view.classList.remove("active"));
    
    document.getElementById(`tab-${tabName}-btn`).classList.add("active");
    document.getElementById(`tab-view-${tabName}`).classList.add("active");
};

// ==========================================================================
// 10. VISUAL LAYOUT EDITOR (AUTHORING ENGINE)
// ==========================================================================

window.toggleAuthoringMode = function(isChecked) {
    authoringMode = isChecked;
    const panel = document.getElementById("authoring-tools-panel");
    panel.style.display = authoringMode ? 'block' : 'none';
    
    // Clean up overlays and re-render pages with visual handles
    renderPage(currentPage, false);
    
    // Enable/disable page double click handlers to visual spawn elements
    const leftStage = document.getElementById("page-container-left");
    const rightStage = document.getElementById("page-container-right");
    const stages = [leftStage, rightStage].filter(Boolean);
    stages.forEach(stage => {
        if (authoringMode) {
            stage.style.cursor = 'cell';
            stage.addEventListener("dblclick", handlePageDoubleClickSpawn);
        } else {
            stage.style.cursor = 'default';
            stage.removeEventListener("dblclick", handlePageDoubleClickSpawn);
        }
    });
};

function handlePageDoubleClickSpawn(e) {
    if (!authoringMode) return;
    
    // Skip if clicking sub-elements
    if (e.target.id !== "drawing-canvas" && e.target.id !== "drawing-canvas-left" && e.target.id !== "drawing-canvas-right") return;
    
    const side = e.target.id.includes("right") ? 'right' : 'left';
    switchToSide(side);

    const pt = getRelativeCoords(e);
    
    // Spawn default text box
    const newBox = {
        id: `box_${Date.now().toString(36)}`,
        type: 'text',
        left: parseFloat((pt.x - 5).toFixed(2)),
        top: parseFloat((pt.y - 2).toFixed(2)),
        width: 15,
        height: 4,
        placeholder: 'Write...',
        answer: 'Correct answer'
    };
    
    addBoxToVisualEditor(newBox);
    saveCustomLayoutsToLocalStorage();
}

window.spawnEditorElement = function(type) {
    // Add default box center stage
    const id = `box_${Date.now().toString(36)}`;
    const newBox = {
        id: id,
        type: type === 'dragtarget' ? 'dragtarget' : type,
        left: 40,
        top: 40,
        width: type === 'audio' ? 8 : (type === 'dragtarget' ? 14 : (type === 'choice' ? 10 : (type === 'vertical-select' ? 10 : 15))),
        height: type === 'audio' ? 6.7 : (type === 'dragtarget' ? 4.5 : (type === 'vertical-select' ? 8 : 4)),
        placeholder: type === 'audio' ? '10' : (type === 'dragtarget' ? 'Target Label' : (type === 'choice' ? 'Name' : (type === 'vertical-select' ? '' : (type === 'select' ? '' : 'Write...')))),
        answer: type === 'audio' ? '10' : (type === 'choice' ? 'Correct Name' : (type === 'vertical-select' ? '' : (type === 'select' ? '' : 'Correct answer'))),
        options: (type === 'select' || type === 'vertical-select') ? [] : null,
        groupId: type === 'choice' ? 'p15_q1' : null
    };
    
    addBoxToVisualEditor(newBox);
    saveCustomLayoutsToLocalStorage();
};

function renderAuthoringElements(pageConfig) {
    let boxes = [];
    if (pageConfig) {
        if (pageConfig.inputs) {
            pageConfig.inputs.forEach(box => {
                if (!box.type) box.type = 'text';
            });
            boxes = boxes.concat(pageConfig.inputs);
        }
        if (pageConfig.targets) {
            const mappedTargets = pageConfig.targets.map(t => ({
                id: t.id,
                type: 'dragtarget',
                left: t.left,
                top: t.top,
                width: t.width,
                height: t.height,
                answer: t.answer,
                placeholder: t.label || t.answer,
                label: t.label || t.answer
            }));
            boxes = boxes.concat(mappedTargets);
        }
    }
    
    editorElements = JSON.parse(JSON.stringify(boxes)); // Clone list
    if (sideBySideMode) {
        if (activePageSide === 'right') {
            rightPageState.editorElements = editorElements;
        } else {
            leftPageState.editorElements = editorElements;
        }
    } else {
        leftPageState.editorElements = editorElements;
    }
    
    // Draw each editor handle box
    editorElements.forEach(box => {
        addBoxToVisualEditor(box, false);
    });
}

function addBoxToVisualEditor(box, isNew = true) {
    if (isNew) {
        editorElements.push(box);
    }
    
    const wrapper = document.createElement("div");
    wrapper.className = "interactive-element editor-active-box";
    wrapper.style.left = `${box.left}%`;
    wrapper.style.top = `${box.top}%`;
    wrapper.style.width = `${box.width}%`;
    wrapper.style.height = `${box.height}%`;
    wrapper.id = `editor_wrap_${box.id}`;
    
    // Visual indicators
    const dragHandle = document.createElement("div");
    dragHandle.className = "editor-drag-handle";
    dragHandle.textContent = `${box.type.toUpperCase()}: ${box.answer}`;
    dragHandle.id = `label_${box.id}`;
    
    const delBtn = document.createElement("div");
    delBtn.className = "editor-delete-btn";
    delBtn.innerHTML = "&times;";
    delBtn.onclick = (e) => {
        e.stopPropagation();
        deleteEditorBox(box.id);
    };
    
    const resizeHandle = document.createElement("div");
    resizeHandle.className = "editor-resize-handle";
    
    wrapper.appendChild(dragHandle);
    wrapper.appendChild(delBtn);
    wrapper.appendChild(resizeHandle);
    
    // Add sample inputs inside box to simulate layout
    if (box.type === 'text') {
        const el = document.createElement("input");
        el.type = "text";
        el.className = "overlay-text-input";
        el.placeholder = box.placeholder || "";
        el.disabled = true;
        wrapper.appendChild(el);
    } else if (box.type === 'select') {
        const el = document.createElement("select");
        el.className = "overlay-select-input";
        el.disabled = true;
        
        const opts = box.options || [];
        if (opts.length > 0) {
            opts.forEach(opt => {
                const optEl = document.createElement("option");
                optEl.value = (opt === "Choose..." || opt === "") ? "" : opt;
                optEl.textContent = opt === "" ? "\u00A0" : opt;
                el.appendChild(optEl);
            });
        } else {
            const opt = document.createElement("option");
            opt.textContent = box.answer || "Choose...";
            el.appendChild(opt);
        }
        wrapper.appendChild(el);
    } else if (box.type === 'dragtarget' || box.type === 'dragdrop') {
        const el = document.createElement("div");
        el.className = "overlay-drop-target";
        el.style.borderStyle = "solid";
        el.innerHTML = `<span style="font-size:8px; color:#4a90e2; font-weight:bold;">${box.answer}</span>`;
        wrapper.appendChild(el);
    } else if (box.type === 'choice') {
        const el = document.createElement("div");
        el.className = "overlay-choice-input selected"; // Show selected state (circled) in editor
        el.style.borderStyle = "solid";
        el.style.borderColor = "#ff5a1f";
        el.style.color = "#ff5a1f";
        el.style.fontSize = "9px";
        el.style.fontWeight = "bold";
        el.style.display = "flex";
        el.style.alignItems = "center";
        el.style.justifyContent = "center";
        el.textContent = box.value || box.placeholder || "Choice";
        wrapper.appendChild(el);
    } else if (box.type === 'audio') {
        const el = document.createElement("button");
        el.className = "overlay-audio-button";
        el.innerHTML = `<i class="fa-solid fa-music"></i>`;
        wrapper.appendChild(el);
    } else if (box.type === 'vertical-select') {
        const el = document.createElement("div");
        el.className = "vertical-select-container";
        const btn1 = document.createElement("button");
        btn1.className = "vertical-select-btn selected";
        btn1.textContent = box.options ? box.options[0] : "Option 1";
        btn1.disabled = true;
        const btn2 = document.createElement("button");
        btn2.className = "vertical-select-btn";
        btn2.textContent = box.options ? box.options[1] : "Option 2";
        btn2.disabled = true;
        el.appendChild(btn1);
        el.appendChild(btn2);
        wrapper.appendChild(el);
    }
    
    // Attach Drag and Move handlers
    setupBoxDragMovement(wrapper, box);
    
    // Attach Resize handlers
    setupBoxResizeMovement(resizeHandle, wrapper, box);
    
    // Double click to open property configs editor
    wrapper.ondblclick = (e) => {
        e.stopPropagation();
        openPropertyModal(box);
    };
    
    overlayContainer.appendChild(wrapper);
}

function setupBoxDragMovement(wrapper, box) {
    let startX = 0, startY = 0;
    
    wrapper.onmousedown = (e) => {
        if (e.target.className.includes("editor-resize-handle") || e.target.className.includes("editor-delete-btn")) return;
        
        e.preventDefault();
        
        const side = getPageSideOfElement(wrapper);
        switchToSide(side);
        
        startX = e.clientX;
        startY = e.clientY;
        
        document.onmousemove = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            
            startX = moveEvent.clientX;
            startY = moveEvent.clientY;
            
            const rect = pageImage.getBoundingClientRect();
            
            // Calculate relative offset shift
            const pctX = (deltaX / rect.width) * 100;
            const pctY = (deltaY / rect.height) * 100;
            
            box.left = parseFloat((box.left + pctX).toFixed(2));
            box.top = parseFloat((box.top + pctY).toFixed(2));
            
            wrapper.style.left = `${box.left}%`;
            wrapper.style.top = `${box.top}%`;
        };
        
        document.onmouseup = () => {
            document.onmousemove = null;
            document.onmouseup = null;
            saveCustomLayoutsToLocalStorage();
        };
    };
}

function setupBoxResizeMovement(handle, wrapper, box) {
    handle.onmousedown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const side = getPageSideOfElement(wrapper);
        switchToSide(side);
        
        let startX = e.clientX;
        let startY = e.clientY;
        
        document.onmousemove = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            
            startX = moveEvent.clientX;
            startY = moveEvent.clientY;
            
            const rect = pageImage.getBoundingClientRect();
            
            // Calculate relative resizing
            const pctW = (deltaX / rect.width) * 100;
            const pctH = (deltaY / rect.height) * 100;
            
            box.width = parseFloat((box.width + pctW).toFixed(2));
            box.height = parseFloat((box.height + pctH).toFixed(2));
            
            wrapper.style.width = `${box.width}%`;
            wrapper.style.height = `${box.height}%`;
        };
        
        document.onmouseup = () => {
            document.onmousemove = null;
            document.onmouseup = null;
            saveCustomLayoutsToLocalStorage();
        };
    };
}

function deleteEditorBox(id) {
    const wrap = document.getElementById(`editor_wrap_${id}`);
    if (wrap) {
        const side = getPageSideOfElement(wrap);
        switchToSide(side);
        editorElements = editorElements.filter(box => box.id !== id);
        if (sideBySideMode) {
            if (activePageSide === 'right') {
                rightPageState.editorElements = editorElements;
            } else {
                leftPageState.editorElements = editorElements;
            }
        } else {
            leftPageState.editorElements = editorElements;
        }
        wrap.remove();
        saveCustomLayoutsToLocalStorage();
    }
}

// Property Dialog functions
function openPropertyModal(box) {
    selectedEditorBox = box;
    const modal = document.getElementById("propertyModal");
    
    document.getElementById("prop-ans").value = box.answer || "";
    document.getElementById("prop-ph").value = box.placeholder || box.label || "";
    
    const optGroup = document.getElementById("prop-opts-group");
    const groupRefGroup = document.getElementById("prop-group-id-group");
    
    if (box.type === 'select' || box.type === 'vertical-select') {
        optGroup.style.display = 'block';
        document.getElementById("prop-opts").value = (box.options || []).join(", ");
    } else {
        optGroup.style.display = 'none';
    }
    
    if (box.type === 'choice') {
        groupRefGroup.style.display = 'block';
        document.getElementById("prop-group-id").value = box.groupId || "";
        document.querySelector("label[for='prop-ph']").textContent = "Choice Text (Name)";
        document.querySelector("label[for='prop-ans']").textContent = "Correct Answer Name";
    } else if (box.type === 'audio') {
        groupRefGroup.style.display = 'none';
        document.getElementById("prop-ph-group").style.display = 'none';
        document.querySelector("label[for='prop-ans']").textContent = "Audio Track or Filename (e.g. 10 or Practice Book_10.mp3)";
    } else {
        groupRefGroup.style.display = 'none';
        document.getElementById("prop-ph-group").style.display = 'block';
        document.querySelector("label[for='prop-ph']").textContent = "Placeholder / Label";
        document.querySelector("label[for='prop-ans']").textContent = "Correct Answer";
    }
    
    modal.style.display = 'flex';
}

window.closePropertyModal = function() {
    document.getElementById("propertyModal").style.display = 'none';
    document.getElementById("prop-ph-group").style.display = 'block';
    selectedEditorBox = null;
};

window.saveElementProperties = function() {
    if (!selectedEditorBox) return;
    
    const wrap = document.getElementById(`editor_wrap_${selectedEditorBox.id}`);
    const side = wrap ? getPageSideOfElement(wrap) : activePageSide;
    switchToSide(side);
    
    selectedEditorBox.answer = document.getElementById("prop-ans").value.trim();
    selectedEditorBox.placeholder = document.getElementById("prop-ph").value.trim();
    selectedEditorBox.label = selectedEditorBox.placeholder;
    
    if (selectedEditorBox.type === 'select' || selectedEditorBox.type === 'vertical-select') {
        const optsText = document.getElementById("prop-opts").value;
        selectedEditorBox.options = optsText.split(",").map(s => s.trim()).filter((s, idx) => s || idx === 0);
    }
    
    if (selectedEditorBox.type === 'choice') {
        selectedEditorBox.groupId = document.getElementById("prop-group-id").value.trim();
        selectedEditorBox.value = selectedEditorBox.placeholder;
    }
    
    // Update drag label on page
    const lbl = document.getElementById(`label_${selectedEditorBox.id}`);
    if (lbl) lbl.textContent = `${selectedEditorBox.type.toUpperCase()}: ${selectedEditorBox.answer}`;
    
    closePropertyModal();
    saveCustomLayoutsToLocalStorage();
    
    // Re-render layout to apply styles
    renderPage(currentPage, false);
};

// Save layouts locally to LocalStorage
function saveCustomLayoutsToLocalStorage() {
    const pageKey = `page_${currentPage}`;
    
    // Separate drag targets from normal inputs
    const targets = editorElements.filter(e => e.type === 'dragtarget' || e.type === 'dragdrop');
    const inputs = editorElements.filter(e => e.type !== 'dragtarget' && e.type !== 'dragdrop');
    
    let layoutType = 'inputs';
    if (targets.length > 0) {
        layoutType = 'dragdrop';
    }
    
    // Construct page database config
    const pageConfig = {
        type: layoutType,
        instruction: layoutType === 'dragdrop' ? 'Drag names from the pool onto the matching labels.' : 'Fill in the correct answers in the blanks.'
    };
    
    if (targets.length > 0) {
        pageConfig.targets = targets.map(e => ({
            id: e.id,
            left: e.left,
            top: e.top,
            width: e.width,
            height: e.height,
            answer: e.answer,
            label: e.placeholder || ""
        }));
        pageConfig.wordPool = targets.map(e => e.answer);
    }
    
    if (inputs.length > 0) {
        pageConfig.inputs = inputs;
    }
    
    // Update memory
    customInteractiveData[pageKey] = pageConfig;
    
    // Save to LocalStorage
    localStorage.setItem("custom_book_layouts", JSON.stringify(customInteractiveData));
}

// Export custom book elements JSON file
window.exportPageElements = function() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(customInteractiveData, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", "book_custom_layouts.json");
    dlAnchorElem.click();
    
    // Also copy to clipboard for convenience
    navigator.clipboard.writeText(JSON.stringify(customInteractiveData, null, 2)).then(() => {
        alert("Visual configuration copied to your clipboard! You can paste this directly into your book_interactive_data.json project file.");
    }).catch(err => {
        console.warn("Could not copy config to clipboard: ", err);
    });
};

// Reset custom page layouts to book defaults (clears local storage overrides)
window.resetLayoutsToDefault = function() {
    if (confirm("Are you sure you want to delete all custom visual layouts and restore the default book page layouts?")) {
        localStorage.removeItem("custom_book_layouts");
        customInteractiveData = {};
        alert("Custom layouts cleared! Restoring default book layouts.");
        renderPage(currentPage, false);
    }
};

// ==========================================================================
// 11. AUDIO PLAYER CORE UTILITIES
// ==========================================================================

function playAudioFile(fileName, elementId) {
    const playBtn = document.getElementById(elementId);
    if (!playBtn) return;
    
    // If clicking the currently playing audio, toggle play/pause
    if (currentAudioPlayingId === elementId) {
        if (currentAudioPlayer) {
            if (currentAudioPlayer.paused) {
                currentAudioPlayer.play().catch(err => console.error("Error playing audio:", err));
                playBtn.classList.add("playing");
                playBtn.querySelector("i").className = "fa-solid fa-pause";
            } else {
                currentAudioPlayer.pause();
                playBtn.classList.remove("playing");
                playBtn.querySelector("i").className = "fa-solid fa-play";
            }
        }
        return;
    }
    
    // Stop any existing playing audio
    stopCurrentAudio();
    
    // Resolve audio path
    const audioPath = getAudioPath(fileName);
    if (!audioPath) {
        console.warn("Invalid audio file path resolved for:", fileName);
        return;
    }
    
    console.log("Playing audio from path:", audioPath);
    const audio = new Audio(audioPath);
    currentAudioPlayer = audio;
    currentAudioPlayingId = elementId;
    
    playBtn.classList.add("playing");
    playBtn.querySelector("i").className = "fa-solid fa-pause";
    
    audio.play().catch(err => {
        console.error("Failed to play audio. Check path compatibility.", err);
        alert(`Could not load audio file. Please check if the file exists: ${audioPath}`);
        stopCurrentAudio();
    });
    
    // Reset state on track end
    audio.addEventListener("ended", () => {
        stopCurrentAudio();
    });
}

function stopCurrentAudio() {
    if (currentAudioPlayingId) {
        const prevBtn = document.getElementById(currentAudioPlayingId);
        if (prevBtn) {
            prevBtn.classList.remove("playing");
            const icon = prevBtn.querySelector("i");
            if (icon) icon.className = "fa-solid fa-play";
        }
    }
    if (currentAudioPlayer) {
        currentAudioPlayer.pause();
        currentAudioPlayer = null;
    }
    currentAudioPlayingId = null;
}

function getAudioPath(fileName) {
    if (!fileName) return '';
    let clean = fileName.trim();
    if (!clean.endsWith('.mp3')) {
        if (clean === '' || clean === 'Practice Book') {
            clean = 'Practice Book.mp3';
        } else {
            clean = `Practice Book_${clean}.mp3`;
        }
    }
    // Path points relative to standard deployment / teacherLewis directory
    return `book/466_6- English for Everyone. Junior. Beginner.Practice Book_2022-Audio/${clean}`;
}

// Keyboard shortcut: Ctrl + E (or Cmd + E) to toggle Authoring/Edit Mode
document.addEventListener("keydown", (e) => {
    // Only allow for teachers
    if (role !== 'teacher') return;

    // Do not trigger if typing in fields
    const targetTag = e.target.tagName;
    if (targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT" || e.target.isContentEditable) {
        return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        const checkbox = document.getElementById("authoring-mode-checkbox");
        if (checkbox) {
            checkbox.checked = !checkbox.checked;
            toggleAuthoringMode(checkbox.checked);
        } else {
            toggleAuthoringMode(!authoringMode);
        }
    }
});

