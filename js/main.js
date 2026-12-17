/*
 * Space Tourism — shared behavior for all 11 pages.
 *
 * Progressive enhancement model: every page is a real, standalone HTML file
 * (destination-moon.html, crew-pilot.html, …) with its own correct content,
 * so the site works with JS disabled and from the file system. When JS is
 * available, in-section tab/dot/number links are intercepted and swapped
 * in place (with history.pushState) for a smooth, app-like feel, while
 * cross-section navigation animates through a transition veil.
 *
 * Extras: canvas starfield (twinkle, parallax, shooting stars, warp on
 * Explore), mobile drawer nav, keyboard (←/→, 1-4) and swipe navigation,
 * crew autoplay, 3D pointer tilt with glare, draggable classic planet
 * disc, and an optional true-3D planet (Three.js, lazily imported).
 */
(function () {
    "use strict";

    const $ = function (sel, ctx) {
        return (ctx || document).querySelector(sel);
    };
    const $$ = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const DATA = window.SPACE_DATA || null;

    /* ==========================================================
       Entrance reveal
       ========================================================== */
    function reveal() {
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                document.body.classList.add("loaded");
            });
        });
    }

    /* ==========================================================
       Starfield canvas — layered twinkling stars, pointer
       parallax, occasional shooting stars, warp burst.
       ========================================================== */
    const starfield = (function () {
        const canvas = $("#stars");
        if (!canvas || !canvas.getContext) return null;
        const ctx = canvas.getContext("2d");
        let stars = [];
        let W = 0, H = 0, DPR = 1;
        let px = 0, py = 0, tx = 0, ty = 0;           // parallax (current / target)
        let shooting = null;
        let nextShoot = performance.now() + 4000 + Math.random() * 6000;
        let rafId = null;

        function resize() {
            DPR = Math.min(window.devicePixelRatio || 1, 2);
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = Math.floor(W * DPR);
            canvas.height = Math.floor(H * DPR);
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            seed();
            if (reducedMotion) drawFrame(performance.now());
        }

        function seed() {
            const count = Math.min(280, Math.floor((W * H) / 7500));
            stars = [];
            for (let i = 0; i < count; i++) {
                stars.push({
                    x: Math.random() * W,
                    y: Math.random() * H,
                    r: 0.4 + Math.random() * 1.5,
                    depth: 0.25 + Math.random() * 0.75,
                    phase: Math.random() * Math.PI * 2,
                    speed: 0.4 + Math.random() * 1.2,
                    warm: Math.random() < 0.12
                });
            }
        }

        function spawnShooting(now) {
            const sx = W * (0.15 + Math.random() * 0.7);
            const sy = H * Math.random() * 0.35;
            const angle = Math.PI * (0.72 + Math.random() * 0.12);
            shooting = {
                x: sx, y: sy,
                vx: Math.cos(angle) * (7 + Math.random() * 4),
                vy: Math.sin(angle) * (3.5 + Math.random() * 2),
                life: 1
            };
            nextShoot = now + 6000 + Math.random() * 9000;
        }

        function drawFrame(now) {
            ctx.clearRect(0, 0, W, H);
            px += (tx - px) * 0.045;
            py += (ty - py) * 0.045;

            const warping = document.body.classList.contains("warping");
            const cx = W / 2, cy = H / 2;

            for (let i = 0; i < stars.length; i++) {
                const s = stars[i];
                const tw = 0.55 + 0.45 * Math.sin(now * 0.001 * s.speed + s.phase);
                const alpha = (0.25 + s.depth * 0.65) * tw;
                const x = s.x + px * 22 * s.depth;
                const y = s.y + py * 16 * s.depth;

                if (warping) {
                    const dx = s.x - cx, dy = s.y - cy;
                    const dist = Math.hypot(dx, dy) || 1;
                    const vx = (dx / dist) * dist * 0.045;
                    const vy = (dy / dist) * dist * 0.045;
                    ctx.strokeStyle = "rgba(255,255,255," + Math.min(1, alpha + 0.3) + ")";
                    ctx.lineWidth = s.r;
                    ctx.beginPath();
                    ctx.moveTo(x - vx, y - vy);
                    ctx.lineTo(x + vx * 2.2, y + vy * 2.2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = s.warm
                        ? "rgba(255, 226, 190, " + alpha + ")"
                        : "rgba(255, 255, 255, " + alpha + ")";
                    ctx.beginPath();
                    ctx.arc(x, y, s.r * (0.4 + s.depth * 0.6), 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            if (!warping && now > nextShoot && !shooting) spawnShooting(now);
            if (shooting) {
                const prevX = shooting.x, prevY = shooting.y;
                shooting.x += shooting.vx;
                shooting.y += shooting.vy;
                shooting.life -= 0.012;
                const grad = ctx.createLinearGradient(prevX, prevY, shooting.x - shooting.vx * 14, shooting.y - shooting.vy * 14);
                grad.addColorStop(0, "rgba(255,255,255," + Math.max(0, shooting.life) + ")");
                grad.addColorStop(1, "rgba(255,255,255,0)");
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(prevX, prevY);
                ctx.lineTo(shooting.x - shooting.vx * 14, shooting.y - shooting.vy * 14);
                ctx.stroke();
                if (shooting.life <= 0 || shooting.x < -200 || shooting.y > H + 200) shooting = null;
            }
        }

        function loop(now) {
            drawFrame(now);
            if (!document.hidden) rafId = requestAnimationFrame(loop);
        }

        function start() {
            if (reducedMotion || rafId) return;
            rafId = requestAnimationFrame(loop);
        }

        window.addEventListener("resize", resize);
        window.addEventListener("pointermove", function (e) {
            tx = (e.clientX / Math.max(W, 1) - 0.5) * 2;
            ty = (e.clientY / Math.max(H, 1) - 0.5) * 2;
        }, {passive: true});
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) {
                if (rafId) cancelAnimationFrame(rafId);
                rafId = null;
            } else {
                start();
            }
        });

        resize();
        start();
        return {resize: resize};
    })();

    /* ==========================================================
       Cursor glow (desktop, fine pointers only)
       ========================================================== */
    (function () {
        const glow = $(".cursor-glow");
        if (!glow || !finePointer || reducedMotion) return;
        let gx = -999, gy = -999, cx = -999, cy = -999, raf = null;

        function tick() {
            cx += (gx - cx) * 0.12;
            cy += (gy - cy) * 0.12;
            glow.style.transform = "translate(" + (cx - glow.offsetWidth / 2) + "px," + (cy - glow.offsetHeight / 2) + "px)";
            if (Math.abs(gx - cx) > 0.5 || Math.abs(gy - cy) > 0.5) {
                raf = requestAnimationFrame(tick);
            } else {
                raf = null;
            }
        }

        window.addEventListener("pointermove", function (e) {
            gx = e.clientX;
            gy = e.clientY;
            glow.classList.add("is-on");
            if (!raf) raf = requestAnimationFrame(tick);
        }, {passive: true});
    })();

    /* ==========================================================
       Mobile navigation drawer
       ========================================================== */
    (function () {
        const toggle = $(".nav-toggle");
        const nav = $("#primaryNav");
        if (!toggle || !nav) return;

        function isOpen() {
            return document.body.classList.contains("nav-open");
        }

        function setOpen(open, moveFocus) {
            document.body.classList.toggle("nav-open", open);
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
            if (open && moveFocus) {
                const first = $("a", nav);
                if (first) first.focus();
            }
            if (!open && moveFocus === false) toggle.focus();
        }

        toggle.addEventListener("click", function () {
            setOpen(!isOpen(), isOpen() === false);
            if (isOpen()) {
                /* toggle itself acts as the close button; keep focus sensible */
            }
        });

        $$("a", nav).forEach(function (link) {
            link.addEventListener("click", function () {
                setOpen(false);
            });
        });

        document.addEventListener("keydown", function (e) {
            if (!isOpen()) return;
            if (e.key === "Escape") {
                setOpen(false, false);
                return;
            }
            if (e.key === "Tab") {
                const focusables = $$("a, button", nav).concat([toggle]);
                const idx = focusables.indexOf(document.activeElement);
                if (e.shiftKey && idx <= 0) {
                    e.preventDefault();
                    focusables[focusables.length - 1].focus();
                } else if (!e.shiftKey && idx === focusables.length - 1) {
                    e.preventDefault();
                    focusables[0].focus();
                }
            }
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 600 && isOpen()) setOpen(false);
        });
    })();

    /* ==========================================================
       Page-transition veil for cross-section navigation
       ========================================================== */
    (function () {
        const path = window.location.pathname.split("/").pop() || "index.html";

        function isInternalPage(href) {
            return href && /\.html($|\?|#)/.test(href) && !/^https?:\/\//i.test(href);
        }

        document.addEventListener("click", function (e) {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const link = e.target.closest ? e.target.closest("a[href]") : null;
            if (!link) return;
            const href = link.getAttribute("href");
            if (!isInternalPage(href)) return;
            if (link.hasAttribute("data-swap-link")) return; // handled by swap engine
            if (href.split("#")[0] === path || href === path) return; // same page
            if (reducedMotion) return; // instant navigation
            e.preventDefault();
            document.body.classList.add("is-transitioning");
            window.setTimeout(function () {
                window.location.href = href;
            }, 400);
        });
        window.addEventListener("pageshow", function () {
            document.body.classList.remove("is-transitioning", "warping");
        });
    })();

    /* ==========================================================
       Explore button — warp burst, then travel to destination
       ========================================================== */
    (function () {
        const btn = $("#exploreBtn");
        if (!btn) return;
        btn.addEventListener("click", function (e) {
            e.preventDefault();
            const href = btn.getAttribute("href") || "destination-moon.html";
            if (reducedMotion) {
                window.location.href = href;
                return;
            }
            document.body.classList.add("warping", "is-transitioning");
            window.setTimeout(function () {
                window.location.href = href;
            }, 780);
        });
    })();

    /* ==========================================================
       Pointer tilt (crew + technology media), with glare vars
       ========================================================== */
    if (finePointer && !reducedMotion) {
        $$("[data-tilt]").forEach(function (el) {
            const max = parseFloat(el.getAttribute("data-tilt")) || 6;
            el.addEventListener("pointermove", function (e) {
                const r = el.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width;
                const py = (e.clientY - r.top) / r.height;
                const rx = (0.5 - py) * max;
                const ry = (px - 0.5) * max;
                el.style.transition = "transform 0.08s linear";
                el.style.transform =
                    "perspective(950px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
                el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
                el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
            });
            el.addEventListener("pointerleave", function () {
                el.style.transition = "transform 0.55s cubic-bezier(0.22,1,0.36,1)";
                el.style.transform = "";
            });
        });
    }

    /* ==========================================================
       Section swap engine (destination / crew / technology)
       ========================================================== */
    const section = document.body.getAttribute("data-section");
    const SECTION_CONFIG = {
        destination: {
            files: ["destination-moon.html", "destination-mars.html", "destination-europa.html", "destination-titan.html"],
            items: function () {
                return DATA && DATA.destinations;
            },
            title: function (item) {
                return item.name + " — Space tourism";
            },
            preload: function (item) {
                return [item.images.webp, item.images.png];
            }
        },
        crew: {
            files: ["crew-commander.html", "crew-specialist.html", "crew-pilot.html", "crew-engineer.html"],
            items: function () {
                return DATA && DATA.crew;
            },
            title: function (item) {
                return item.name + " — Space tourism";
            },
            preload: function (item) {
                return [item.images.webp];
            },
            autoplayMs: reducedMotion ? 0 : 7000
        },
        technology: {
            files: ["technology-vehicle.html", "technology-spaceport.html", "technology-capsule.html"],
            items: function () {
                return DATA && DATA.technology;
            },
            title: function (item) {
                return item.name + " — Space tourism";
            },
            preload: function (item) {
                return [item.images.portrait, item.images.landscape];
            }
        }
    };

    let planet3dHandle = null;   // set by the 3D toggle below
    const planetKindFor = function (idx) {
        const names = ["moon", "mars", "europa", "titan"];
        return names[idx] || "moon";
    };

    if (section && SECTION_CONFIG[section] && DATA) {
        initSwapSection(section);
    }

    function initSwapSection(name) {
        const cfg = SECTION_CONFIG[name];
        const items = cfg.items();
        if (!items || !items.length) return;

        const currentFile = window.location.pathname.split("/").pop() || cfg.files[0];
        let current = Math.max(0, cfg.files.indexOf(currentFile));
        let swapping = false;

        const tabs = $$("[data-tab-index]");
        const panel = $("#panelSwap") || $(".panel-swap");
        const root = $(".swap-root") || document.body;

        /* --- per-section DOM renderers --- */
        const renderers = {
            destination: function (item) {
                $("#destName").textContent = item.name;
                $("#destDesc").textContent = item.description;
                $("#destDistance").textContent = item.distance;
                $("#destTravel").textContent = item.travel;
                const img = $("#planetImg");
                img.src = item.images.webp;
                img.alt = item.name;
            },
            crew: function (item) {
                $("#crewRole").textContent = item.role;
                $("#crewName").textContent = item.name;
                $("#crewBio").textContent = item.bio;
                const img = $("#crewImg");
                img.src = item.images.webp;
                img.alt = item.name + ", " + item.role;
            },
            technology: function (item) {
                $("#techName").textContent = item.name;
                $("#techDesc").textContent = item.description;
                const source = $("#techSource");
                const img = $("#techImg");
                if (source) source.srcset = item.images.portrait;
                if (img) {
                    img.src = item.images.landscape;
                    img.alt = item.name;
                }
            }
        };

        function syncTabs(idx) {
            tabs.forEach(function (tab, i) {
                const active = i === idx;
                tab.classList.toggle("active", active);
                tab.setAttribute("aria-selected", String(active));
                tab.tabIndex = active ? 0 : -1;
            });
        }

        function applyItem(idx, push) {
            const item = items[idx];
            renderers[name](item);
            syncTabs(idx);
            document.title = cfg.title(item);
            if (push) {
                try {
                    window.history.pushState({idx: idx}, "", cfg.files[idx]);
                } catch (err) { /* file:// guard */
                }
            }
            if (name === "destination" && planet3dHandle && planet3dHandle.setKind) {
                planet3dHandle.setKind(planetKindFor(idx));
            }
            // preload neighbors for instant follow-up swaps
            const next = items[(idx + 1) % items.length];
            const prev = items[(idx - 1 + items.length) % items.length];
            [next, prev].forEach(function (it) {
                cfg.preload(it).forEach(function (src) {
                    const im = new Image();
                    im.src = src;
                });
            });
        }

        function goTo(idx, opts) {
            opts = opts || {};
            idx = ((idx % items.length) + items.length) % items.length;
            if (idx === current && !opts.force) return;
            if (swapping) return;
            stopAutoplayProgress();

            if (opts.animate === false || reducedMotion) {
                current = idx;
                applyItem(idx, opts.push !== false);
                if (opts.focusTab) focusTab(idx);
                return;
            }
            swapping = true;
            root.classList.add("is-swapping");
            window.setTimeout(function () {
                current = idx;
                applyItem(idx, opts.push !== false);
                root.classList.remove("is-swapping");
                swapping = false;
                if (opts.focusTab) focusTab(idx);
                if (opts.manual) scheduleAutoResume();
                else if (cfg.autoplayMs) startAutoplay();
            }, 290);
        }

        function focusTab(idx) {
            const tab = tabs[idx];
            if (tab && (document.activeElement === tab || document.activeElement.hasAttribute("data-tab-index"))) {
                tab.focus();
            }
        }

        function step(dir, opts) {
            opts = opts || {};
            opts.manual = opts.manual !== false;
            goTo(current + dir, opts);
        }

        /* --- tab / dot / number clicks (links stay real <a> for no-JS) --- */
        tabs.forEach(function (tab, i) {
            tab.addEventListener("click", function (e) {
                e.preventDefault();
                goTo(i, {manual: true, focusTab: true});
            });
        });

        const prevBtn = $("#prevBtn");
        const nextBtn = $("#nextBtn");
        if (prevBtn) prevBtn.addEventListener("click", function () {
            step(-1);
        });
        if (nextBtn) nextBtn.addEventListener("click", function () {
            step(1);
        });

        /* --- keyboard: arrows + number keys, roving focus --- */
        document.addEventListener("keydown", function (e) {
            const t = e.target;
            if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === "ArrowRight") {
                e.preventDefault();
                step(1, {focusTab: true});
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                step(-1, {focusTab: true});
            } else if (/^[1-9]$/.test(e.key)) {
                const n = parseInt(e.key, 10) - 1;
                if (n < items.length) goTo(n, {manual: true, focusTab: true});
            }
        });

        /* --- swipe on the text panel (not the planet stage / media) --- */
        const swipeSurface = panel;
        if (swipeSurface) {
            let startX = null, startY = null;
            swipeSurface.addEventListener("touchstart", function (e) {
                const t = e.changedTouches[0];
                startX = t.clientX;
                startY = t.clientY;
            }, {passive: true});
            swipeSurface.addEventListener("touchend", function (e) {
                if (startX === null) return;
                const t = e.changedTouches[0];
                const dx = t.clientX - startX;
                const dy = t.clientY - startY;
                startX = null;
                if (Math.abs(dx) > 48 && Math.abs(dy) < 70) step(dx < 0 ? 1 : -1);
            }, {passive: true});
        }

        /* --- crew auto-slideshow: plays on its own on top of the manual
               controls. Pauses while hovered/focused and for a few seconds
               after manual navigation, then resumes — unless the visitor
               presses the pause toggle. Ring sweeps the active dot. --- */
        let autoTimer = null;
        let resumeTimer = null;
        let userPaused = false;
        const AUTO_RESUME_MS = 8000;

        function stopAutoplayProgress() {
            tabs.forEach(function (t) {
                t.classList.remove("is-autoplaying");
                t.style.removeProperty("animation-duration");
            });
        }

        function startAutoplay() {
            if (!cfg.autoplayMs || userPaused || autoTimer || document.hidden) return;
            const activeTab = tabs[current];
            if (activeTab) {
                activeTab.style.setProperty("--auto-ms", cfg.autoplayMs + "ms");
                activeTab.classList.add("is-autoplaying");
            }
            autoTimer = window.setTimeout(function () {
                autoTimer = null;
                goTo(current + 1, {manual: false});
            }, cfg.autoplayMs);
        }

        function pauseAutoplay() {
            if (autoTimer) {
                clearTimeout(autoTimer);
                autoTimer = null;
            }
            stopAutoplayProgress();
        }

        function clearAutoResume() {
            if (resumeTimer) {
                clearTimeout(resumeTimer);
                resumeTimer = null;
            }
        }

        function resumeAutoplay() {
            clearAutoResume();
            if (!userPaused) startAutoplay();
        }

        /* manual navigation takes over briefly, then the tour resumes */
        function scheduleAutoResume() {
            pauseAutoplay();
            clearAutoResume();
            if (userPaused || !cfg.autoplayMs) return;
            resumeTimer = window.setTimeout(function () {
                resumeTimer = null;
                resumeAutoplay();
            }, AUTO_RESUME_MS);
        }

        const autoplayBtn = $("#autoplayBtn");

        function syncAutoplayBtn() {
            if (!autoplayBtn) return;
            autoplayBtn.setAttribute("aria-pressed", String(!userPaused));
            autoplayBtn.setAttribute("aria-label", userPaused ? "Play automatic slideshow" : "Pause automatic slideshow");
        }

        if (autoplayBtn) {
            if (!cfg.autoplayMs) {
                autoplayBtn.style.display = "none"; // reduced-motion: no autoplay to toggle
            } else {
                autoplayBtn.addEventListener("click", function () {
                    userPaused = !userPaused;
                    syncAutoplayBtn();
                    if (userPaused) {
                        clearAutoResume();
                        pauseAutoplay();
                    } else {
                        resumeAutoplay();
                    }
                });
                syncAutoplayBtn();
            }
        }

        if (cfg.autoplayMs) {
            const crewRoot = $(".crew-content") || document.body;
            crewRoot.addEventListener("mouseenter", pauseAutoplay);
            crewRoot.addEventListener("mouseleave", resumeAutoplay);
            crewRoot.addEventListener("focusin", pauseAutoplay);
            crewRoot.addEventListener("focusout", function (e) {
                if (!crewRoot.contains(e.relatedTarget)) resumeAutoplay();
            });
            startAutoplay();
        }

        /* --- deep-linking: back/forward restores the right item --- */
        window.addEventListener("popstate", function () {
            const file = window.location.pathname.split("/").pop() || cfg.files[0];
            const idx = cfg.files.indexOf(file);
            if (idx >= 0 && idx !== current) {
                goTo(idx, {push: false, manual: false});
            }
        });

        // expose for the planet-3D module wiring below
        window.__spaceTourismGoTo = goTo;
        window.__spaceTourismCurrent = function () {
            return current;
        };
    }

    /* ==========================================================
       Classic planet disc — drag to tilt with inertia, and the
       shading terminator follows the drag.
       ========================================================== */
    (function () {
        const stage = $("#planetStage");
        if (!stage) return;
        const tiltEl = $("#planetTilt");
        const shade = $(".planet-shade");
        if (!tiltEl) return;

        let rotY = 0, rotX = 0, velY = 0, velX = 0;
        let dragging = false, lastX = 0, lastY = 0, raf = null;

        function clamp(v, min, max) {
            return Math.max(min, Math.min(max, v));
        }

        function apply() {
            tiltEl.style.transform =
                "rotateY(" + rotY.toFixed(2) + "deg) rotateX(" + rotX.toFixed(2) + "deg)";
            if (shade) {
                shade.style.setProperty("--lx", (28 + rotY * 0.55).toFixed(1) + "%");
                shade.style.setProperty("--ly", (22 - rotX * 0.55).toFixed(1) + "%");
            }
        }

        function inertia() {
            if (dragging) return;
            velY *= 0.94;
            velX *= 0.94;
            rotY = clamp(rotY + velY, -28, 28);
            rotX = clamp(rotX + velX, -14, 14);
            apply();
            if (Math.abs(velY) > 0.02 || Math.abs(velX) > 0.02) {
                raf = requestAnimationFrame(inertia);
            } else {
                raf = null;
                // ease back to rest
                tiltEl.style.transition = "transform 0.9s cubic-bezier(0.22,1,0.36,1)";
                rotY = 0;
                rotX = 0;
                apply();
                window.setTimeout(function () {
                    tiltEl.style.transition = "";
                }, 950);
            }
        }

        stage.addEventListener("pointerdown", function (e) {
            if (stage.classList.contains("mode-3d")) return;
            if (e.button !== undefined && e.button !== 0) return;
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            velY = 0;
            velX = 0;
            if (raf) {
                cancelAnimationFrame(raf);
                raf = null;
            }
            tiltEl.style.transition = "";
            stage.classList.add("is-dragging");
            try {
                stage.setPointerCapture(e.pointerId);
            } catch (err) { /* noop */
            }
        });

        stage.addEventListener("pointermove", function (e) {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            velY = dx * 0.35;
            velX = -dy * 0.22;
            rotY = clamp(rotY + dx * 0.26, -28, 28);
            rotX = clamp(rotX - dy * 0.16, -14, 14);
            apply();
        });

        function endDrag() {
            if (!dragging) return;
            dragging = false;
            stage.classList.remove("is-dragging");
            if (!reducedMotion) raf = requestAnimationFrame(inertia);
            else {
                rotY = 0;
                rotX = 0;
                apply();
            }
        }

        stage.addEventListener("pointerup", endDrag);
        stage.addEventListener("pointercancel", endDrag);
    })();

    /* ==========================================================
       True-3D planet toggle (Three.js, dynamically imported so
       the classic disc stays instant and works offline).
       ========================================================== */
    (function () {
        const btn = $("#planetModeBtn");
        const stage = $("#planetStage");
        const wrap = $("#planet3dWrap");
        const canvas = $("#planetCanvas");
        const hint = $("#planetHint");
        if (!btn || !stage || !wrap || !canvas) return;

        const MODE_KEY = "space-tourism-planet-mode";
        let loading = false;
        let activeKind = "moon";

        function currentKind() {
            if (window.__spaceTourismCurrent) return planetKindFor(window.__spaceTourismCurrent());
            return activeKind;
        }

        function setHint(text) {
            if (hint) hint.textContent = text;
        }

        function storedMode() {
            try {
                return window.localStorage.getItem(MODE_KEY);
            } catch (e) {
                return null;
            }
        }

        function storeMode(m) {
            try {
                window.localStorage.setItem(MODE_KEY, m);
            } catch (e) { /* private mode */
            }
        }

        async function enable3D() {
            if (loading || planet3dHandle) return;
            loading = true;
            btn.disabled = true;
            btn.textContent = "Preparing 3D…";
            try {
                const mod = await import("./planet3d.js");
                planet3dHandle = await mod.createPlanet3D(canvas, currentKind());
                wrap.hidden = false;
                stage.classList.add("mode-3d");
                btn.textContent = "View image";
                setHint("Drag to spin · Scroll to zoom");
                storeMode("3d");
            } catch (err) {
                planet3dHandle = null;
                setHint("3D unavailable here — drag the image instead");
                btn.textContent = "View in 3D";
            } finally {
                loading = false;
                btn.disabled = false;
            }
        }

        function disable3D() {
            if (planet3dHandle && planet3dHandle.destroy) planet3dHandle.destroy();
            planet3dHandle = null;
            wrap.hidden = true;
            stage.classList.remove("mode-3d");
            btn.textContent = "View in 3D";
            setHint("Drag the planet to spin it");
            storeMode("classic");
        }

        btn.addEventListener("click", function () {
            if (planet3dHandle) disable3D();
            else void enable3D();
        });

        if (storedMode() === "3d") void enable3D();
    })();

    /* ==========================================================
       go!
       ========================================================== */
    reveal();
    if (starfield) starfield.resize();
})();
