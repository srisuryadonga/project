/* ==========================================================================
   MATTER.JS PHYSICS COORDINATOR & INTERACTION SANDBOX
   ========================================================================== */

// Store physics references in window or module level
window.physicsEngine = {
    active: false,
    snapping: false,
    isActive: () => window.physicsEngine.active,
    isSnapping: () => window.physicsEngine.snapping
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

    // DOM Elements
    const btnPhysics = document.getElementById("btn-physics");
    const btnSnap = document.getElementById("btn-snap");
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

        // Wipe Matter World contents
        if (engine) {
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
        if (lock) {
            // Build absolute glass overlay blocking UI form elements interaction
            if (!sidebarLockOverlay) {
                sidebarLockOverlay = document.createElement("div");
                sidebarLockOverlay.className = "sidebar-locked-overlay";
                sidebarLockOverlay.innerHTML = `
                    <div style="background: var(--bg-card); border: 1px solid var(--border-color); padding: 24px; border-radius: var(--border-radius-lg); box-shadow: var(--card-shadow); max-width: 90%;">
                        <i class="fa-solid fa-circle-nodes" style="font-size: 32px; color: var(--accent-teal); margin-bottom: 12px; animation: pulseGlow 1.5s infinite alternate;"></i>
                        <h4 style="font-weight:600; margin-bottom:8px;">Workspace Floating</h4>
                        <p style="font-size:12.5px; color:var(--text-muted); line-height:1.5; margin-bottom: 16px;">
                            Form inputs are locked while elements float under weightless space parameters.
                        </p>
                        <button id="btn-lock-snap" class="btn btn-primary btn-sm" style="width:100%;">
                            <i class="fa-solid fa-magnet"></i> Snap to Layout
                        </button>
                    </div>
                `;
                editorSidebar.appendChild(sidebarLockOverlay);

                // Add listener to overlay snap button
                document.getElementById("btn-lock-snap").addEventListener("click", () => {
                    snapToLayout();
                });
            }
        } else {
            // Remove overlay
            if (sidebarLockOverlay) {
                sidebarLockOverlay.remove();
                sidebarLockOverlay = null;
            }
        }
    }

})();
