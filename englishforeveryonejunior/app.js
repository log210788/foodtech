// English for Everyone Junior - Interactive app logic

document.addEventListener('DOMContentLoaded', () => {
    // App State
    const state = {
        student: {
            name: 'Lewis',
            age: '8'
        },
        matchedCount: 0,
        selectedNameBadge: null,
        demoIntervals: [],
        isDemoRunning: false
    };

    // Characters Configuration
    const characters = [
        { id: 'ben', name: 'Ben', intro: "Hello, I'm Ben.", image: 'assets/ben.jpg' },
        { id: 'andy', name: 'Andy', intro: "Hello! My name is Andy.", image: 'assets/andy.jpg' },
        { id: 'maria', name: 'Maria', intro: "Hello! My name is Maria.", image: 'assets/maria.jpg' },
        { id: 'sofia', name: 'Sofia', intro: "Hi! I'm Sofia.", image: 'assets/sofia.jpg' },
        { id: 'sara', name: 'Sara', intro: "Hi! My name's Sara.", image: 'assets/sara.jpg' },
        { id: 'max', name: 'Max', intro: "Hi, I'm Max.", image: 'assets/max.jpg' }
    ];

    // --- DOM Elements ---
    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Student Form
    const studentNameInput = document.getElementById('student-name');
    const studentAgeSelect = document.getElementById('student-age');
    const updateProfileBtn = document.getElementById('update-profile-btn');
    const previewAvatarIcon = document.getElementById('preview-avatar-icon');
    const previewName = document.getElementById('preview-name');
    const previewDetails = document.getElementById('preview-details');
    
    // Matching Game
    const charactersGrid = document.getElementById('characters-grid');
    const namesBank = document.getElementById('names-bank');
    const resetExerciseBtn = document.getElementById('reset-exercise-btn');
    
    // Dialogue Demo
    const startDemoBtn = document.getElementById('start-demo-btn');
    const clearDemoBtn = document.getElementById('clear-demo-btn');
    const dialogueBox = document.getElementById('dialogue-box');
    const demoStudentName = document.getElementById('demo-student-name');
    const demoStudentAvatar = document.getElementById('demo-student-avatar');

    // --- 1. Tab Navigation ---
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(tc => tc.classList.remove('active'));
            
            tab.classList.add('active');
            const contentId = tab.getAttribute('data-tab');
            document.getElementById(contentId).classList.add('active');

            // If switching to demo tab, sync profile preview elements
            if (contentId === 'demo-tab') {
                syncProfileData();
            }
        });
    });

    // --- 2. Student Profile Management ---
    function syncProfileData() {
        const nameVal = studentNameInput.value.trim() || 'Lewis';
        const ageVal = studentAgeSelect.value;
        
        state.student.name = nameVal;
        state.student.age = ageVal;

        // Update profile preview card
        previewAvatarIcon.textContent = nameVal.charAt(0).toUpperCase();
        previewName.textContent = nameVal;
        previewDetails.textContent = `Age: ${ageVal} years old`;

        // Update Teacher Demo components
        demoStudentName.textContent = nameVal;
        demoStudentAvatar.textContent = nameVal.charAt(0).toUpperCase();
    }

    updateProfileBtn.addEventListener('click', () => {
        syncProfileData();
        // Visual indicator that update succeeded
        const originalText = updateProfileBtn.textContent;
        updateProfileBtn.textContent = '✓ Updated!';
        updateProfileBtn.style.backgroundColor = 'var(--success)';
        setTimeout(() => {
            updateProfileBtn.textContent = originalText;
            updateProfileBtn.style.backgroundColor = '';
        }, 1500);
    });

    // --- 3. Exercise 1.2: Match the Friends Logic ---
    function initExercise() {
        state.matchedCount = 0;
        state.selectedNameBadge = null;
        charactersGrid.innerHTML = '';
        namesBank.innerHTML = '';

        // Shuffle characters for grid layout & display
        const gridCharacters = [...characters];
        shuffleArray(gridCharacters);

        gridCharacters.forEach(char => {
            const card = document.createElement('div');
            card.className = 'character-card';
            card.id = `card-${char.id}`;
            card.innerHTML = `
                <div class="check-badge">✓</div>
                <div class="char-img-wrap">
                    <img class="char-img" src="${char.image}" alt="${char.name}">
                </div>
                <div class="bubble-cue">${char.intro}</div>
                <div class="dropzone" data-character="${char.id}">Drop name here</div>
            `;
            charactersGrid.appendChild(card);
        });

        // Shuffle name badges for bank
        const bankNames = [...characters];
        shuffleArray(bankNames);

        bankNames.forEach(char => {
            const badge = document.createElement('div');
            badge.className = 'name-badge';
            badge.draggable = true;
            badge.id = `badge-${char.id}`;
            badge.setAttribute('data-name-id', char.id);
            badge.textContent = char.name;

            // Drag Events
            badge.addEventListener('dragstart', handleDragStart);
            badge.addEventListener('dragend', handleDragEnd);
            
            // Click to Match Events (for accessibility/mobile)
            badge.addEventListener('click', handleBadgeClick);

            namesBank.appendChild(badge);
        });

        // Dropzone Listeners
        setTimeout(() => {
            const dropzones = document.querySelectorAll('.dropzone');
            dropzones.forEach(dz => {
                dz.addEventListener('dragover', handleDragOver);
                dz.addEventListener('dragleave', handleDragLeave);
                dz.addEventListener('drop', handleDrop);
                dz.addEventListener('click', handleDropzoneClick);
            });
        }, 50);
    }

    // Drag-Drop Handler Functions
    function handleDragStart(e) {
        e.dataTransfer.setData('text/plain', this.getAttribute('data-name-id'));
        this.classList.add('dragging');
    }

    function handleDragEnd() {
        this.classList.remove('dragging');
    }

    function handleDragOver(e) {
        e.preventDefault();
        if (!this.classList.contains('matched')) {
            this.classList.add('drag-over');
        }
    }

    function handleDragLeave() {
        this.classList.remove('drag-over');
    }

    function handleDrop(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        
        if (this.classList.contains('matched')) return;

        const nameId = e.dataTransfer.getData('text/plain');
        processMatch(nameId, this);
    }

    // Click-to-Select Handlers
    function handleBadgeClick() {
        if (this.classList.contains('placed')) return;

        // Clear previous selection
        const activeBadges = document.querySelectorAll('.name-badge');
        activeBadges.forEach(b => b.style.boxShadow = '');

        if (state.selectedNameBadge === this) {
            state.selectedNameBadge = null;
        } else {
            state.selectedNameBadge = this;
            this.style.boxShadow = '0 0 0 3px var(--primary)';
        }
    }

    function handleDropzoneClick() {
        if (this.classList.contains('matched')) return;
        if (!state.selectedNameBadge) return;

        const nameId = state.selectedNameBadge.getAttribute('data-name-id');
        processMatch(nameId, this);
        
        // Reset selection
        if (state.selectedNameBadge) {
            state.selectedNameBadge.style.boxShadow = '';
            state.selectedNameBadge = null;
        }
    }

    // Process Match Logic
    function processMatch(nameId, dropzoneElement) {
        const correctId = dropzoneElement.getAttribute('data-character');

        if (nameId === correctId) {
            // Correct Match!
            const badge = document.getElementById(`badge-${nameId}`);
            const charCard = document.getElementById(`card-${correctId}`);

            // Update dropzone styling & append badge representation
            dropzoneElement.classList.add('matched');
            dropzoneElement.innerHTML = `<span class="name-badge placed">${badge.textContent}</span>`;
            
            // Mark card matched
            charCard.classList.add('matched');
            charCard.classList.add('success-flash');
            setTimeout(() => {
                charCard.classList.remove('success-flash');
            }, 1000);

            // Hide badge in bank
            badge.style.display = 'none';

            state.matchedCount++;
            checkCompletion();
        } else {
            // Incorrect Match - brief visual indicator
            dropzoneElement.style.borderColor = 'var(--danger)';
            dropzoneElement.style.backgroundColor = 'var(--danger-light)';
            dropzoneElement.textContent = 'Try again!';
            setTimeout(() => {
                if (!dropzoneElement.classList.contains('matched')) {
                    dropzoneElement.style.borderColor = '';
                    dropzoneElement.style.backgroundColor = '';
                    dropzoneElement.textContent = 'Drop name here';
                }
            }, 1000);
        }
    }

    function checkCompletion() {
        if (state.matchedCount === characters.length) {
            // Display Congratulatory Overlay inside Board
            setTimeout(() => {
                const overlay = document.createElement('div');
                overlay.className = 'congrats-overlay';
                overlay.style.cssText = `
                    grid-column: 1 / -1;
                    background: linear-gradient(135deg, var(--success-light), #ffffff);
                    border: 2px solid var(--success);
                    border-radius: var(--radius-lg);
                    padding: 32px;
                    text-align: center;
                    box-shadow: var(--shadow-lg);
                    animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
                `;
                overlay.innerHTML = `
                    <h3 style="font-size: 1.8rem; color: var(--success); font-weight: 800; margin-bottom: 8px;">🎉 Perfect Matching!</h3>
                    <p style="font-size: 1.05rem; color: var(--text-secondary); margin-bottom: 16px;">You matched all six friends correctly!</p>
                    <button id="congrats-reset-btn" class="btn btn-primary" style="max-width: 200px; margin: 0 auto;">Play Again</button>
                `;
                charactersGrid.appendChild(overlay);

                document.getElementById('congrats-reset-btn').addEventListener('click', () => {
                    initExercise();
                });
            }, 600);
        }
    }

    // Helper: Shuffle Array (Fisher-Yates)
    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    resetExerciseBtn.addEventListener('click', initExercise);

    // --- 4. Teacher Dialogue Demo Simulator ---
    function startDialogueDemo() {
        if (state.isDemoRunning) return;
        state.isDemoRunning = true;
        startDemoBtn.disabled = true;
        startDemoBtn.textContent = 'Demo Running...';

        // Clear dialogue box first
        dialogueBox.innerHTML = '';

        const name = state.student.name;
        const age = state.student.age;

        // Dialogue Script
        const script = [
            { sender: 'teacher', text: "Hello! What's your name?" },
            { sender: 'student', text: `Hello! My name is ${name}.` },
            { sender: 'teacher', text: `How old are you, ${name}?` },
            { sender: 'student', text: `I'm ${age} years old.` },
            { sender: 'teacher', text: `It is nice to meet you, ${name}!` },
            { sender: 'student', text: "Nice to meet you too!" }
        ];

        let scriptIndex = 0;

        function runStep() {
            if (scriptIndex >= script.length) {
                // Done!
                state.isDemoRunning = false;
                startDemoBtn.disabled = false;
                startDemoBtn.textContent = 'Restart Dialogue Demo';
                return;
            }

            const line = script[scriptIndex];
            
            // Show Typing Bubble
            const typingBubble = createTypingBubble(line.sender);
            dialogueBox.appendChild(typingBubble);
            scrollDialogueBox();

            // Simulate typing duration, then display actual message
            const timeoutId = setTimeout(() => {
                typingBubble.remove();
                
                const bubble = createMessageBubble(line.sender, line.text);
                dialogueBox.appendChild(bubble);
                scrollDialogueBox();

                scriptIndex++;
                // Wait 1.5 seconds after message is shown to start typing next line
                const nextStepTimeout = setTimeout(runStep, 1500);
                state.demoIntervals.push(nextStepTimeout);
            }, 1200);

            state.demoIntervals.push(timeoutId);
        }

        // Trigger first step
        runStep();
    }

    function createTypingBubble(sender) {
        const bubbleWrap = document.createElement('div');
        bubbleWrap.className = `chat-bubble-wrap ${sender}`;
        
        const avatarStr = sender === 'teacher' ? 'T' : state.student.name.charAt(0).toUpperCase();
        
        bubbleWrap.innerHTML = `
            <div class="chat-avatar ${sender}">${avatarStr}</div>
            <div class="chat-content">
                <div class="chat-speaker">${sender === 'teacher' ? 'Teacher' : state.student.name}</div>
                <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `;
        return bubbleWrap;
    }

    function createMessageBubble(sender, text) {
        const bubbleWrap = document.createElement('div');
        bubbleWrap.className = `chat-bubble-wrap ${sender}`;
        
        const avatarStr = sender === 'teacher' ? 'T' : state.student.name.charAt(0).toUpperCase();
        
        bubbleWrap.innerHTML = `
            <div class="chat-avatar ${sender}">${avatarStr}</div>
            <div class="chat-content">
                <div class="chat-speaker">${sender === 'teacher' ? 'Teacher' : state.student.name}</div>
                <div class="chat-text">${text}</div>
            </div>
        `;
        return bubbleWrap;
    }

    function scrollDialogueBox() {
        dialogueBox.scrollTop = dialogueBox.scrollHeight;
    }

    function clearDemo() {
        // Clear all timers
        state.demoIntervals.forEach(clearTimeout);
        state.demoIntervals = [];
        
        state.isDemoRunning = false;
        startDemoBtn.disabled = false;
        startDemoBtn.textContent = 'Start Dialogue Demo';
        
        dialogueBox.innerHTML = `
            <div class="empty-state">
                <p>Click "Start Dialogue Demo" to begin the conversation presentation.</p>
            </div>
        `;
    }

    startDemoBtn.addEventListener('click', startDialogueDemo);
    clearDemoBtn.addEventListener('click', clearDemo);

    // --- Init App ---
    syncProfileData();
    initExercise();
});
