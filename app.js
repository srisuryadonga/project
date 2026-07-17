/* ==========================================================================
   STATE MANAGEMENT & CORE APP ENGINE
   ========================================================================== */

// Global state object representing resume structure
let resumeData = {
    personal: {
        fullname: "Alexander Mercer",
        title: "Lead Cloud Architect & Full-Stack Engineer",
        email: "alexander.mercer@dev.io",
        phone: "+1 (415) 882-9901",
        location: "Seattle, WA",
        website: "github.com/alexmercer",
        summary: "Forward-thinking Computer Science engineer with 5+ years of experience designing high-availability microservices, distributed ledger systems, and reactive user interfaces. Proven ability to optimize web performance, orchestrate cloud infrastructure, and build robust software models that scale."
    },
    education: [
        {
            degree: "M.S. in Computer Science & Engineering",
            org: "Stanford University",
            date: "2021 - 2023",
            desc: "Specialized in Distributed Systems and Artificial Intelligence. Thesis on low-latency state synchronization in HTML5 web environments."
        },
        {
            degree: "B.Tech in Computer Science",
            org: "IIT Bombay",
            date: "2017 - 2021",
            desc: "Graduated with Honors. Core coursework: Data Structures, Operating Systems, Compiler Design, Database Management Systems."
        }
    ],
    experience: [
        {
            role: "Senior Systems Engineer",
            org: "Nebula Cloud Solutions",
            date: "2024 - Present",
            desc: "Designed and engineered a custom event-driven message queue using Node.js and Redis, boosting throughput by 42%.\nLed a team of 4 developers to build a serverless dashboard, reducing monthly AWS operational costs by $12k.\nEstablished automated CI/CD pipelines reducing deployment failure rates by 30%."
        },
        {
            role: "Software Development Engineer",
            org: "Apex Logic Systems",
            date: "2021 - 2023",
            desc: "Developed high-concurrency RESTful APIs in Go, handling 15,000+ requests per second.\nRefactored legacy single-page application into modular ES6 modules, improving Lighthouse performance score from 58 to 96.\nIntegrated secure JWT-based OAuth2 authentication layers across 8 microservices."
        }
    ],
    projects: [
        {
            title: "Graviton: Web 2D Physics Canvas Engine",
            org: "GitHub Open Source",
            date: "2024",
            desc: "Built a customized web canvas physics simulator supporting rigid body collisions, gravity customization, and mouse constraints.\nDeveloped a headless DOM tracking utility enabling CSS-driven layout translation based on raw mechanical coordinates."
        },
        {
            title: "HyperLedger Distributed Database",
            org: "B.Tech Final Year Capstone",
            date: "2021",
            desc: "Researched and built a lightweight blockchain ledger in Go using Raft consensus protocol.\nAchieved sub-50ms finality times and validated state replication correctness under network partition scenarios."
        }
    ],
    skills: [
        "JavaScript (ES6+)", "TypeScript", "Node.js", "Go", "Python", "Docker", "Kubernetes", "AWS (EC2, Lambda)", "Redis", "Matter.js", "HTML5/CSS3", "REST APIs", "CI/CD", "Git"
    ]
};

// State update hooks (registered by physics engine to restart physics or adapt bounds if needed)
let onStateUpdateCallbacks = [];

function registerStateUpdateCallback(cb) {
    onStateUpdateCallbacks.push(cb);
}

function notifyStateUpdate() {
    onStateUpdateCallbacks.forEach(cb => cb());
}

/* ==========================================================================
   INITIALIZATION & EVENT LISTENERS
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // Load local storage theme if exists
    const cachedTheme = localStorage.getItem("quantum-theme");
    if (cachedTheme) {
        document.body.className = cachedTheme;
        updateThemeIcon(cachedTheme === "dark-theme");
    }

    // Populate UI inputs from state
    syncStateToInputs();
    renderResume();

    // Setup interactive events
    setupTabs();
    setupInputBindings();
    setupRepeaterControls();
    setupSkillControls();
    setupSystemControls();
    setupJSONEditor();
});

/* ==========================================================================
   THEME & SYSTEM CONTROLS
   ========================================================================== */

