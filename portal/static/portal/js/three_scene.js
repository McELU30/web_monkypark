// Three.js 3D Park Map Engine - Monkey Park Huaraz

let scene, camera, renderer, controls;
let terrain, river;
let interactiveAnchors = [];
let hoverTarget = null;
let activeTarget = null;
let lights = {};
let clock = new THREE.Clock();
let clouds = [];
let ziplineTrolley = null;

// Configuration for activities in 3D (Indoor Arcade Center Zones)
const attractionData = {
    'canopy': {
        name: 'Zona Arcade',
        position: { x: -22, y: 5, z: -18 },
        color: 0x0acf83,
        cameraTarget: { x: -22, y: 0, z: -18 },
        cameraOffset: { x: 0, y: 28, z: 28 }
    },
    'zipline': {
        name: 'Sala de Juegos Virtuales',
        position: { x: 22, y: 5, z: -18 },
        color: 0xff7f32,
        cameraTarget: { x: 22, y: 0, z: -18 },
        cameraOffset: { x: 0, y: 28, z: 28 }
    },
    'hanging_bridge': {
        name: 'Zona Deportiva',
        position: { x: 26, y: 5, z: -2 },
        color: 0x00d2ff,
        cameraTarget: { x: 26, y: 0, z: -2 },
        cameraOffset: { x: 0, y: 28, z: 28 }
    },
    'climbing_wall': {
        name: 'Sala de Juegos',
        position: { x: -25, y: 5, z: 12 },
        color: 0xe0651b,
        cameraTarget: { x: -25, y: 0, z: 12 },
        cameraOffset: { x: 0, y: 28, z: 28 }
    },
    'extreme_swing': {
        name: 'Comedor',
        position: { x: 22, y: 5, z: 15 },
        color: 0xffb700,
        cameraTarget: { x: 22, y: 0, z: 15 },
        cameraOffset: { x: 0, y: 28, z: 28 }
    }
};

// Initial camera configurations (Looking down at the building map)
const initialCameraConfig = {
    position: { x: 0, y: 70, z: 70 },
    target: { x: 0, y: 0, z: 0 }
};

// Color profiles for Time of Day
const timeProfiles = {
    day: {
        skyColor: 0x87ceeb,
        ambientColor: 0xffffff,
        ambientIntensity: 0.9,
        dirLightColor: 0xffffff,
        dirLightIntensity: 1.5,
        dirLightPos: { x: 100, y: 150, z: 50 },
        fogColor: 0xe0f0ff,
        fogDensity: 0.0001,
        emissiveIntensity: 0.3
    },
    sunset: {
        skyColor: 0xff7f50,
        ambientColor: 0xffab76,
        ambientIntensity: 0.85,
        dirLightColor: 0xff4500,
        dirLightIntensity: 1.3,
        dirLightPos: { x: -100, y: 60, z: 20 },
        fogColor: 0xffccaa,
        fogDensity: 0.0001,
        emissiveIntensity: 0.6
    },
    night: {
        skyColor: 0x0b132b,
        ambientColor: 0x1c2541,
        ambientIntensity: 0.45,
        dirLightColor: 0x5bc0be,
        dirLightIntensity: 0.7,
        dirLightPos: { x: 50, y: 120, z: -50 },
        fogColor: 0x0b132b,
        fogDensity: 0.0001,
        emissiveIntensity: 1.2
    }
};

let currentProfile = 'day';

