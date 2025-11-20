// THREE.JS ES MODULE IMPORTS via importmap
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { gsap } from "gsap";

// Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);
camera.position.set(0, 0, 2);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0xffffff, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputEncoding = THREE.sRGBEncoding;
document.getElementById("viewer-container").appendChild(renderer.domElement);

// OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.5;
controls.maxDistance = 4;

// HDR Environment
const rgbeLoader = new RGBELoader();
rgbeLoader.load("hdr/studio_small.hdr", (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
});

// GLB Model Loader
const loader = new GLTFLoader();
let model;
let ringMaterials = [];
let diamondMaterials = [];

loader.load("models/ring.glb", (gltf) => {
    model = gltf.scene;

    // Traverse the model to find and modify materials
    model.traverse((child) => {
        if (child.isMesh && child.material) {
            // Identify ring materials (exclude diamond/materials that look like gem)
            if (!child.name.includes('diamond') && !child.name.includes('gem')) {
                ringMaterials.push(child.material);

                // Make ring materials metal-like for realism
                if (child.material.isMeshStandardMaterial) {
                    child.material.metalness = 0.9;
                    child.material.roughness = 0.3;
                }
            } else if (child.name.includes('diamond') || child.name.includes('gem')) {
                diamondMaterials.push(child.material);

                // Make diamond materials gem-like for realism
                if (child.material.isMeshStandardMaterial) {
                    child.material.metalness = 0.0;
                    child.material.roughness = 0.1;
                    child.material.transparent = true;
                    child.material.opacity = 0.9;
                }
            }
        }
    });

    // Center model
    const box = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    box.getCenter(center);
    model.position.sub(center);

    // Scale model
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 1.5 / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(scale);

    scene.add(model);

    // GSAP Animation: Slow continuous rotation
    gsap.to(model.rotation, {
        y: model.rotation.y + Math.PI * 2,
        duration: 20,
        repeat: -1,
        ease: "none",
    });

    // Set initial colors
    changeRingColor('#FFD700');
    changeDiamondColor('#ffffff');
});

// Function to change ring color
function changeRingColor(color) {
    ringMaterials.forEach((material) => {
        if (material.isMeshStandardMaterial) {
            material.color.setStyle(color);
            material.needsUpdate = true;
        }
    });
}

// Function to change diamond color
function changeDiamondColor(color) {
    diamondMaterials.forEach((material) => {
        if (material.isMeshStandardMaterial) {
            material.color.setStyle(color);
            material.needsUpdate = true;
        }
    });
}

// Color selector functionality
document.addEventListener('DOMContentLoaded', () => {
    // Ring color buttons
    const ringColorButtons = document.querySelectorAll('.ring-color');
    ringColorButtons.forEach((button) => {
        button.addEventListener('click', () => {
            // Remove selected class from ring buttons
            ringColorButtons.forEach(btn => btn.classList.remove('selected'));
            // Add selected class to clicked button
            button.classList.add('selected');
            // Change ring color
            const color = button.getAttribute('data-color');
            changeRingColor(color);
        });
    });

    // Diamond color buttons
    const diamondColorButtons = document.querySelectorAll('.diamond-color');
    diamondColorButtons.forEach((button) => {
        button.addEventListener('click', () => {
            // Remove selected class from diamond buttons
            diamondColorButtons.forEach(btn => btn.classList.remove('selected'));
            // Add selected class to clicked button
            button.classList.add('selected');
            // Change diamond color
            const color = button.getAttribute('data-color');
            changeDiamondColor(color);
        });
    });
});

// Animation Loop
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

// Scroll to model on customize button click
document.querySelector('.customize').addEventListener('click', () => {
    document.querySelector('.viewer-section').scrollIntoView({ behavior: 'smooth' });
});