function setupSystemControls() {
    const btnTheme = document.getElementById("btn-theme");
    const btnExport = document.getElementById("btn-export");

    btnTheme.addEventListener("click", () => {
        const isDark = document.body.classList.toggle("dark-theme");
        document.body.classList.toggle("light-theme", !isDark);
        const activeTheme = isDark ? "dark-theme" : "light-theme";
        
        localStorage.setItem("quantum-theme", activeTheme);
        updateThemeIcon(isDark);

        // Notify physics that environment changed (colors adjust etc)
        notifyStateUpdate();
    });

    btnExport.addEventListener("click", () => {
        // If physics mode is active, first trigger snap back
        if (window.physicsEngine && window.physicsEngine.isActive()) {
            alert("Please snap elements back to layout before exporting to PDF.");
            return;
        }
        
        // Native window print triggers CSS @media print overrides
        window.print();
    });

    // Layout and Font selection listeners mapping to document template
    const fontSelect = document.getElementById("template-font-select");
    const layoutSelect = document.getElementById("template-layout-select");
    const resumePaper = document.getElementById("resume-paper");

    function updatePaperClasses() {
        const fontClass = fontSelect.value;
        const layoutClass = layoutSelect.value;
        resumePaper.className = `resume-paper ${fontClass} ${layoutClass}`;
        notifyStateUpdate(); // In case bounds shift due to template change
    }

    fontSelect.addEventListener("change", updatePaperClasses);
    layoutSelect.addEventListener("change", updatePaperClasses);
}

function updateThemeIcon(isDark) {
    const themeIcon = document.querySelector("#btn-theme i");
    if (isDark) {
        themeIcon.className = "fa-solid fa-sun";
    } else {
        themeIcon.className = "fa-solid fa-moon";
    }
}

/* ==========================================================================
   TAB NAVIGATION SYSTEM
   ========================================================================== */

function setupTabs() {
    const tabs = document.querySelectorAll(".tab-btn");
    const tabContents = document.querySelectorAll(".tab-content");

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            tabs.forEach(t => t.classList.remove("active"));
            tabContents.forEach(tc => tc.classList.remove("active"));

            tab.classList.add("active");
            const targetTab = tab.getAttribute("data-tab");
            document.getElementById(`tab-${targetTab}`).classList.add("active");

            // If switching to JSON, populate editor
            if (targetTab === "json") {
                const textarea = document.getElementById("json-editor-textarea");
                textarea.value = JSON.stringify(resumeData, null, 4);
                document.getElementById("json-error").classList.add("hidden");
            }
        });
    });
}

/* ==========================================================================
   BIDIRECTIONAL DATA SYNCHRONIZATION
   ========================================================================== */

// Auto sync core inputs
function setupInputBindings() {
    const bindings = [
        { id: "input-fullname", path: "personal.fullname" },
        { id: "input-title", path: "personal.title" },
        { id: "input-email", path: "personal.email" },
        { id: "input-phone", path: "personal.phone" },
        { id: "input-location", path: "personal.location" },
        { id: "input-website", path: "personal.website" },
        { id: "input-summary", path: "personal.summary" }
    ];

    bindings.forEach(binding => {
        const input = document.getElementById(binding.id);
        input.addEventListener("input", (e) => {
            setNestedValue(resumeData, binding.path, e.target.value);
            renderResume();
        });
    });
}

// Utility to set nested values (e.g. "personal.fullname")
function setNestedValue(obj, path, value) {
    const keys = path.split(".");
    let current = obj;
    for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
}

// Sync current data model state back to inputs
function syncStateToInputs() {
    document.getElementById("input-fullname").value = resumeData.personal.fullname || "";
    document.getElementById("input-title").value = resumeData.personal.title || "";
    document.getElementById("input-email").value = resumeData.personal.email || "";
    document.getElementById("input-phone").value = resumeData.personal.phone || "";
    document.getElementById("input-location").value = resumeData.personal.location || "";
    document.getElementById("input-website").value = resumeData.personal.website || "";
    document.getElementById("input-summary").value = resumeData.personal.summary || "";

    // Sync complex lists
    renderFormRepeater("education", "education-list");
    renderFormRepeater("experience", "experience-list");
    renderFormRepeater("projects", "project-list");
    
    // Sync skills
    renderSkillBadgesEditor();
}