// Initialize the 3D Experience
function init3D() {
    const container = document.getElementById('three-container');
    if (!container) return;

    // Remove loading overlay after initialization
    const loadingEl = document.getElementById('canvas-loading');

    // Create Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(timeProfiles[currentProfile].skyColor);
    scene.fog = new THREE.FogExp2(timeProfiles[currentProfile].fogColor, timeProfiles[currentProfile].fogDensity);

    // Create Camera
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(initialCameraConfig.position.x, initialCameraConfig.position.y, initialCameraConfig.position.z);

    // Create Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // Create Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Prevent camera from going underground
    controls.minDistance = 20;
    controls.maxDistance = 220;
    controls.target.set(initialCameraConfig.target.x, initialCameraConfig.target.y, initialCameraConfig.target.z);

    // Set up lights
    setupLights();

    // Create Environment (terrain, river, trees, hills)
    createTerrain();
    // createRiver();
    // createEnvironmentDecorations();
    // createClouds();

    // Create Park attractions
    // buildParkAttractions();

    // Create Hover/Click Markers
    createActivityMarkers();

    // Setup Raycasting for Interactivity
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    container.addEventListener('mousemove', (event) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(interactiveAnchors, true);

        if (intersects.length > 0) {
            let hitObj = intersects[0].object;
            // Get parent group that contains key metadata
            while (hitObj && !hitObj.userData.key && hitObj.parent) {
                hitObj = hitObj.parent;
            }

            if (hitObj && hitObj.userData.key) {
                if (hoverTarget !== hitObj) {
                    if (hoverTarget) setAnchorHoverState(hoverTarget, false);
                    hoverTarget = hitObj;
                    setAnchorHoverState(hoverTarget, true);
                    document.body.style.cursor = 'pointer';
                }
            }
        } else {
            if (hoverTarget) {
                setAnchorHoverState(hoverTarget, false);
                hoverTarget = null;
                document.body.style.cursor = 'default';
            }
        }
    });

    container.addEventListener('click', (event) => {
        if (hoverTarget && hoverTarget.userData.key) {
            selectActivity(hoverTarget.userData.key);
        }
    });

    // Handle Window Resize
    window.addEventListener('resize', onWindowResize);

    // Fade out loading screen
    if (loadingEl) {
        gsap.to(loadingEl, { opacity: 0, duration: 0.5, onComplete: () => loadingEl.remove() });
    }

    // Start animation loop
    animate();
}

// Light configurations setup
function setupLights() {
    const profile = timeProfiles[currentProfile];

    // Ambient light
    lights.ambient = new THREE.AmbientLight(profile.ambientColor, profile.ambientIntensity);
    scene.add(lights.ambient);

    // Directional sunlight/moonlight
    lights.dir = new THREE.DirectionalLight(profile.dirLightColor, profile.dirLightIntensity);
    lights.dir.position.set(profile.dirLightPos.x, profile.dirLightPos.y, profile.dirLightPos.z);
    lights.dir.castShadow = true;
    
    // Set up shadow details
    lights.dir.shadow.mapSize.width = 2048;
    lights.dir.shadow.mapSize.height = 2048;
    lights.dir.shadow.camera.near = 0.5;
    lights.dir.shadow.camera.far = 300;
    
    const d = 100;
    lights.dir.shadow.camera.left = -d;
    lights.dir.shadow.camera.right = d;
    lights.dir.shadow.camera.top = d;
    lights.dir.shadow.camera.bottom = -d;
    lights.dir.shadow.bias = -0.0005;
    
    scene.add(lights.dir);
}

// Generates procedural terrain using displacement logic
function createTerrain() {
    const sizeX = 80;
    const sizeZ = 60;
    const geometry = new THREE.PlaneGeometry(sizeX, sizeZ);
    geometry.rotateX(-Math.PI / 2); // Make flat on the floor (y = 0)
    
    const textureLoader = new THREE.TextureLoader();
    const mapTexture = textureLoader.load('/static/portal/images/mapa_sala.jpg');
    
    // Ensure textures colors look correct
    mapTexture.encoding = THREE.sRGBEncoding;

    const material = new THREE.MeshStandardMaterial({
        map: mapTexture,
        roughness: 0.6,
        metalness: 0.1,
        flatShading: true
    });

    terrain = new THREE.Mesh(geometry, material);
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    scene.add(terrain);
    
    // Add simple floor boundary / border for premium look
    const borderGeo = new THREE.BoxGeometry(sizeX + 2, 1, sizeZ + 2);
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x141a21, roughness: 0.8 });
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.y = -0.6;
    scene.add(border);
}

// Creates the river mesh that runs in the middle of the valley
function createRiver() {
    const geometry = new THREE.PlaneGeometry(12, 200);
    geometry.rotateX(-Math.PI / 2);
    
    const material = new THREE.MeshStandardMaterial({
        color: 0x0088cc,
        roughness: 0.1,
        metalness: 0.8,
        transparent: true,
        opacity: 0.75,
        flatShading: true
    });
    
    river = new THREE.Mesh(geometry, material);
    river.position.y = 1.0; // Place slightly above the flat riverbed floor
    river.receiveShadow = true;
    scene.add(river);
}

