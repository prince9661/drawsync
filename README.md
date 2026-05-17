# 🎨 DrawSync: Project Overview & Interview Guide

This guide breaks down every aspect of **DrawSync** so you can confidently explain the project line by line during your interview.

---

## 1. What is DrawSync?
**DrawSync** is a real-time, collaborative whiteboard web application. It allows multiple users to join a "room" and draw on a shared infinite canvas simultaneously. Any stroke drawn, moved, or deleted by one user is instantly synchronized across all other users in that room.

---

## 2. Technology Stack
**Frontend:**
*   **React 19 & Vite:** For building a fast, modern UI.
*   **Zustand:** For lightweight, fast global state management (handles tools, colors, authentication, and room data).
*   **Tailwind CSS (v4) & Vanilla CSS Variables:** Used for styling and building a seamless Dark/Light mode toggle.
*   **Canvas API (HTML5):** Used for rendering all strokes, grids, and shapes natively for high performance.
*   **Socket.io-client:** Establishes a persistent WebSocket connection to the server for real-time collaboration.

**Backend:**
*   **Node.js & Express:** Provides the REST API for user authentication and room management.
*   **MongoDB & Mongoose:** Stores users, rooms, and all drawing strokes persistently.
*   **Socket.io:** Handles the real-time event broadcasting (when someone draws, it broadcasts the stroke to everyone else).
*   **JWT (JSON Web Tokens):** For secure user authentication.

---

## 3. Key Architectures & Features

### A. Infinite Canvas (Pan & Zoom)
Instead of a fixed-size canvas, DrawSync provides an infinite canvas.
*   **How it works:** We maintain a `transform` state consisting of `x`, `y` (for panning), and `scale` (for zooming).
*   When a user pans (holds spacebar + drags), we update the `x` and `y` translation.
*   When a user scrolls to zoom, we update the `scale`.
*   Before drawing anything on the HTML5 Canvas, we apply `ctx.translate(x, y)` and `ctx.scale(scale, scale)`. This shifts the "camera" over the infinite virtual world.

### B. Real-Time Collaboration (Socket.io)
When a user draws a line, we don't just send pixels. We send the **mathematical points** (X and Y coordinates) of the stroke.
*   **Drawing a stroke:** As the user drags the mouse, we collect `{x, y}` points. On mouse up, we emit a `stroke:add` event to the backend.
*   **Backend broadcasting:** The Node.js server receives this stroke, saves it to MongoDB, and immediately broadcasts it to all other users in that specific `roomId`.
*   **Receiving a stroke:** The other clients receive the socket event, add the new stroke to their local array, and React triggers a re-render of the canvas.

### C. Undo / Redo & History Tracking
We implemented a robust undo/redo system.
*   We maintain an `undoStack` array. When a user clicks "Undo", we remove the last stroke they drew, push it to the `undoStack`, and emit a `stroke:delete` event to the server.
*   If they click "Redo", we pop the stroke from the `undoStack`, restore it to the main canvas, and emit a `stroke:add` event.

### D. Smart Dark/Light Mode Theme
Instead of using fixed CSS classes, we implemented a custom CSS variable system.
*   In `index.css`, we define variables like `--ui-bg` and `--ui-text`.
*   When the user toggles the theme, Zustand sets a `data-theme="light"` attribute on the `<html>` root.
*   All components (Sidebar, Toolbar, Topbar) instantly adapt.
*   **Canvas Adaptation:** The Canvas dynamically redraws strokes. For example, if a user drew a black stroke on a white background, and switches to dark mode, the app automatically maps that black stroke to white so it remains visible.

### E. Smart Sticky Notes
*   We use a custom algorithm to calculate the perceived brightness of the selected color (`colorUtils.js`).
*   When placing a sticky note, the text inside automatically becomes either dark or light to ensure perfect contrast against the sticky note's background color.
*   The default color for sticky notes automatically snaps to yellow (`#fbbf24`) when selected for a great UX.

### F. Online & Offline Users Presence
*   The sidebar fetches all users who have ever joined the project from MongoDB (`roomMembers`).
*   It also tracks live users via Socket.io (`activeMembers`).
*   By comparing the two lists, the sidebar dynamically shows who is currently "Active" (with a pulsing green dot) and who is "Offline" (greyed out).

---

## 4. How the Data Flows (Step-by-Step Example)
**Scenario: User A draws a rectangle.**
1.  User A selects the Rectangle tool. Zustand updates the global state.
2.  User A clicks and drags on the canvas. The `onPointerDown`, `onPointerMove`, and `onPointerUp` events in `Canvas.jsx` calculate the start and end coordinates.
3.  The frontend creates a `stroke` object containing the tool type (`rect`), color, size, and coordinates.
4.  The frontend emits `socket.emit('stroke:add', stroke)` and saves it locally so it renders instantly (optimistic UI).
5.  The backend (`socket/socket.js`) receives the event, attaches the User ID, saves the stroke to MongoDB, and emits it to the room.
6.  User B's frontend receives the `stroke:add` event, adds it to their Zustand store, and their Canvas redraws, showing User A's rectangle instantly.

---

## 5. Potential Interview Questions to Prepare For

*   **"Why did you use Zustand instead of Redux?"**
    *   *Answer:* Zustand is much lighter, has zero boilerplate, and prevents unnecessary re-renders. It's perfect for a highly interactive app like a whiteboard where state changes (like mouse coordinates or colors) happen 60 times a second.
*   **"How do you handle canvas performance with hundreds of strokes?"**
    *   *Answer:* We only redraw the canvas when necessary (using `requestAnimationFrame`). We also clear the canvas and redraw the mathematical paths instead of saving huge pixel data arrays.
*   **"How do you ensure strokes aren't duplicated over sockets?"**
    *   *Answer:* Every stroke is assigned a unique `nanoid`. When receiving a socket event, the frontend checks if a stroke with that ID already exists before adding it.

---
*Good luck with your interview! You built a robust, real-time application with excellent state management and modern CSS architectures.*