/* ==========================================================================
   REPEATER COMPONENT MAKER (EDUCATION, EXP, PROJECTS)
   ========================================================================== */

function setupRepeaterControls() {
    document.getElementById("add-education").addEventListener("click", () => {
        resumeData.education.push({ degree: "New Degree", org: "Institution", date: "Year", desc: "" });
        renderFormRepeater("education", "education-list");
        renderResume();
    });

    document.getElementById("add-experience").addEventListener("click", () => {
        resumeData.experience.push({ role: "New Position", org: "Company", date: "Date Range", desc: "" });
        renderFormRepeater("experience", "experience-list");
        renderResume();
    });

    document.getElementById("add-project").addEventListener("click", () => {
        resumeData.projects.push({ title: "New Project", org: "Organization", date: "Date/Year", desc: "" });
        renderFormRepeater("projects", "project-list");
        renderResume();
    });
}

function renderFormRepeater(type, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";
    
    const items = resumeData[type] || [];

    items.forEach((item, index) => {
        const card = document.createElement("div");
        card.className = "repeater-card";

        const degreeOrTitleLabel = type === "education" ? "Degree/Program" : (type === "experience" ? "Role/Position" : "Project Title");
        const orgLabel = type === "education" ? "Institution/University" : (type === "experience" ? "Company/Organization" : "Context/Sponsor");

        card.innerHTML = `
            <div class="repeater-card-header">
                <span class="repeater-card-title">${degreeOrTitleLabel} #${index + 1}</span>
                <button class="btn-danger-outline" onclick="deleteRepeaterItem('${type}', ${index})">
                    <i class="fa-solid fa-trash"></i> Delete
                </button>
            </div>
            <div class="form-group">
                <label>${degreeOrTitleLabel}</label>
                <input type="text" value="${escapeHtml(item.degree || item.role || item.title || '')}" oninput="updateRepeaterItem('${type}', ${index}, '${type === 'education' ? 'degree' : (type === 'experience' ? 'role' : 'title')}', this.value)">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>${orgLabel}</label>
                    <input type="text" value="${escapeHtml(item.org || '')}" oninput="updateRepeaterItem('${type}', ${index}, 'org', this.value)">
                </div>
                <div class="form-group">
                    <label>Timeline / Date</label>
                    <input type="text" value="${escapeHtml(item.date || '')}" oninput="updateRepeaterItem('${type}', ${index}, 'date', this.value)">
                </div>
            </div>
            <div class="form-group">
                <label>Description / Bullet Points</label>
                <textarea rows="3" oninput="updateRepeaterItem('${type}', ${index}, 'desc', this.value)">${escapeHtml(item.desc || '')}</textarea>
            </div>
        `;
        container.appendChild(card);
    });
}

// Global functions for inline DOM event triggers
window.updateRepeaterItem = (type, index, field, val) => {
    if (resumeData[type] && resumeData[type][index]) {
        resumeData[type][index][field] = val;
        renderResume();
    }
};

window.deleteRepeaterItem = (type, index) => {
    if (resumeData[type]) {
        resumeData[type].splice(index, 1);
        renderFormRepeater(type, type === "education" ? "education-list" : (type === "experience" ? "experience-list" : "project-list"));
        renderResume();
    }
};

/* ==========================================================================
   SKILLS & BADGES CONTROLLERS
   ========================================================================== */

function setupSkillControls() {
    const input = document.getElementById("skill-input");
    const btn = document.getElementById("add-skill-btn");

    const addSkill = () => {
        const text = input.value.trim();
        if (text) {
            // Split by comma in case user inputs multiple
            const tokens = text.split(",").map(t => t.trim()).filter(Boolean);
            tokens.forEach(tok => {
                if (!resumeData.skills.includes(tok)) {
                    resumeData.skills.push(tok);
                }
            });
            input.value = "";
            renderSkillBadgesEditor();
            renderResume();
        }
    };

    btn.addEventListener("click", addSkill);
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            addSkill();
        }
    });
}