// Generates procedural elements like trees and rock boulders
function createEnvironmentDecorations() {
    // Low-poly Tree geometries
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 3, 5);
    trunkGeo.translate(0, 1.5, 0); // Center at base
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d3319, roughness: 0.9, flatShading: true });
    
    const leavesGeo = new THREE.ConeGeometry(2, 4, 5);
    leavesGeo.translate(0, 4.5, 0);
    const leavesMat = new THREE.MeshStandardMaterial({ color: 0x1d5e30, roughness: 0.85, flatShading: true });

    // Plant trees across hills
    const terrainPos = terrain.geometry.attributes.position;
    const treeSpacing = 6;
    
    for (let i = 0; i < terrainPos.count; i += treeSpacing) {
        const x = terrainPos.getX(i);
        const y = terrainPos.getY(i);
        const z = terrainPos.getZ(i);
        
        // Only plant trees on higher slopes, away from riverbed
        if (y > 3 && y < 35 && Math.abs(x) > 15) {
            // Group to combine trunk & leaves
            const tree = new THREE.Group();
            
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            const leaves = new THREE.Mesh(leavesGeo, leavesMat);
            
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            leaves.castShadow = true;
            leaves.receiveShadow = true;
            
            tree.add(trunk);
            tree.add(leaves);
            
            // Randomize scales slightly
            const scale = 0.6 + Math.random() * 0.8;
            tree.scale.set(scale, scale, scale);
            
            // Position
            tree.position.set(x + (Math.random() - 0.5) * 2, y, z + (Math.random() - 0.5) * 2);
            scene.add(tree);
        }
    }

    // Add wooden fences along the riverbank
    const fenceGeo = new THREE.BoxGeometry(0.3, 1.5, 0.3);
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x6e503b, roughness: 0.9, flatShading: true });
    for (let z = -80; z < 80; z += 12) {
        // Left side fence
        const fenceL = new THREE.Mesh(fenceGeo, fenceMat);
        fenceL.position.set(-8, getTerrainHeight(-8, z), z);
        fenceL.castShadow = true;
        scene.add(fenceL);

        // Right side fence
        const fenceR = new THREE.Mesh(fenceGeo, fenceMat);
        fenceR.position.set(8, getTerrainHeight(8, z), z);
        fenceR.castShadow = true;
        scene.add(fenceR);
    }
}

// Procedural Clouds generation
function createClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xffffff),
        roughness: 0.95,
        metalness: 0.0,
        flatShading: true
    });
    
    // Create 6 cloud groups
    for (let c = 0; c < 6; c++) {
        const cloudGroup = new THREE.Group();
        
        // Random dimensions
        const numSpheres = 3 + Math.floor(Math.random() * 4);
        for (let s = 0; s < numSpheres; s++) {
            const radius = 2 + Math.random() * 3;
            const sphereGeo = new THREE.SphereGeometry(radius, 5, 5);
            const sphere = new THREE.Mesh(sphereGeo, cloudMat);
            
            // Random offset within group
            sphere.position.set(
                (Math.random() - 0.5) * 6,
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 4
            );
            cloudGroup.add(sphere);
        }
        
        // Randomize placement in the sky
        cloudGroup.position.set(
            (Math.random() - 0.5) * 160,
            40 + Math.random() * 15,
            (Math.random() - 0.5) * 160
        );
        
        // Custom scale
        const scale = 0.8 + Math.random() * 0.8;
        cloudGroup.scale.set(scale, scale, scale);
        
        // Attach random speed
        cloudGroup.userData = { speed: 0.05 + Math.random() * 0.08 };
        
        scene.add(cloudGroup);
        clouds.push(cloudGroup);
    }
}

// Utility to get height of terrain at coordinates
function getTerrainHeight(x, z) {
    return 0;
}

