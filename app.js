// JavaScript for Teacher Lewis ESL Portfolio

document.addEventListener("DOMContentLoaded", () => {
    // Current Active States
    let currentMode = 'kids';
    let currentLang = 'en';

    // 1. Theme and View Switching Elements
    const btnKids = document.getElementById("btn-kids");
    const btnAdults = document.getElementById("btn-adults");
    const switchIndicator = document.getElementById("switch-indicator");
    const viewKids = document.getElementById("view-kids");
    const viewAdults = document.getElementById("view-adults");
    const body = document.body;
    
    // Dynamic Hero Content Elements
    const heroTitle = document.getElementById("hero-title");
    const heroSubtitle = document.getElementById("hero-subtitle");

    // Bilingual Hero Dictionary
    const heroContent = {
        en: {
            kids: {
                title: 'Fun, Active & <br><span class="highlight">Effective English</span> Lessons',
                subtitle: 'Helping young learners speak English with confidence! Learn standard British pronunciation through interactive games, natural phonics, and engaging conversations with a native Oxford teacher.'
            },
            adults: {
                title: 'Goal-Driven & <br><span class="highlight">Fluent English</span> Coaching',
                subtitle: 'Empowering professionals, expat students, and travelers with standard British English. Accent coaching, business communication, and speech training from a native Oxford speaker.'
            }
        },
        th: {
            kids: {
                title: 'บทเรียนภาษาอังกฤษที่<br><span class="highlight">สนุก มีชีวิตชีวา และได้ผลจริง</span>',
                subtitle: 'ช่วยให้เด็กๆ พูดภาษาอังกฤษได้อย่างมั่นใจ! เรียนรู้การออกเสียงสำเนียงบริติชมาตรฐาน ผ่านเกมโต้ตอบ โฟนิกส์ธรรมชาติ และการสนทนากับครูเจ้าของภาษาจากออกซฟอร์ด'
            },
            adults: {
                title: 'การโค้ชภาษาอังกฤษ<br><span class="highlight">เพื่อความสำเร็จและการสนทนาคล่องแคล่ว</span>',
                subtitle: 'ช่วยให้คนทำงานและนักท่องเที่ยว พูดคุยด้วยสำเนียงอังกฤษมาตรฐาน ปรับปรุงรูปปาก การลากเชื่อมคำ และเพิ่มความมั่นใจจากครูเจ้าของภาษาชาวออกซฟอร์ดแท้'
            }
        }
    };


    // Helper: Update dynamic hero texts based on selected language and mode
    function updateHero() {
        const content = heroContent[currentLang][currentMode];
        if (heroTitle && heroSubtitle) {
            heroTitle.innerHTML = content.title;
            heroSubtitle.textContent = content.subtitle;
        }
    }

    // Switch to Kids View
    function switchToKids() {
        currentMode = 'kids';
        if (btnKids && btnAdults) {
            btnKids.classList.add("active");
            btnAdults.classList.remove("active");
        }
        
        // Slide indicator back to left
        if (switchIndicator) {
            switchIndicator.style.transform = "translateX(0%)";
            switchIndicator.style.backgroundColor = "var(--color-primary)";
        }
        
        // Update body class for styling override
        body.classList.remove("adults-theme");
        body.classList.add("kids-theme");
        
        // Swap visibility of lesson listings
        if (viewKids && viewAdults) {
            viewKids.classList.add("active");
            viewAdults.classList.remove("active");
        }

        updateHero();
        console.log("Switched to Kids Theme");
    }

    // Switch to Adults View
    function switchToAdults() {
        currentMode = 'adults';
        if (btnKids && btnAdults) {
            btnAdults.classList.add("active");
            btnKids.classList.remove("active");
        }
        
        // Slide indicator to right
        if (switchIndicator) {
            switchIndicator.style.transform = "translateX(100%)";
            switchIndicator.style.backgroundColor = "var(--color-secondary)";
        }
        
        // Update body class for styling override
        body.classList.remove("kids-theme");
        body.classList.add("adults-theme");
        
        // Swap visibility of lesson listings
        if (viewKids && viewAdults) {
            viewAdults.classList.add("active");
            viewKids.classList.remove("active");
        }

        updateHero();
        console.log("Switched to Adults Theme");
    }

    // Attach Click Event Listeners for Theme Switcher
    if (btnKids && btnAdults) {
        btnKids.addEventListener("click", switchToKids);
        btnAdults.addEventListener("click", switchToAdults);
    }

    // 2. Language Switcher Logic
    const langEnBtn = document.getElementById("lang-en-btn");
    const langThBtn = document.getElementById("lang-th-btn");
    const langEnBtnMob = document.getElementById("lang-en-btn-mob");
    const langThBtnMob = document.getElementById("lang-th-btn-mob");

    function setLanguage(lang) {
        currentLang = lang;
        if (lang === 'en') {
            body.classList.remove("lang-th");
            body.classList.add("lang-en");
            
            // Update Active Buttons (Desktop)
            if (langEnBtn && langThBtn) {
                langEnBtn.classList.add("active");
                langThBtn.classList.remove("active");
            }
            // Update Active Buttons (Mobile)
            if (langEnBtnMob && langThBtnMob) {
                langEnBtnMob.classList.add("active");
                langThBtnMob.classList.remove("active");
            }
        } else if (lang === 'th') {
            body.classList.remove("lang-en");
            body.classList.add("lang-th");
            
            // Update Active Buttons (Desktop)
            if (langEnBtn && langThBtn) {
                langThBtn.classList.add("active");
                langEnBtn.classList.remove("active");
            }
            // Update Active Buttons (Mobile)
            if (langEnBtnMob && langThBtnMob) {
                langThBtnMob.classList.add("active");
                langEnBtnMob.classList.remove("active");
            }
        }
        
        updateHero();
        console.log(`Language switched to: ${lang.toUpperCase()}`);
    }

    // Language switcher click listeners
    if (langEnBtn) langEnBtn.addEventListener("click", () => setLanguage('en'));
    if (langThBtn) langThBtn.addEventListener("click", () => setLanguage('th'));
    if (langEnBtnMob) langEnBtnMob.addEventListener("click", () => {
        setLanguage('en');
        // Auto close mobile drawer after selecting language
        closeMobileDrawer();
    });
    if (langThBtnMob) langThBtnMob.addEventListener("click", () => {
        setLanguage('th');
        // Auto close mobile drawer after selecting language
        closeMobileDrawer();
    });


    // 3. Mobile Navigation Drawer Toggle
    const mobileNavToggle = document.getElementById("mobileNavToggle");
    const mobileDrawer = document.getElementById("mobileDrawer");
    
    function closeMobileDrawer() {
        if (mobileDrawer && mobileNavToggle) {
            mobileDrawer.style.display = "none";
            mobileNavToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
        }
    }

    if (mobileNavToggle && mobileDrawer) {
        mobileNavToggle.addEventListener("click", () => {
            const isDrawerOpen = mobileDrawer.style.display === "flex";
            if (isDrawerOpen) {
                closeMobileDrawer();
            } else {
                mobileDrawer.style.display = "flex";
                mobileNavToggle.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            }
        });

        // Close drawer when a link is clicked
        const drawerLinks = mobileDrawer.querySelectorAll(".drawer-link");
        drawerLinks.forEach(link => {
            link.addEventListener("click", closeMobileDrawer);
        });
    }

    // 4. Scroll Navbar Styling
    const navbar = document.getElementById("navbar");
    window.addEventListener("scroll", () => {
        if (window.scrollY > 50) {
            if (navbar) {
                navbar.style.boxShadow = "0 4px 20px rgba(0,0,0,0.08)";
                navbar.style.padding = "10px 0";
            }
        } else {
            if (navbar) {
                navbar.style.boxShadow = "none";
                navbar.style.padding = "15px 0";
            }
        }
    });
});

// 5. Video Modal Popup Handlers (Global scope for inline HTML onclick triggers)
function openVideoModal(videoFilename) {
    const modal = document.getElementById("videoModal");
    const filenameSpan = document.getElementById("modal-video-filename");
    const filenameSpanTh = document.getElementById("modal-video-filename-th");
    
    if (modal) {
        if (filenameSpan) filenameSpan.textContent = videoFilename;
        if (filenameSpanTh) filenameSpanTh.textContent = videoFilename;
        modal.classList.add("active");
        document.body.style.overflow = "hidden"; // Disable scroll when modal is open
        console.log(`Opened video preview modal for ${videoFilename}`);
    }
}

function closeVideoModal() {
    const modal = document.getElementById("videoModal");
    if (modal) {
        modal.classList.remove("active");
        document.body.style.overflow = ""; // Re-enable scroll
        console.log("Closed video preview modal");
    }
}

// Close modal if clicking background outside content
window.addEventListener("click", (event) => {
    const modal = document.getElementById("videoModal");
    if (event.target === modal) {
        closeVideoModal();
    }
});