function renderSkillBadgesEditor() {
    const container = document.getElementById("skills-badges-container");
    container.innerHTML = "";
    
    resumeData.skills.forEach((skill, index) => {
        const badge = document.createElement("span");
        badge.className = "skill-badge";
        badge.innerHTML = `
            ${escapeHtml(skill)}
            <i class="fa-solid fa-circle-xmark" onclick="removeSkill(${index})" title="Remove skill"></i>
        `;
        container.appendChild(badge);
    });
}

window.removeSkill = (index) => {
    resumeData.skills.splice(index, 1);
    renderSkillBadgesEditor();
    renderResume();
};

/* ==========================================================================
   RAW JSON EDITOR MECHANISM
   ========================================================================== */

function setupJSONEditor() {
    const formatBtn = document.getElementById("btn-format-json");
    const applyBtn = document.getElementById("btn-apply-json");
    const textarea = document.getElementById("json-editor-textarea");
    const errorBox = document.getElementById("json-error");

    formatBtn.addEventListener("click", () => {
        try {
            const parsed = JSON.parse(textarea.value);
            textarea.value = JSON.stringify(parsed, null, 4);
            errorBox.classList.add("hidden");
        } catch (err) {
            errorBox.textContent = `JSON Error: ${err.message}`;
            errorBox.classList.remove("hidden");
        }
    });

    applyBtn.addEventListener("click", () => {
        try {
            const parsed = JSON.parse(textarea.value);
            // Validate structures slightly to avoid application breakages
            if (!parsed.personal || !Array.isArray(parsed.skills)) {
                throw new Error("Missing structural elements. Root needs 'personal' object and 'skills' array.");
            }
            resumeData = parsed;
            
            // Sync UI back and compile resume
            syncStateToInputs();
            renderResume();
            
            errorBox.classList.add("hidden");
            alert("JSON successfully compiled and synchronized!");
        } catch (err) {
            errorBox.textContent = `Compile Failure: ${err.message}`;
            errorBox.classList.remove("hidden");
        }
    });
}

/* ==========================================================================
   RESUME TEMPLATE COMPILER & RENDERER
   ========================================================================== */

function renderResume() {
    // 1. Render Personal Info
    document.getElementById("res-fullname").textContent = resumeData.personal.fullname || "Add Name";
    document.getElementById("res-title").textContent = resumeData.personal.title || "Add Professional Title";
    document.getElementById("res-summary").textContent = resumeData.personal.summary || "Summary goes here...";

    // Render Contact Info Bar
    const contactBar = document.getElementById("res-contact-info");
    contactBar.innerHTML = "";
    
    const p = resumeData.personal;
    if (p.email) contactBar.innerHTML += `<span><i class="fa-solid fa-envelope"></i> ${escapeHtml(p.email)}</span>`;
    if (p.phone) contactBar.innerHTML += `<span><i class="fa-solid fa-phone"></i> ${escapeHtml(p.phone)}</span>`;
    if (p.location) contactBar.innerHTML += `<span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(p.location)}</span>`;
    if (p.website) contactBar.innerHTML += `<span><i class="fa-solid fa-globe"></i> ${escapeHtml(p.website)}</span>`;

    // 2. Render Skills List
    const skillsList = document.getElementById("res-skills-list");
    skillsList.innerHTML = "";
    if (resumeData.skills.length === 0) {
        skillsList.innerHTML = `<span class="res-skill-badge">No skills added</span>`;
    } else {
        resumeData.skills.forEach(skill => {
            const span = document.createElement("span");
            span.className = "res-skill-badge";
            span.textContent = skill;
            skillsList.appendChild(span);
        });
    }

    // 3. Render Experience
    const expList = document.getElementById("res-experience-list");
    expList.innerHTML = "";
    if (resumeData.experience.length === 0) {
        expList.innerHTML = `<p style="font-size:12px;color:#777;">No experience entries provided</p>`;
    } else {
        resumeData.experience.forEach(item => {
            const div = document.createElement("div");
            div.className = "res-item";
            div.innerHTML = `
                <div class="res-item-row">
                    <span class="res-item-title">${escapeHtml(item.role)}</span>
                    <span class="res-item-date">${escapeHtml(item.date)}</span>
                </div>
                <div class="res-item-row">
                    <span class="res-item-org">${escapeHtml(item.org)}</span>
                </div>
                <div class="res-item-desc">${formatBulletPoints(item.desc)}</div>
            `;
            expList.appendChild(div);
        });
    }

    // 4. Render Projects
    const projList = document.getElementById("res-projects-list");
    projList.innerHTML = "";
    if (resumeData.projects.length === 0) {
        projList.innerHTML = `<p style="font-size:12px;color:#777;">No project entries provided</p>`;
    } else {
        resumeData.projects.forEach(item => {
            const div = document.createElement("div");
            div.className = "res-item";
            div.innerHTML = `
                <div class="res-item-row">
                    <span class="res-item-title">${escapeHtml(item.title)}</span>
                    <span class="res-item-date">${escapeHtml(item.date)}</span>
                </div>
                <div class="res-item-row">
                    <span class="res-item-org">${escapeHtml(item.org)}</span>
                </div>
                <div class="res-item-desc">${formatBulletPoints(item.desc)}</div>
            `;
            projList.appendChild(div);
        });
    }

    // 5. Render Education
    const eduList = document.getElementById("res-education-list");
    eduList.innerHTML = "";
    if (resumeData.education.length === 0) {
        eduList.innerHTML = `<p style="font-size:12px;color:#777;">No education entries provided</p>`;
    } else {
        resumeData.education.forEach(item => {
            const div = document.createElement("div");
            div.className = "res-item";
            div.innerHTML = `
                <div class="res-item-row">
                    <span class="res-item-title">${escapeHtml(item.degree)}</span>
                    <span class="res-item-date">${escapeHtml(item.date)}</span>
                </div>
                <div class="res-item-row">
                    <span class="res-item-org">${escapeHtml(item.org)}</span>
                </div>
                ${item.desc ? `<div class="res-item-desc">${formatBulletPoints(item.desc)}</div>` : ''}
            `;
            eduList.appendChild(div);
        });
    }

    // Calculate and update the ATS dynamic score and checklist
    updateAtsScoreVisuals();

    // Signal state update to any listening module (e.g. physics rebuild layout)
    notifyStateUpdate();
}