// Programmatic 3D modeling of attractions
function buildParkAttractions() {
    // 1. Zipline Towers & Cable
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x7a838f, roughness: 0.5, metalness: 0.7, flatShading: true });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.3, metalness: 0.9 });
    
    // Tower A (Left hill)
    const towerA = new THREE.Group();
    const legL = new THREE.Mesh(new THREE.BoxGeometry(1, 14, 1), towerMat);
    legL.position.set(-1.5, 7, 0);
    legL.rotation.z = -0.1;
    const legR = legL.clone();
    legR.position.set(1.5, 7, 0);
    legR.rotation.z = 0.1;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 1.2), towerMat);
    beam.position.set(0, 13.5, 0);
    towerA.add(legL, legR, beam);
    towerA.position.set(-30, getTerrainHeight(-30, 15), 15);
    towerA.castShadow = true;
    scene.add(towerA);
    
    // Tower B (Right hill)
    const towerB = towerA.clone();
    towerB.position.set(30, getTerrainHeight(30, 15), 15);
    scene.add(towerB);
    
    // Zipline Cable stretching across the river valley
    const cableVector = new THREE.Vector3().subVectors(
        new THREE.Vector3(30, getTerrainHeight(30, 15) + 13.5, 15), 
        new THREE.Vector3(-30, getTerrainHeight(-30, 15) + 13.5, 15)
    );
    const cableLen = cableVector.length();
    const cableGeo = new THREE.CylinderGeometry(0.1, 0.1, cableLen, 6);
    cableGeo.rotateZ(Math.PI / 2); // Orient horizontally
    
    const cable = new THREE.Mesh(cableGeo, cableMat);
    // Center point of towers
    cable.position.set(0, (getTerrainHeight(-30, 15) + getTerrainHeight(30, 15)) / 2 + 13.5, 15);
    // Align cable to face towers
    cable.lookAt(new THREE.Vector3(30, getTerrainHeight(30, 15) + 13.5, 15));
    scene.add(cable);

    // Zipline Trolley (orange box representing travel harness)
    const trolleyGeo = new THREE.BoxGeometry(1.2, 0.8, 0.8);
    const trolleyMat = new THREE.MeshStandardMaterial({ 
        color: new THREE.Color(0xff7f32), 
        emissive: new THREE.Color(0xff7f32),
        emissiveIntensity: 0.3,
        roughness: 0.5, 
        metalness: 0.6 
    });
    ziplineTrolley = new THREE.Mesh(trolleyGeo, trolleyMat);
    ziplineTrolley.castShadow = true;
    scene.add(ziplineTrolley);

    // 2. Canopy Walkway platforms and suspension
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3e2b, roughness: 0.9, flatShading: true });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc19a6b, roughness: 0.9 });
    
    const canopyCenter = attractionData.canopy.position;
    // Tree anchors for canopy
    for (let i = 0; i < 3; i++) {
        const offsetZ = i * 15 - 15;
        const platform = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 4), woodMat);
        platform.position.set(canopyCenter.x, getTerrainHeight(canopyCenter.x, canopyCenter.z + offsetZ) + 10, canopyCenter.z + offsetZ);
        platform.castShadow = true;
        platform.receiveShadow = true;
        scene.add(platform);
        
        // Ropes linking platforms
        if (i < 2) {
            const ropeGeo = new THREE.CylinderGeometry(0.05, 0.05, 15, 4);
            ropeGeo.rotateX(Math.PI / 2);
            const rope1 = new THREE.Mesh(ropeGeo, ropeMat);
            const rope2 = rope1.clone();
            
            const ropeHeight = getTerrainHeight(canopyCenter.x, canopyCenter.z + offsetZ) + 10;
            rope1.position.set(canopyCenter.x - 1.5, ropeHeight + 1, canopyCenter.z + offsetZ + 7.5);
            rope2.position.set(canopyCenter.x + 1.5, ropeHeight + 1, canopyCenter.z + offsetZ + 7.5);
            
            scene.add(rope1, rope2);
        }
    }

    // 3. Hanging Bridge
    const bridgeCenter = attractionData.hanging_bridge.position;
    // Anchor stations
    const stationGeo = new THREE.BoxGeometry(5, 2, 5);
    const stationA = new THREE.Mesh(stationGeo, woodMat);
    stationA.position.set(bridgeCenter.x, getTerrainHeight(bridgeCenter.x, bridgeCenter.z - 15) + 1, bridgeCenter.z - 15);
    stationA.castShadow = true;
    scene.add(stationA);

    const stationB = new THREE.Mesh(stationGeo, woodMat);
    stationB.position.set(bridgeCenter.x, getTerrainHeight(bridgeCenter.x, bridgeCenter.z + 15) + 1, bridgeCenter.z + 15);
    stationB.castShadow = true;
    scene.add(stationB);

    // Bridge Slats
    const slatGeo = new THREE.BoxGeometry(3, 0.2, 0.8);
    const bridgeLength = 30;
    const startY = getTerrainHeight(bridgeCenter.x, bridgeCenter.z - 15) + 2;
    const endY = getTerrainHeight(bridgeCenter.x, bridgeCenter.z + 15) + 2;
    
    for (let step = 1; step < 15; step++) {
        const fraction = step / 15;
        const zPos = (bridgeCenter.z - 15) + (fraction * bridgeLength);
        
        // Catenary sag curve
        const sag = Math.sin(fraction * Math.PI) * 2.5;
        const yPos = startY + (fraction * (endY - startY)) - sag;
        
        const slat = new THREE.Mesh(slatGeo, woodMat);
        slat.position.set(bridgeCenter.x, yPos, zPos);
        slat.castShadow = true;
        scene.add(slat);
    }

    // 4. Climbing Wall Monolith
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x48515c, roughness: 0.9, flatShading: true });
    const wallCenter = attractionData.climbing_wall.position;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 16, 3), stoneMat);
    wall.position.set(wallCenter.x, getTerrainHeight(wallCenter.x, wallCenter.z) + 8, wallCenter.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    
    // Colored holds
    const colors = [0xff4a5a, 0x0acf83, 0xff7f32, 0x00d2ff, 0xffb700];
    const holdGeo = new THREE.SphereGeometry(0.2, 4, 4);
    for (let h = 0; h < 25; h++) {
        const holdMat = new THREE.MeshBasicMaterial({ color: colors[h % colors.length] });
        const hold = new THREE.Mesh(holdGeo, holdMat);
        
        // Distribute holds on front face of climbing wall
        const offX = (Math.random() - 0.5) * 6;
        const offY = (Math.random() - 0.5) * 12 + 8;
        const offZ = 1.6;
        
        hold.position.set(wallCenter.x + offX, getTerrainHeight(wallCenter.x, wallCenter.z) + offY, wallCenter.z + offZ);
        scene.add(hold);
    }

    // 5. Extreme Swing Model
    const swingCenter = attractionData.extreme_swing.position;
    const swingHeight = getTerrainHeight(swingCenter.x, swingCenter.z);
    
    // Support posts (wooden frames)
    const postGeo = new THREE.CylinderGeometry(0.3, 0.4, 15, 6);
    postGeo.rotateX(0.1); // Tilted forward
    const postL = new THREE.Mesh(postGeo, woodMat);
    postL.position.set(swingCenter.x - 3, swingHeight + 7.5, swingCenter.z);
    postL.castShadow = true;
    
    const postR = postL.clone();
    postR.position.set(swingCenter.x + 3, swingHeight + 7.5, swingCenter.z);
    
    // Top crossbar
    const barGeo = new THREE.CylinderGeometry(0.3, 0.3, 8, 6);
    barGeo.rotateZ(Math.PI / 2);
    const crossbar = new THREE.Mesh(barGeo, woodMat);
    crossbar.position.set(swingCenter.x, swingHeight + 14.8, swingCenter.z);
    crossbar.castShadow = true;
    
    scene.add(postL, postR, crossbar);
    
    // Ropes and seat
    const swingGroup = new THREE.Group();
    swingGroup.position.set(swingCenter.x, swingHeight + 14.8, swingCenter.z);
    swingGroup.name = 'swing_mechanism';
    
    const ropeL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 12, 4), ropeMat);
    ropeL.position.set(-1.8, -6, 0);
    const ropeR = ropeL.clone();
    ropeR.position.set(1.8, -6, 0);
    
    const seat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 1.2), woodMat);
    seat.position.set(0, -12, 0);
    seat.castShadow = true;
    
    swingGroup.add(ropeL, ropeR, seat);
    scene.add(swingGroup);
}

