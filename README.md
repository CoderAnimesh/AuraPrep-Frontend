<!-- Frontend Header Banner -->
<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=rect&color=gradient&customColorList=1,15,30&height=180&section=header&text=AuraPrep%20Frontend%20%E2%9C%A8&fontSize=50&fontColor=ffffff&animation=fadeIn" width="100%" alt="AuraPrep Frontend Banner"/>

  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.herokuapp.com/?lines=React+19+%2B+Vite+8+%2B+TypeScript;Interactive+3D+Visuals+with+Three.js;Dynamic+Animations+with+Framer+Motion+%26+GSAP;Responsive+Glassmorphism+UI+Design%E2%9C%A8&center=true&width=550&height=40&color=818CF8&vCenter=true&size=19" alt="Frontend Typing SVG"/>
  </a>

  <p align="center">
    <img src="https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19"/>
    <img src="https://img.shields.io/badge/Vite-8.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
    <img src="https://img.shields.io/badge/Three.js-0.185-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js"/>
    <img src="https://img.shields.io/badge/Framer--Motion-12.0-E7008A?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion"/>
  </p>
</div>

---

## 🎨 Frontend Overview

The **AuraPrep Frontend** is a cutting-edge web user interface built with **React 19**, **Vite**, and **TypeScript**. Designed with state-of-the-art aesthetics, micro-interactions, smooth glassmorphism layers, and 3D visual graphics using **Three.js** and **GSAP**.

---

## 🌟 Key Visual & UI Features

- 🃏 **Interactive Flashcard Decks**: Spaced repetition flashcards powered by **Framer Motion** flip animations.
- 🎯 **Real-time Quiz Suite**: Instant question checking, math formula rendering, and score telemetry.
- 🎨 **Glassmorphism Design System**: Modern dark-mode palette with subtle glowing gradients and backdrop blur.
- 🧊 **3D Graphic Elements**: Built with **Three.js** canvas components for immersive studying sessions.
- 📱 **Mobile & Desktop Responsive**: Fluid flex and grid layouts tailored for every screen size.

---

## 🛠️ Tech Stack

- **Core**: React 19, TypeScript, Vite
- **Routing**: React Router DOM v7
- **Styling**: Styled Components, Vanilla CSS Tokens
- **Animations**: Framer Motion, GSAP
- **3D Renderers**: Three.js (`@types/three`)
- **Icons**: Lucide React (`lucide-react`)

---

## ⚡ Getting Started

```bash
# 1. Install packages
npm install

# 2. Run local Vite dev server
npm run dev

# 3. Build production bundle
npm run build

# 4. Preview production build locally
npm run preview
```

> Dev server launches at: **`http://localhost:5173`**

---

## 🌐 API Server Connection

The client communicates with the backend REST server (default `http://localhost:5000/api`). You can verify backend availability via the keep-alive health endpoint:

```ts
fetch('http://localhost:5000/health')
  .then(res => res.json())
  .then(data => console.log('Backend Status:', data.status));
```

---

<div align="center">
  <sub>AuraPrep UI — Crafting the Future of GRE Preparation.</sub>
</div>