/* ==========================================================================
   STRING HELPERS & PARSERS
   ========================================================================== */

function escapeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Convert newlines in description boxes to clean HTML paragraphs/bullet lists
function formatBulletPoints(desc) {
    if (!desc) return "";
    const lines = desc.split("\n").map(l => l.trim()).filter(Boolean);
    
    // Check if lines are starting with hyphens, bullets or are separate thoughts
    const isBulletList = lines.some(line => line.startsWith("-") || line.startsWith("*") || line.startsWith("•"));
    
    if (isBulletList) {
        let html = "<ul>";
        lines.forEach(line => {
            const content = line.replace(/^[\-\*•]\s*/, "");
            html += `<li>${escapeHtml(content)}</li>`;
        });
        html += "</ul>";
        return html;
    } else {
        // Fallback plain paragraph breaks
        return lines.map(line => `<p>${escapeHtml(line)}</p>`).join("");
    }
}

/* ==========================================================================
   ATS SCORE EVALUATION MODULE
   ========================================================================== */

function calculateAtsScore() {
    let score = 0;
    const suggestions = [];

    // 1. Contact Details Check (Max 20 pts)
    let contactPts = 0;
    const p = resumeData.personal;
    if (p.fullname && p.fullname.trim() !== "Alexander Mercer" && p.fullname.trim() !== "Add Name" && p.fullname.trim() !== "") {
        contactPts += 4;
    } else {
        suggestions.push({ type: "warning", text: "Add your full name to make the resume professional." });
    }
    if (p.title && p.title.trim() !== "Lead Cloud Architect & Full-Stack Engineer" && p.title.trim() !== "Add Professional Title" && p.title.trim() !== "") {
        contactPts += 4;
    } else {
        suggestions.push({ type: "warning", text: "Provide a specific professional job title (e.g., 'Lead Cloud Architect')." });
    }
    if (p.email && p.email.includes("@")) {
        contactPts += 4;
    } else {
        suggestions.push({ type: "danger", text: "Add a valid email address so recruiters can contact you." });
    }
    if (p.phone && p.phone.trim().length > 5) {
        contactPts += 4;
    } else {
        suggestions.push({ type: "warning", text: "Add a contact phone number." });
    }
    if (p.location && p.location.trim().length > 3) {
        contactPts += 4;
    } else {
        suggestions.push({ type: "info", text: "Add your location (City, State/Country)." });
    }
    score += contactPts;

    // 2. Summary Check (Max 20 pts)
    let summaryPts = 0;
    if (p.summary && p.summary.trim().length > 30) {
        summaryPts += 10;
        // Check for action verbs or strong keywords
        const strongWords = ["lead", "experience", "design", "develop", "architect", "scale", "optimize", "reduce", "increase", "build", "manage", "team", "growth", "successful", "orchestrate", "modernize"];
        const summaryTextLower = p.summary.toLowerCase();
        let wordCount = 0;
        strongWords.forEach(word => {
            if (summaryTextLower.includes(word)) wordCount++;
        });
        const wordBonus = Math.min(10, wordCount * 2);
        summaryPts += wordBonus;
        if (wordCount < 3) {
            suggestions.push({ type: "info", text: "Incorporate stronger keywords (e.g., 'optimize', 'scale', 'lead') in your summary." });
        }
    } else {
        suggestions.push({ type: "danger", text: "Add a professional summary describing your core value." });
    }
    score += summaryPts;

    // 3. Work Experience Details (Max 25 pts)
    let expPts = 0;
    const exp = resumeData.experience || [];
    if (exp.length > 0) {
        expPts += 10; // has experience
        if (exp.length >= 2) expPts += 5; // multiple positions show growth
        
        // Check bullet point verbs
        let hasActionVerbs = false;
        const actionVerbs = ["designed", "engineered", "led", "developed", "built", "implemented", "reduced", "optimized", "orchestrated", "refactored", "integrated", "boosted", "created", "managed"];
        let totalDescLength = 0;
        exp.forEach(item => {
            totalDescLength += (item.desc || "").length;
            const descLower = (item.desc || "").toLowerCase();
            actionVerbs.forEach(verb => {
                if (descLower.includes(verb)) hasActionVerbs = true;
            });
        });

        if (totalDescLength > 120) {
            expPts += 5;
        } else {
            suggestions.push({ type: "warning", text: "Describe your job responsibilities in more detail." });
        }

        if (hasActionVerbs) {
            expPts += 5;
        } else {
            suggestions.push({ type: "warning", text: "Start your job bullet points with strong action verbs (e.g., 'Engineered', 'Optimized')." });
        }
    } else {
        suggestions.push({ type: "danger", text: "Add at least one professional work experience entry." });
    }
    score += expPts;

    // 4. Projects (Max 15 pts)
    let projPts = 0;
    const projs = resumeData.projects || [];
    if (projs.length > 0) {
        projPts += 10;
        if (projs.length >= 2) projPts += 5;
    } else {
        suggestions.push({ type: "info", text: "Add key projects to demonstrate hands-on experience." });
    }
    score += projPts;

    // 5. Skills (Max 15 pts)
    let skillPts = 0;
    const skills = resumeData.skills || [];
    if (skills.length > 0) {
        skillPts += Math.min(15, skills.length * 1.5); // 1.5 pts per skill up to 10 skills
        if (skills.length < 6) {
            suggestions.push({ type: "info", text: "Add more skills (at least 6-8) to cover ATS keywords." });
        }
    } else {
        suggestions.push({ type: "danger", text: "Add technical or professional skills to your profile." });
    }
    score += Math.round(skillPts);

    // 6. Formatting & Clean fonts (Max 5 pts)
    const fontSelect = document.getElementById("template-font-select");
    let formatPts = 5;
    if (fontSelect) {
        if (fontSelect.value === "font-monospace") {
            formatPts -= 2;
            suggestions.push({ type: "warning", text: "Courier / Monospace fonts are clean, but Helvetica/Arial are preferred by ATS scanners." });
        }
    }
    score += formatPts;

    score = Math.max(0, Math.min(100, score));

    return { score, suggestions };
}