// Generates floating 3D anchors indicating click paths
function createActivityMarkers() {
    Object.keys(attractionData).forEach(key => {
        const data = attractionData[key];
        
        // Anchor Group
        const anchorGroup = new THREE.Group();
        anchorGroup.position.set(data.position.x, data.position.y + 6, data.position.z);
        anchorGroup.userData = { key: key };
        
        // Rotating Diamond (Octahedron)
        const diamondGeo = new THREE.OctahedronGeometry(1.6, 0);
        const diamondMat = new THREE.MeshStandardMaterial({
            color: data.color,
            emissive: data.color,
            emissiveIntensity: timeProfiles[currentProfile].emissiveIntensity,
            roughness: 0.1,
            metalness: 0.9,
            flatShading: true
        });
        
        const diamond = new THREE.Mesh(diamondGeo, diamondMat);
        diamond.name = 'diamond';
        diamond.castShadow = true;
        anchorGroup.add(diamond);
        
        // Base ring
        const ringGeo = new THREE.TorusGeometry(2.0, 0.15, 6, 24);
        ringGeo.rotateX(Math.PI / 2);
        const ringMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.3,
            metalness: 0.8
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.name = 'ring';
        anchorGroup.add(ring);
        
        scene.add(anchorGroup);
        interactiveAnchors.push(anchorGroup);
    });
}

