/*
 * True-3D planet for the Destination page (Three.js).
 *
 * The shipped destination artwork is a flat circular illustration, which
 * cannot be wrapped onto a sphere without distortion — so this module
 * procedurally paints a seamless equirectangular texture per body
 * (lunar maria & craters, Martian dust + polar cap, Europa's cracked ice,
 * Titan's hazy bands), tinted to match the official artwork, then maps
 * it onto a lit sphere with drag inertia, idle autorotation, scroll
 * zoom and a soft atmospheric glow sprite.
 *
 * Loaded lazily via dynamic import() from js/main.js only when the
 * visitor asks for the 3D view, so the classic image view stays instant.
 */

function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0;
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const PLANETS = {
    moon: {
        seed: 1103,
        base: "#98989a",
        blotches: ["#6d6d70", "#828284", "#ababab", "#5a5a5e", "#8f8f91"],
        glow: "rgba(207, 212, 230, ALPHA)",
        craters: true,
        maria: true
    },
    mars: {
        seed: 2207,
        base: "#b05a3f",
        blotches: ["#8f4230", "#c97a54", "#a04a34", "#d19a6b", "#93502f"],
        glow: "rgba(255, 154, 107, ALPHA)",
        craters: true,
        polar: true
    },
    europa: {
        seed: 3313,
        base: "#cec0a6",
        blotches: ["#bfae94", "#ddd2bd", "#a98f70", "#d8cbb2"],
        glow: "rgba(230, 211, 174, ALPHA)",
        cracks: true
    },
    titan: {
        seed: 4421,
        base: "#c99a45",
        blotches: ["#b98a3c", "#d9ad5e", "#c08f3e", "#d3a24f"],
        glow: "rgba(255, 207, 122, ALPHA)",
        bands: true
    }
};