function updateAtsScoreVisuals() {
    const { score, suggestions } = calculateAtsScore();
    
    // Update numerical value
    const scoreValEl = document.getElementById("ats-score-val");
    if (scoreValEl) scoreValEl.textContent = score;

    // Update progress ring SVG
    const progressEl = document.getElementById("ats-progress");
    if (progressEl) {
        // Dasharray represents fill. Stroke dasharray total is 100
        progressEl.setAttribute("stroke-dasharray", `${score}, 100`);
        
        // Remove existing class ratings
        progressEl.classList.remove("ats-score-poor", "ats-score-fair", "ats-score-good", "ats-score-strong");
        
        // Add new rating class
        if (score < 40) progressEl.classList.add("ats-score-poor");
        else if (score < 70) progressEl.classList.add("ats-score-fair");
        else if (score < 90) progressEl.classList.add("ats-score-good");
        else progressEl.classList.add("ats-score-strong");
    }

    // Update drop-down progress bar
    const progressBar = document.getElementById("ats-progress-bar");
    if (progressBar) {
        progressBar.style.width = `${score}%`;
        progressBar.classList.remove("ats-progress-poor", "ats-progress-fair", "ats-progress-good", "ats-progress-strong");
        
        if (score < 40) progressBar.classList.add("ats-progress-poor");
        else if (score < 70) progressBar.classList.add("ats-progress-fair");
        else if (score < 90) progressBar.classList.add("ats-progress-good");
        else progressBar.classList.add("ats-progress-strong");
    }

    // Update rating label
    const ratingEl = document.getElementById("ats-rating");
    if (ratingEl) {
        ratingEl.classList.remove("ats-rating-poor", "ats-rating-fair", "ats-rating-good", "ats-rating-strong");
        if (score < 40) {
            ratingEl.textContent = "Weak";
            ratingEl.classList.add("ats-rating-poor");
        } else if (score < 70) {
            ratingEl.textContent = "Fair";
            ratingEl.classList.add("ats-rating-fair");
        } else if (score < 90) {
            ratingEl.textContent = "Good";
            ratingEl.classList.add("ats-rating-good");
        } else {
            ratingEl.textContent = "Strong";
            ratingEl.classList.add("ats-rating-strong");
        }
    }

    // Update suggestion bullets inside header dropdown
    const suggestionsList = document.getElementById("ats-suggestions-list");
    if (suggestionsList) {
        suggestionsList.innerHTML = "";
        
        if (suggestions.length === 0) {
            const li = document.createElement("li");
            li.className = "ats-suggest-success";
            li.innerHTML = `<i class="fa-solid fa-circle-check"></i> Perfect! Your resume is fully optimized for ATS scanners. Ready to export.`;
            suggestionsList.appendChild(li);
        } else {
            suggestions.forEach(item => {
                const li = document.createElement("li");
                li.className = `ats-suggest-${item.type}`;
                let iconClass = "fa-circle-info";
                if (item.type === "danger") iconClass = "fa-circle-xmark";
                else if (item.type === "warning") iconClass = "fa-triangle-exclamation";
                else if (item.type === "success") iconClass = "fa-circle-check";
                
                li.innerHTML = `<i class="fa-solid ${iconClass}"></i> ${escapeHtml(item.text)}`;
                suggestionsList.appendChild(li);
            });
        }
    }

    // Update suggestions inside sidebar panel tips
    const sidebarTipsEl = document.getElementById("sidebar-ats-tips");
    if (sidebarTipsEl) {
        sidebarTipsEl.innerHTML = "";
        
        if (suggestions.length === 0) {
            const li = document.createElement("li");
            li.className = "tip-success";
            li.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>Perfect! Your resume matches all essential ATS requirements.</span>`;
            sidebarTipsEl.appendChild(li);
        } else {
            suggestions.forEach(item => {
                const li = document.createElement("li");
                li.className = `tip-${item.type}`;
                let iconClass = "fa-circle-info";
                if (item.type === "danger") iconClass = "fa-circle-xmark";
                else if (item.type === "warning") iconClass = "fa-triangle-exclamation";
                else if (item.type === "success") iconClass = "fa-circle-check";
                
                li.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${escapeHtml(item.text)}</span>`;
                sidebarTipsEl.appendChild(li);
            });
        }
    }
}