// Updates hover effects on raycasted targets
function setAnchorHoverState(anchor, isHovered) {
    const diamond = anchor.getObjectByName('diamond');
    const ring = anchor.getObjectByName('ring');
    
    if (isHovered) {
        gsap.to(diamond.scale, { x: 1.4, y: 1.4, z: 1.4, duration: 0.3, ease: "power2.out" });
        gsap.to(diamond.material, { emissiveIntensity: 1.5, duration: 0.3 });
        gsap.to(ring.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.3, ease: "power2.out" });
    } else {
        gsap.to(diamond.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 0.3, ease: "power2.out" });
        gsap.to(diamond.material, { emissiveIntensity: timeProfiles[currentProfile].emissiveIntensity, duration: 0.3 });
        gsap.to(ring.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 0.3, ease: "power2.out" });
    }
}

// Smooth transitions of camera and opens sidebar drawer
function selectActivity(key) {
    const data = attractionData[key];
    if (!data) return;
    
    activeTarget = key;
    
    // Camera Focus Target transition
    const targetY = data.cameraTarget.y;
    gsap.to(controls.target, {
        x: data.cameraTarget.x,
        y: targetY,
        z: data.cameraTarget.z,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => controls.update()
    });
    
    // Camera Position transition
    gsap.to(camera.position, {
        x: data.cameraTarget.x + data.cameraOffset.x,
        y: targetY + data.cameraOffset.y,
        z: data.cameraTarget.z + data.cameraOffset.z,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => controls.update()
    });

    // Request detail via AJAX/API
    const url = API_DETAIL_URL_TEMPLATE.replace('SLUG', key);
    
    fetch(url)
        .then(response => {
            if (!response.ok) throw new Error("Error cargando detalles");
            return response.json();
        })
        .then(data => {
            // Populate Drawer content
            document.getElementById('drawer-title').textContent = data.name;
            document.getElementById('drawer-difficulty').textContent = data.difficulty;
            document.getElementById('drawer-duration').textContent = data.duration;
            document.getElementById('drawer-price').textContent = parseFloat(data.price).toFixed(2);
            document.getElementById('drawer-description').textContent = data.description;
            document.getElementById('drawer-details').textContent = data.details;
            
            // Format safety instructions split by newlines into bullet points
            const safetyHTML = data.safety_info.split('\n')
                .filter(line => line.trim() !== '')
                .map(line => `<li><i class="fa-solid fa-triangle-exclamation"></i> ${line}</li>`)
                .join('');
            document.getElementById('drawer-safety').innerHTML = `<ul class="drawer-safety-list">${safetyHTML}</ul>`;
            
            // Apply Drawer background image
            document.getElementById('drawer-image-bg').style.backgroundImage = `url('${data.image_url}')`;
            
            // Setup Booking link
            document.getElementById('drawer-booking-btn').href = `${BOOKING_URL_BASE}?activity=${data.key}`;

            // Adjust Difficulty badge color
            const diffTag = document.getElementById('drawer-difficulty');
            diffTag.className = 'difficulty-tag'; // Reset
            if (data.difficulty.toLowerCase().includes('dif')) {
                diffTag.classList.add('diff-hard');
            } else if (data.difficulty.toLowerCase().includes('mod') || data.difficulty.toLowerCase().includes('med')) {
                diffTag.classList.add('diff-medium');
            } else {
                diffTag.classList.add('diff-easy');
            }
            
            // Open the slide-out drawer
            document.getElementById('activity-drawer').classList.add('open');
        })
        .catch(err => {
            console.error(err);
        });
}