function paintTexture(kind) {
    const cfg = PLANETS[kind] || PLANETS.moon;
    const W = 1024, H = 512;
    const rand = mulberry32(cfg.seed);
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // base
    ctx.fillStyle = cfg.base;
    ctx.fillRect(0, 0, W, H);

    // soft blotches, drawn wrapped at -W/0/+W so the seam disappears
    function blotch(x, y, r, color, alpha) {
        [-W, 0, W].forEach((off) => {
            const g = ctx.createRadialGradient(x + off, y, 0, x + off, y, r);
            g.addColorStop(0, color);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.globalAlpha = alpha;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x + off, y, r, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    for (let i = 0; i < 680; i++) {
        const x = rand() * W;
        const y = rand() * H;
        const r = 8 + rand() * 105;
        const color = cfg.blotches[(rand() * cfg.blotches.length) | 0];
        blotch(x, y, r, color, 0.08 + rand() * 0.19);
    }

    if (cfg.maria) {
        // Moon: darker maria basins
        for (let i = 0; i < 16; i++) {
            blotch(rand() * W, H * 0.2 + rand() * H * 0.55, 40 + rand() * 110, "#555558", 0.16 + rand() * 0.14);
        }
    }

    if (cfg.bands) {
        // Titan: gentle latitudinal haze bands
        for (let i = 0; i < 26; i++) {
            ctx.globalAlpha = 0.04 + rand() * 0.05;
            ctx.fillStyle = rand() < 0.5 ? "#e8c476" : "#a87c33";
            const y = rand() * H;
            ctx.fillRect(0, y, W, 4 + rand() * 16);
        }
        ctx.globalAlpha = 1;
    }

    if (cfg.craters) {
        for (let i = 0; i < 260; i++) {
            const x = rand() * W, y = rand() * H, r = 1 + rand() * 6.5;
            [-W, 0, W].forEach((off) => {
                ctx.fillStyle = "rgba(0,0,0,0.055)";
                ctx.beginPath();
                ctx.arc(x + off, y, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "rgba(0,0,0,0.10)";
                ctx.lineWidth = Math.max(0.5, r * 0.16);
                ctx.beginPath();
                ctx.arc(x + off, y, r, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = "rgba(255,255,255,0.07)";
                ctx.beginPath();
                ctx.arc(x + off, y, r, Math.PI * 1.05, Math.PI * 1.65);
                ctx.stroke();
            });
        }
    }

    if (cfg.cracks) {
        // Europa: rusty lineae — jagged random-walk polylines
        for (let i = 0; i < 110; i++) {
            let x = rand() * W, y = rand() * H;
            const segs = 5 + (rand() * 9) | 0;
            const alpha = 0.18 + rand() * 0.4;
            const width = 0.7 + rand() * 2.1;
            const wander = (rand() - 0.5) * 0.9;
            ctx.strokeStyle = "rgba(150, 86, 58, " + alpha + ")";
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(x, y);
            for (let sLine = 0; sLine < segs; sLine++) {
                x += 18 + rand() * 46;
                y += (rand() - 0.5) * 34 + wander * 14;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    }

    if (cfg.polar) {
        // Mars: bright polar caps
        const cap = (y0, h, flip) => {
            const g = ctx.createLinearGradient(0, flip ? H - h : 0, 0, flip ? H : h);
            g.addColorStop(0, "rgba(244, 238, 226, 0.95)");
            g.addColorStop(1, "rgba(244, 238, 226, 0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, flip ? H - h : 0, W, h);
            for (let i = 0; i < 60; i++) {
                ctx.globalAlpha = 0.35 + rand() * 0.4;
                ctx.fillStyle = "#f4eee2";
                const cx = rand() * W;
                const cy = flip ? H - rand() * h * 0.7 : rand() * h * 0.7;
                ctx.beginPath();
                ctx.arc(cx, cy, 3 + rand() * 12, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        };
        cap(0, 34, false);
        cap(0, 22, true);
    }

    // fine grain so the surface never looks airbrushed-flat
    for (let i = 0; i < 5000; i++) {
        ctx.globalAlpha = 0.03 + rand() * 0.04;
        ctx.fillStyle = rand() < 0.5 ? "#000" : "#fff";
        ctx.fillRect(rand() * W, rand() * H, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;

    // gentle vertical shading baked in (poles slightly darker)
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "rgba(0,0,0,0.16)");
    shade.addColorStop(0.18, "rgba(0,0,0,0)");
    shade.addColorStop(0.82, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.16)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);

    return canvas;
}

function glowTexture(rgbaTemplate) {
    const S = 256;
    const canvas = document.createElement("canvas");
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext("2d");
    const stop = (a) => rgbaTemplate.replace("ALPHA", a);
    const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.14, S / 2, S / 2, S * 0.5);
    g.addColorStop(0, stop("0.5"));
    g.addColorStop(0.38, stop("0.15"));
    g.addColorStop(0.62, stop("0"));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    return canvas;
}

export async function createPlanet3D(canvas, initialKind) {
    // Fail fast (so the caller keeps the classic image view) when WebGL is
    // unavailable — e.g. disabled by the browser or a headless environment.
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) throw new Error("WebGL is not available in this browser");

    const THREE = await import("three");
    const container = canvas.parentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    let camZ = 4.05, camZTarget = 4.05;
    camera.position.set(0, 0, camZ);

    const group = new THREE.Group();
    scene.add(group);

    const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
    keyLight.position.set(-4.6, 1.7, 2.7); // lit from the left, like the artwork
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8fa8ff, 0.28);
    rimLight.position.set(3.4, -1.2, -2.4);
    scene.add(rimLight);

    scene.add(new THREE.AmbientLight(0x3d465e, 0.78));

    let currentTexture = null;
    let material = new THREE.MeshStandardMaterial({roughness: 0.95, metalness: 0.0});
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.32, 72, 48), material);
    group.add(sphere);

    const glowMat = new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(glowTexture(PLANETS.moon.glow)),
        transparent: true,
        depthWrite: false,
        opacity: 0.85
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(3.35, 3.35, 1);
    group.add(glow);

    function setKind(kind) {
        const cfg = PLANETS[kind] || PLANETS.moon;
        const tex = new THREE.CanvasTexture(paintTexture(kind));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        material.map = tex;
        material.needsUpdate = true;
        if (currentTexture) currentTexture.dispose();
        currentTexture = tex;
        glowMat.map = new THREE.CanvasTexture(glowTexture(cfg.glow));
        glowMat.needsUpdate = true;
    }

    setKind(initialKind || "moon");
    sphere.rotation.y = -0.6;
    sphere.rotation.x = 0.18; // slight axial tilt so polar caps catch the light

    // --- sizing ---
    function resize() {
        const w = container.clientWidth || 300;
        const h = container.clientHeight || 300;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    const ro = ("ResizeObserver" in window) ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(container);
    window.addEventListener("resize", resize);
    resize();

    // --- interaction: drag with inertia, idle auto-spin, wheel zoom ---
    let dragging = false;
    let lastX = 0, lastY = 0;
    let velY = 0, velX = 0;
    let lastInteract = performance.now();

    function onDown(e) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        velY = 0;
        velX = 0;
        lastInteract = performance.now();
        try {
            canvas.setPointerCapture(e.pointerId);
        } catch (err) { /* noop */
        }
    }

    function onMove(e) {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        velY = dx * 0.0052;
        velX = dy * 0.0034;
        sphere.rotation.y += velY;
        sphere.rotation.x = Math.max(-1.1, Math.min(1.1, sphere.rotation.x + velX));
        lastInteract = performance.now();
    }

    function onUp() {
        dragging = false;
        lastInteract = performance.now();
    }

    function onWheel(e) {
        e.preventDefault();
        camZTarget = Math.max(3.05, Math.min(5.3, camZTarget + e.deltaY * 0.0016));
        lastInteract = performance.now();
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, {passive: false});

    // --- render loop ---
    let raf = null;
    let lastT = performance.now();
    let destroyed = false;

    function tick(now) {
        if (destroyed) return;
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        if (!dragging) {
            sphere.rotation.y += velY;
            sphere.rotation.x = Math.max(-1.1, Math.min(1.1, sphere.rotation.x + velX));
            velY *= 0.955;
            velX *= 0.955;
            if (!reduced && now - lastInteract > 2500) {
                sphere.rotation.y += dt * 0.14;
            }
        }

        camZ += (camZTarget - camZ) * 0.09;
        camera.position.z = camZ;

        if (!document.hidden && container.isConnected) {
            renderer.render(scene, camera);
        }
        raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);

    function destroy() {
        destroyed = true;
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener("resize", resize);
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("wheel", onWheel);
        if (currentTexture) currentTexture.dispose();
        material.dispose();
        sphere.geometry.dispose();
        glowMat.map.dispose();
        glowMat.dispose();
        renderer.dispose();
    }

    return {setKind, destroy};
}
