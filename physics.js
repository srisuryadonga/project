/* ==========================================================================
   MATTER.JS PHYSICS COORDINATOR & INTERACTION SANDBOX
   ========================================================================== */

// Store physics references in window or module level
window.physicsEngine = {
    active: false,
    snapping: false,
    isActive: () => window.physicsEngine.active,
    isSnapping: () => window.physicsEngine.snapping,
    snapToLayout: null
};

(function() {
    // Matter.js Module aliases
    const { Engine, World, Bodies, Composite, Mouse, MouseConstraint, Events, Render } = Matter;

    let engine = null;
    let renderObj = null;
    let runnerId = null;
    let boundaries = [];
    let simulatedBodies = [];
    let mouseConstraint = null;
    let particles = [];

    // Web Audio Synthesizer module (SynthSFX)
    const SynthSFX = {
        ctx: null,
        muted: false,
        init() {
            if (this.ctx) return;
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        },
        playPop(volume = 0.5, pitch = 200, duration = 0.1) {
            this.init();
            if (!this.ctx || this.muted) return;
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + duration);
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        },
        playSnap() {
            this.init();
            if (!this.ctx || this.muted) return;
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(120, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(850, this.ctx.currentTime + 0.25);
            gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.25);
        }
    };

    function spawnParticles(x, y) {
        const count = 8 + Math.floor(Math.random() * 6);
        const isDark = document.body.classList.contains("dark-theme");
        const color = isDark ? "#06b6d4" : "#4f46e5";
        const colorSecondary = isDark ? "#818cf8" : "#0d9488";
        
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.2 + Math.random() * 3.0;
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 1.5 + Math.random() * 2.5,
                color: Math.random() > 0.4 ? color : colorSecondary,
                alpha: 1.0,
                decay: 0.015 + Math.random() * 0.02
            });
        }
    }
    
    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.alpha -= p.decay;
            if (p.alpha <= 0) {
                particles.splice(i, 1);
            }
        }
    }
    
    function drawParticles(ctx) {
        updateParticles();
        ctx.save();
        particles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, 2 * Math.PI);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.alpha;
            ctx.fill();
        });
        ctx.restore();
    }

    function playCollisionSound(pair) {
        const vA = pair.bodyA.velocity;
        const vB = pair.bodyB.velocity;
        const speed = Math.sqrt((vA.x - vB.x)**2 + (vA.y - vB.y)**2);
        
        if (speed > 0.4) {
            const vol = Math.min(0.35, speed * 0.05);
            const pitch = 140 + Math.random() * 120 + Math.min(250, speed * 15);
            const dur = 0.04 + Math.min(0.15, speed * 0.015);
            SynthSFX.playPop(vol, pitch, dur);
        }
    }

    function handleCollisions(event) {
        event.pairs.forEach(pair => {
            const contacts = pair.activeContacts || [];
            if (contacts.length > 0) {
                contacts.forEach(contact => {
                    if (contact.vertex) {
                        spawnParticles(contact.vertex.x, contact.vertex.y);
                    }
                });
            } else {
                spawnParticles(
                    (pair.bodyA.position.x + pair.bodyB.position.x) / 2,
                    (pair.bodyA.position.y + pair.bodyB.position.y) / 2
                );
            }
            playCollisionSound(pair);
        });
    }

    // DOM Elements
    const btnPhysics = document.getElementById("btn-physics");
    const btnSnap = document.getElementById("btn-snap");
    const btnSound = document.getElementById("btn-sound");
    const resumePaper = document.getElementById("resume-paper");
    const previewContainer = document.getElementById("resume-container-card");
    const editorSidebar = document.querySelector(".sidebar-editor");

    // Locked sidebar overlay element
    let sidebarLockOverlay = null;

    /* ==========================================================================
       EVENT LISTENERS
       ========================================================================== */

    btnPhysics.addEventListener("click", () => {
        if (!window.physicsEngine.active) {
            startPhysicsMode();
        } else {
            // Already active, snapping will stop it
            snapToLayout();
        }
    });

    btnSnap.addEventListener("click", () => {
        if (window.physicsEngine.active && !window.physicsEngine.snapping) {
            snapToLayout();
        }
    });

    // Sound button toggle
    if (btnSound) {
        btnSound.addEventListener("click", () => {
            SynthSFX.muted = !SynthSFX.muted;
            localStorage.setItem("quantum-sound-muted", SynthSFX.muted ? "true" : "false");
            updateSoundButtonVisuals();
        });

        // Initialize from local storage
        const cachedSoundMute = localStorage.getItem("quantum-sound-muted");
        if (cachedSoundMute === "true") {
            SynthSFX.muted = true;
            updateSoundButtonVisuals();
        }
    }

    function updateSoundButtonVisuals() {
        if (!btnSound) return;
        const icon = btnSound.querySelector("i");
        if (SynthSFX.muted) {
            btnSound.classList.add("muted");
            if (icon) icon.className = "fa-solid fa-volume-xmark";
            btnSound.setAttribute("title", "Unmute Sound FX");
        } else {
            btnSound.classList.remove("muted");
            if (icon) icon.className = "fa-solid fa-volume-high";
            btnSound.setAttribute("title", "Mute Sound FX");
        }
    }

    // Auto-pull/snap worksheet back when interacting with sidebar editor
    if (editorSidebar) {
        const triggerAutoSnap = () => {
            if (window.physicsEngine.active && !window.physicsEngine.snapping) {
                snapToLayout();
            }
        };
        editorSidebar.addEventListener("click", triggerAutoSnap);
        editorSidebar.addEventListener("focusin", triggerAutoSnap);
        editorSidebar.addEventListener("input", triggerAutoSnap);
    }

    // If inputs change while physics is active, snap back first to prevent inconsistency
    if (window.registerStateUpdateCallback) {
        window.registerStateUpdateCallback(() => {
            if (window.physicsEngine.active && !window.physicsEngine.snapping) {
                // Instantly snap to prevent mismatch
                instantSnapBack();
            }
        });
    }

    /* ==========================================================================
       START PHYSICS SIMULATION MODE
       ========================================================================== */

    function startPhysicsMode() {
        if (window.physicsEngine.active) return;
        window.physicsEngine.active = true;
        window.physicsEngine.snapping = false;

        // Toggle buttons state
        btnPhysics.innerHTML = '<i class="fa-solid fa-power-off"></i> Disable Physics';
        btnPhysics.className = "btn btn-danger";
        btnSnap.classList.remove("hidden");

        // Lock editor panels to prevent synchronization bugs during motion
        lockSidebar(true);

        // 1. Freeze paper dimensions so it doesn't collapse when elements become absolute
        const paperWidth = resumePaper.clientWidth;
        const paperHeight = resumePaper.scrollHeight;
        
        resumePaper.style.width = `${paperWidth}px`;
        resumePaper.style.height = `${paperHeight}px`;
        resumePaper.style.overflow = "hidden";
        
        previewContainer.classList.add("physics-active");

        // Create Matter.js Engine
        engine = Engine.create({
            gravity: { x: 0, y: 0 } // Weightless, space-like floating workspace
        });

        // 2. Measure & extract section boundaries
        const sections = resumePaper.querySelectorAll(".resume-section");
        const paperRect = resumePaper.getBoundingClientRect();

        simulatedBodies = [];

        sections.forEach((sec, idx) => {
            const rect = sec.getBoundingClientRect();
            
            // Calculate coordinates relative to parent paper sheet
            const width = rect.width;
            const height = rect.height;
            const left = rect.left - paperRect.left + resumePaper.scrollLeft;
            const top = rect.top - paperRect.top + resumePaper.scrollTop;

            // Target Home position for Snapdragon snap back logic
            const homeX = left + width / 2;
            const homeY = top + height / 2;

            // Freeze sizes of elements explicitly
            sec.style.width = `${width}px`;
            sec.style.height = `${height}px`;
            
            // Reposition absolute for physics control loop
            sec.style.position = "absolute";
            sec.style.left = "0px";
            sec.style.top = "0px";
            sec.classList.add("physics-simulating");

            // Build Matter.js rectangular body matching elements bounds
            // Adding a small label for identity tracing
            const body = Bodies.rectangle(homeX, homeY, width, height, {
                restitution: 0.65, // Elasticity (bounciness)
                frictionAir: 0.02, // Damping (air resistance)
                friction: 0.1,     // Surface friction
                density: 0.001,
                label: `section-${idx}`
            });

            // Store references
            simulatedBodies.push({
                body: body,
                dom: sec,
                home: { x: homeX, y: homeY },
                width: width,
                height: height
            });

            // Set initial tiny drift velocities to simulate weightlessness space float on load
            const randomForceX = (Math.random() - 0.5) * 0.4;
            const randomForceY = (Math.random() - 0.5) * 0.4;
            Matter.Body.setVelocity(body, { x: randomForceX, y: randomForceY });
            
            // Small initial spin drift
            Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.02);

            // Add rigid body to simulation world
            Composite.add(engine.world, body);
        });

        // 3. Create Boundary Colliders (floor, walls, ceiling)
        const wallThickness = 100;
        
        // Ground
        const ground = Bodies.rectangle(paperWidth / 2, paperHeight + wallThickness / 2, paperWidth + 200, wallThickness, { isStatic: true });
        // Ceiling
        const ceiling = Bodies.rectangle(paperWidth / 2, -wallThickness / 2, paperWidth + 200, wallThickness, { isStatic: true });
        // Left wall
        const leftWall = Bodies.rectangle(-wallThickness / 2, paperHeight / 2, wallThickness, paperHeight + 200, { isStatic: true });
        // Right wall
        const rightWall = Bodies.rectangle(paperWidth + wallThickness / 2, paperHeight / 2, wallThickness, paperHeight + 200, { isStatic: true });

        boundaries = [ground, ceiling, leftWall, rightWall];
        Composite.add(engine.world, boundaries);

        // 4. Create Faint Neon wireframe Renderer overlay for wow final year CSE presentation
        createFaintRenderer(paperWidth, paperHeight);

        // 5. Connect Interactive Mouse Constraint
        const mouse = Mouse.create(resumePaper);
        mouseConstraint = MouseConstraint.create(engine, {
            mouse: mouse,
            constraint: {
                stiffness: 0.15,
                render: { visible: false }
            }
        });

        // Keep standard mouse coordinates synchronized regardless of scrolling
        mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
        mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);

        Composite.add(engine.world, mouseConstraint);

        // Listen for collision events
        Events.on(engine, 'collisionStart', handleCollisions);

        // Start Physics Render Engine Loop
        runPhysicsLoop();
    }

    /* ==========================================================================
       BLUEPRINT FAINT NEON WIREFRAME LAYER
       ========================================================================== */

    function createFaintRenderer(width, height) {
        // Create Canvas overlay
        const canvas = document.createElement("canvas");
        canvas.id = "physics-canvas";
        canvas.width = width;
        canvas.height = height;
        resumePaper.appendChild(canvas);

        const isDark = document.body.classList.contains("dark-theme");
        const wireframeColor = isDark ? "rgba(6, 182, 212, 0.08)" : "rgba(79, 70, 229, 0.05)";
        const boundaryColor = isDark ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.02)";

        renderObj = Render.create({
            canvas: canvas,
            engine: engine,
            options: {
                width: width,
                height: height,
                background: "transparent",
                wireframes: true,
                showVelocity: false,
                wireframeBackground: "transparent"
            }
        });

        // Tweak wireframe colors dynamically inside Matter renderer overrides
        renderObj.options.wireframeStrokeStyle = wireframeColor;

        // Visual gravity attractor rings and collision sparks overlay drawing
        Events.on(renderObj, 'afterRender', () => {
            const ctx = renderObj.context;
            if (!ctx) return;

            // 1. Draw Mouse Attractor Gravity Rings
            if (mouseConstraint && mouseConstraint.mouse.button === 0 && !mouseConstraint.body && !window.physicsEngine.snapping) {
                const mousePos = mouseConstraint.mouse.position;
                const timeMs = performance.now();
                const isDark = document.body.classList.contains("dark-theme");
                
                ctx.save();
                for (let i = 0; i < 3; i++) {
                    const phase = ((timeMs * 0.002) + i * 0.33) % 1.0;
                    const radius = 100 * (1 - phase);
                    const alpha = phase * 0.45;
                    ctx.beginPath();
                    ctx.arc(mousePos.x, mousePos.y, radius, 0, 2 * Math.PI);
                    ctx.strokeStyle = isDark ? `rgba(6, 182, 212, ${alpha})` : `rgba(79, 70, 229, ${alpha})`;
                    ctx.lineWidth = 1.0 + (1 - phase) * 2;
                    ctx.stroke();
                }
                
                // Attractor core dot
                ctx.beginPath();
                ctx.arc(mousePos.x, mousePos.y, 5, 0, 2 * Math.PI);
                ctx.fillStyle = isDark ? "rgba(6, 182, 212, 0.75)" : "rgba(79, 70, 229, 0.75)";
                ctx.fill();
                ctx.restore();
            }

            // 2. Draw Stardust Particles
            drawParticles(ctx);
        });

        Render.run(renderObj);
    }

    /* ==========================================================================
       PHYSICS SYSTEM ENGINE ANIMATION LOOP
       ========================================================================== */

    function runPhysicsLoop() {
        const fps = 60;
        const interval = 1000 / fps;
        let lastTime = performance.now();

        // Control parameters for SNAP-BACK spring simulation
        // Utilizing a Proportional Derivative (PD) feedback approach for zero overshoot settling
        const kSpring = 0.009;        // Spring stiffness constant
        const kDamping = 0.88;        // Damping constant (velocity decay factor)
        const kAngularSpring = 0.04;  // Rotation spring constant
        const kAngularDamping = 0.86; // Rotation damping decay

        function tick(time) {
            if (!window.physicsEngine.active) return;

            runnerId = requestAnimationFrame(tick);

            // Compute delta times
            const delta = time - lastTime;
            if (delta < interval) return;
            lastTime = time - (delta % interval);

            // Trigger engine step
            Engine.update(engine, interval);

            // Apply Cosmic Mouse Attraction (Black Hole)
            if (mouseConstraint && mouseConstraint.mouse.button === 0 && !mouseConstraint.body && !window.physicsEngine.snapping) {
                const gravitySource = mouseConstraint.mouse.position;
                const forceMagnitude = 0.00015;
                
                simulatedBodies.forEach(sim => {
                    const { body } = sim;
                    const dx = gravitySource.x - body.position.x;
                    const dy = gravitySource.y - body.position.y;
                    const dist = Math.sqrt(dx*dx + dy*dy) || 1;
                    
                    const pullFactor = Math.min(2.5, 250 / dist);
                    const forceX = (dx / dist) * forceMagnitude * body.mass * pullFactor;
                    const forceY = (dy / dist) * forceMagnitude * body.mass * pullFactor;
                    
                    Matter.Body.applyForce(body, body.position, { x: forceX, y: forceY });
                });
            }

            let allBodiesSettled = true;

            // Map Matter.js calculations to DOM element visual coordinates
            simulatedBodies.forEach(sim => {
                const { body, dom, home, width, height } = sim;

                if (window.physicsEngine.snapping) {
                    // Apply spring force drawing body back to original center
                    const dx = home.x - body.position.x;
                    const dy = home.y - body.position.y;
                    const distance = Math.sqrt(dx*dx + dy*dy);

                    // Desired proportional velocity towards target
                    const targetVx = dx * kSpring * interval;
                    const targetVy = dy * kSpring * interval;

                    // Apply damping filter to prevent infinite system oscillations
                    const nextVx = body.velocity.x * kDamping + targetVx;
                    const nextVy = body.velocity.y * kDamping + targetVy;

                    Matter.Body.setVelocity(body, { x: nextVx, y: nextVy });

                    // Rotate body back to 0 angle (structured layout)
                    const targetAngle = 0;
                    const dAngle = targetAngle - body.angle;
                    const nextAv = body.angularVelocity * kAngularDamping + dAngle * kAngularSpring;

                    Matter.Body.setAngularVelocity(body, nextAv);

                    // Verify body arrival states
                    const isPosHome = distance < 1.0;
                    const isAngHome = Math.abs(body.angle) < 0.01;
                    const isSpeedLow = Math.abs(body.velocity.x) < 0.08 && Math.abs(body.velocity.y) < 0.08;

                    if (!isPosHome || !isAngHome || !isSpeedLow) {
                        allBodiesSettled = false;
                    }
                }

                // 2D matrix projection translation on DOM node
                const renderX = body.position.x - width / 2;
                const renderY = body.position.y - height / 2;
                const angle = body.angle;

                dom.style.transform = `translate3d(${renderX}px, ${renderY}px, 0px) rotate(${angle}rad)`;
            });

            // Snapping finished, restore standard CSS flow layout
            if (window.physicsEngine.snapping && allBodiesSettled) {
                stopPhysicsMode();
            }
        }

        runnerId = requestAnimationFrame(tick);
    }

    /* ==========================================================================
       SNAP TO LAYOUT ACTION
       ========================================================================== */

    function snapToLayout() {
        if (!window.physicsEngine.active || window.physicsEngine.snapping) return;
        window.physicsEngine.snapping = true;

        // Play snappy synth transition
        SynthSFX.playSnap();

        // Add class indicating snap is underway
        simulatedBodies.forEach(sim => {
            sim.dom.classList.add("snapping-home");
        });

        // Remove Mouse Constraint to avoid user interrupt drag forces
        if (mouseConstraint) {
            Composite.remove(engine.world, mouseConstraint);
            mouseConstraint = null;
        }

        // Disable walls to let outlying blocks fly directly through space
        boundaries.forEach(wall => {
            Composite.remove(engine.world, wall);
        });
    }

    // Expose snapping globally for sidebar trigger bindings
    window.physicsEngine.snapToLayout = snapToLayout;

    // Instantly snaps everything back without animation transitions (called when editing forms)
    function instantSnapBack() {
        stopPhysicsMode();
    }

    /* ==========================================================================
       SHUT DOWN PHYSICS MODE & CLEANUP
       ========================================================================== */

    function stopPhysicsMode() {
        if (!window.physicsEngine.active) return;
        
        window.physicsEngine.active = false;
        window.physicsEngine.snapping = false;

        // Cancel engine runner frame callbacks
        if (runnerId) {
            cancelAnimationFrame(runnerId);
            runnerId = null;
        }

        // Stop matter renderer
        if (renderObj) {
            Render.stop(renderObj);
            renderObj = null;
        }

        // Wipe Matter World contents and detach events
        if (engine) {
            Events.off(engine);
            World.clear(engine.world);
            Engine.clear(engine);
            engine = null;
        }

        // Remove physics canvas overlay
        const canvas = document.getElementById("physics-canvas");
        if (canvas) canvas.remove();

        // Restore HTML elements layout variables back to original stylesheet properties
        simulatedBodies.forEach(sim => {
            const dom = sim.dom;
            dom.style.position = "";
            dom.style.left = "";
            dom.style.top = "";
            dom.style.width = "";
            dom.style.height = "";
            dom.style.transform = "";
            dom.classList.remove("physics-simulating");
            dom.classList.remove("snapping-home");
        });

        // Reset paper styles
        resumePaper.style.width = "";
        resumePaper.style.height = "";
        resumePaper.style.overflow = "";

        previewContainer.classList.remove("physics-active");

        // Reset sidebar editing locks
        lockSidebar(false);

        // Reset dashboard buttons styling
        btnPhysics.innerHTML = '<i class="fa-solid fa-circle-nodes"></i> Anti-Gravity';
        btnPhysics.className = "btn btn-secondary";
        btnSnap.classList.add("hidden");

        simulatedBodies = [];
        boundaries = [];
    }

    /* ==========================================================================
       UI INTERACTION HELPER (LOCK SIDEBAR EDITING)
       ========================================================================== */

    function lockSidebar(lock) {
        // Overlay locking disabled - auto-pull handles snapping smoothly on edit focus.
    }

})();