// Reset camera to full overview position
function resetCamera() {
    activeTarget = null;
    
    // Close sidebar drawer
    document.getElementById('activity-drawer').classList.remove('open');
    
    gsap.to(controls.target, {
        x: initialCameraConfig.target.x,
        y: initialCameraConfig.target.y,
        z: initialCameraConfig.target.z,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => controls.update()
    });
    
    gsap.to(camera.position, {
        x: initialCameraConfig.position.x,
        y: initialCameraConfig.position.y,
        z: initialCameraConfig.position.z,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => controls.update()
    });
}

// Update light setups for Day/Sunset/Night changes
function transitionTimeTo(timeKey) {
    if (timeKey === currentProfile) return;
    
    const profile = timeProfiles[timeKey];
    if (!profile) return;
    
    currentProfile = timeKey;
    
    // Animate Clear Background color and Fog colors
    gsap.to(scene.background, {
        r: ((profile.skyColor >> 16) & 255) / 255,
        g: ((profile.skyColor >> 8) & 255) / 255,
        b: (profile.skyColor & 255) / 255,
        duration: 1.5
    });
    
    const targetFogColor = new THREE.Color(profile.fogColor);
    gsap.to(scene.fog.color, {
        r: targetFogColor.r,
        g: targetFogColor.g,
        b: targetFogColor.b,
        duration: 1.5
    });
    gsap.to(scene.fog, {
        density: profile.fogDensity,
        duration: 1.5
    });
    
    // Animate lights values
    const targetAmbientColor = new THREE.Color(profile.ambientColor);
    gsap.to(lights.ambient.color, {
        r: targetAmbientColor.r,
        g: targetAmbientColor.g,
        b: targetAmbientColor.b,
        duration: 1.5
    });
    gsap.to(lights.ambient, {
        intensity: profile.ambientIntensity,
        duration: 1.5
    });
    
    const targetDirColor = new THREE.Color(profile.dirLightColor);
    gsap.to(lights.dir.color, {
        r: targetDirColor.r,
        g: targetDirColor.g,
        b: targetDirColor.b,
        duration: 1.5
    });
    gsap.to(lights.dir, {
        intensity: profile.dirLightIntensity,
        duration: 1.5
    });
    
    gsap.to(lights.dir.position, {
        x: profile.dirLightPos.x,
        y: profile.dirLightPos.y,
        z: profile.dirLightPos.z,
        duration: 1.5
    });
    
    // Update marker emission glows
    interactiveAnchors.forEach(anchor => {
        const diamond = anchor.getObjectByName('diamond');
        gsap.to(diamond.material, {
            emissiveIntensity: profile.emissiveIntensity,
            duration: 1.5
        });
    });
}

