Build a mobile-first, real-time web application called "Virtual Photobooth" — a cozy, private photobooth designed for two long-distance partners to take a 4-photo strip together from two separate phones using their live cameras.

### 1. Core Concept & Privacy
- Two phones connect in a private room via a shareable link.
- No login, no signup, and no external database required.
- Privacy-first: All photos are processed strictly client-side in the browser (using HTML5 Canvas) and are never uploaded to or stored on a server.

### 2. Tech Stack & Zero-Config Real-Time Architecture
- Frontend: Next.js (or React + Vite) with Tailwind CSS and Lucide icons.
- Zero-Config 2-Phone Connection: Use PeerJS (WebRTC) with the public PeerJS cloud signaling server so the app works out-of-the-box with zero API keys or backend setup (no Firebase, no Supabase).
  - Creator generates a unique Room ID used as their PeerJS ID (e.g., `vp-[randomId]`) and shares the invite link `/booth/[roomId]`.
  - Partner connects directly to the creator's Peer ID using both a PeerJS **MediaConnection** (for live two-way video streaming) and a **DataConnection** (for syncing names, countdown triggers, filter changes, pose prompts, and exchanging final high-resolution captured frames).
- Mobile Camera Compatibility: Ensure proper `getUserMedia` handling for iOS Safari and Android Chrome with `playsInline`, `muted` on local video, and a mirror/flip toggle.
- Strip Rendering: HTML5 Canvas API to composite the 4 paired photos, apply filters, draw template graphics/borders/barcodes, render custom text, and export high-resolution PNGs.

### 3. Visual Aesthetic & UI Theme
- Language: Clean, warm, romantic English throughout.
- Aesthetic: Cozy retro-vintage photobooth.
- Color palette: Warm cream/off-white background (#FFF7F2), deep charcoal text (#222222), romantic coral-red/rose accents (#E63946 / #FF6B81), soft pastel highlights, and rounded pill buttons with subtle shadows.
- Animated photobooth curtain graphic on the landing/waiting screen that smoothly "opens" when the partner joins.
- Smooth transitions, subtle floating heart animations, and camera shutter flash/sound effects.

### 4. Step-by-Step User Flow

**Screen 1: Landing Page**
- Cute illustrated photobooth header with curtains.
- Title: "Virtual Photobooth"
- Tagline: "One photobooth, two phones."
- Input field: "Your name" (generic placeholder, e.g., "Enter your name").
- Primary button: "Create our booth".
- Footer note: "Free, no login. Photos stay only on your phones."

**Screen 2: Waiting / Invite Screen**
- Displays the generated room URL (`/booth/[roomId]`).
- Shows the closed photobooth curtains with status: "Waiting for your partner — curtains open as soon as they arrive."
- Two buttons:
  1. "Send on WhatsApp" (opens `wa.me` with a pre-filled invite message + room link).
  2. "Copy link" (with a "Copied!" toast confirmation).
- Automatically transitions to Screen 4 with a curtain-opening animation once the partner connects.

**Screen 3: Partner Join Screen (when opening the invite link)**
- Displays: "[Creator Name] is waiting for you in the photobooth."
- Input field: "Your name" (generic placeholder, e.g., "Enter your name").
- Button: "Step inside".

**Screen 4: Live Dual-Camera Photobooth**
- Stacked vertical split-screen showing both partners' live camera feeds with corner name tags and subtle heart overlays.
- Quick filter selector strip right below the video (Fresh, Flash, Film, Rosy, Mono).
- Primary button: "Start photo" (syncs across both phones via DataConnection).
- Automated 4-Shot Sequence:
  - Between each shot, display a cute pose prompt overlay:
    - Shot 1: "Look at each other"
    - Shot 2: "Bring your heads together"
    - Shot 3: "Blow a flying kiss"
    - Shot 4: "Goofy faces / Big smile"
  - Synchronized 3-2-1 countdown with shutter flash animation and click sound (using Web Audio API so no external audio file is needed).
  - Captures both frames simultaneously and merges them side-by-side into 4 paired photos.

**Screen 5: Strip Customization Studio**
- Live preview of the photo strip at the top.
- Horizontal scrollable template selector:
  1. **Four Cut** (classic vertical strip with coral/pink border)
  2. **Digicam** (retro digital camera frame)
  3. **Film** (35mm film strip with sprockets)
  4. **Boarding Pass** (cute airline ticket style showing City A code → City B code, passenger names, date/time, and a decorative barcode)
  5. **Soft Mono** (minimalist black & white editorial look)
  6. **Cover Couple** (magazine cover style with bold title)
  7. **On Call** (video-call screenshot aesthetic)
- Filter selector (Fresh, Flash, Film, Rosy, Mono) applied live to the canvas.
- "Add your touch" fields:
  - Custom caption line (placeholder: "Our next photo, from the same place")
  - Partner 1 City & Partner 2 City (auto-generates 3-letter airport/city codes for the Boarding Pass template)
  - Date & Time stamp.
- Primary button: "Print two copies".

**Screen 6: Reveal & Save Screen**
- Animated "printing" reveal showing the finished photo strip sliding out of a slot.
- Toggle or side-by-side view for "[Name 1]'s copy" and "[Name 2]'s copy".
- Buttons: "Save strip" (downloads high-res PNG to device) and "Share" (uses Web Share API on mobile).
- Option to "Take another strip".

### 5. Edge Cases & Polish
- Handle camera permission denials gracefully with clear, friendly instructions.
- Show a "Reconnecting..." state if one partner's network flickers.
- Keep the code modular, clean, and ready for instant deployment on Vercel (HTTPS is required for mobile camera access).
- Start by scaffolding the project structure, installing PeerJS and Tailwind/Lucide, building the UI screens, wiring up the WebRTC room sync, and then implementing the Canvas strip generator.