// Window resize viewport callback
function onWindowResize() {
    const container = document.getElementById('three-container');
    if (!container) return;
    
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// Animation render loop
function animate() {
    requestAnimationFrame(animate);
    
    const elapsedTime = clock.getElapsedTime();
    
    // Animate interactive markers (rotation and floating bounce)
    interactiveAnchors.forEach(anchor => {
        const diamond = anchor.getObjectByName('diamond');
        const ring = anchor.getObjectByName('ring');
        
        // Spin diamond
        if (hoverTarget === anchor) {
            diamond.rotation.y += 0.05;
            diamond.rotation.x += 0.02;
        } else {
            diamond.rotation.y += 0.015;
        }
        
        // Sinusoidal bounce
        const data = attractionData[anchor.userData.key];
        anchor.position.y = (data.position.y + 6) + Math.sin(elapsedTime * 2.0 + (data.position.x * 0.1)) * 0.4;
        
        // Counter rotate/tilt rings
        ring.rotation.z = elapsedTime * 0.4;
    });
    
    // Flow/wobble river vertices slightly to simulate water movement
    if (river) {
        const pos = river.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            
            // Apply wave height offset
            const wave = Math.sin(x * 0.5 + elapsedTime * 1.5) * Math.cos(z * 0.2 + elapsedTime * 2.0) * 0.15;
            pos.setY(i, wave + 1.0); // Keep base height at 1.0
        }
        river.geometry.computeVertexNormals();
        river.geometry.attributes.position.needsUpdate = true;
    }
    
    // Animate zipline trolley
    if (ziplineTrolley) {
        const startPos = new THREE.Vector3(-30, getTerrainHeight(-30, 15) + 13.5, 15);
        const endPos = new THREE.Vector3(30, getTerrainHeight(30, 15) + 13.5, 15);
        
        const cycleDuration = 8; // 8 seconds total cycle
        const activeDuration = 5; // 5 seconds active crossing
        const t = (elapsedTime % cycleDuration);
        
        if (t < activeDuration) {
            const fraction = t / activeDuration;
            ziplineTrolley.position.lerpVectors(startPos, endPos, fraction);
            // Move slightly lower (catenary sag) in the middle
            const sag = Math.sin(fraction * Math.PI) * 0.8;
            ziplineTrolley.position.y -= sag;
            ziplineTrolley.visible = true;
        } else {
            // Keep at end during wait/reset phase
            ziplineTrolley.position.copy(startPos);
            ziplineTrolley.visible = false;
        }
    }

    // Animate clouds moving slowly across the sky
    clouds.forEach(cloud => {
        cloud.position.x += cloud.userData.speed;
        // Wrap around boundary
        if (cloud.position.x > 110) {
            cloud.position.x = -110;
            cloud.position.z = (Math.random() - 0.5) * 160;
        }
    });

    // Animate extreme swing
    const swingMech = scene.getObjectByName('swing_mechanism');
    if (swingMech) {
        swingMech.rotation.x = Math.sin(elapsedTime * 1.5) * 0.5;
    }
    
    controls.update();
    renderer.render(scene, camera);
}

// Document Bindings
document.addEventListener('DOMContentLoaded', () => {
    // Nav menu toggling on mobile
    const toggleBtn = document.getElementById('nav-toggle');
    const mainNav = document.getElementById('main-nav');
    
    if (toggleBtn && mainNav) {
        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            mainNav.classList.toggle('open');
            const icon = toggleBtn.querySelector('i');
            if (mainNav.classList.contains('open')) {
                icon.className = 'fa-solid fa-xmark';
            } else {
                icon.className = 'fa-solid fa-bars';
            }
        });
        
        // Close menu clicking outside
        document.addEventListener('click', (e) => {
            if (mainNav.classList.contains('open') && !mainNav.contains(e.target) && e.target !== toggleBtn) {
                mainNav.classList.remove('open');
                toggleBtn.querySelector('i').className = 'fa-solid fa-bars';
            }
        });
    }

    // Initialize 3D on landing page
    if (document.getElementById('three-container')) {
        init3D();
        
        // Reset Cam Button
        const resetBtn = document.getElementById('btn-reset-cam');
        if (resetBtn) {
            resetBtn.addEventListener('click', resetCamera);
        }
        
        // Close Drawer Button
        const closeBtn = document.getElementById('drawer-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                document.getElementById('activity-drawer').classList.remove('open');
            });
        }
        
        // Time controls click actions
        const timeButtons = document.querySelectorAll('.btn-time');
        timeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                timeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                const timeValue = btn.getAttribute('data-time');
                transitionTimeTo(timeValue);
            });
        });

        // "Ver en 3D" cards buttons handler
        const exploreButtons = document.querySelectorAll('.btn-explore-3d');
        exploreButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-key');
                // Scroll up smoothly to 3D section
                document.getElementById('three-section').scrollIntoView({ behavior: 'smooth' });
                // Delay target selection slightly to let scroll finish
                setTimeout(() => {
                    selectActivity(key);
                }, 500);
            });
        });
    }
});
