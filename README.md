# Islandwright — Shape Your Own Nation

Name a country, design an island city in 3D, then watch your citizens live there for 10 years.

## Run

```bash
git clone https://github.com/SilverArrowARS3719/Islandwright.git
cd Islandwright
npm install
npm run dev
```

Open the URL Vite prints (e.g. http://localhost:5173).

## How to play
- **Design**: pick buildings from the dock and click the map. Drag to draw roads (street, avenue, expressway, bridge over water); trees paint by dragging. Pick one of 10 styles for HDB blocks, condos, terraces, polyclinics and schools. `R` rotates, `Esc` cancels. Every building must touch a road.
- **Select** a building to recolour, rename, swap or demolish it (50% refund).
- **✏️ Sketch**: draw a building's side outline, choose what it does, and it is built in 3D.
- **🚶 Walk**: walk around your city as a person (WASD, Shift to run, drag to look up and around, V for first person).
- **Done**: runs a year. Citizens commute, buses loop between stops, and emoji show how people feel.
- **Review**: citizen comments, suggestions, and your Designer Rating chart. Remodel, then go again ×10.
- Final score (1–100) = average yearly rating, weighted toward your last year.

## AI citizens (optional)
⚙️ Settings → paste a Google Gemini API key. Yearly comments are then written by `gemini-2.5-flash`. Without a key, a built-in engine writes them from your city's real stats. The key is stored only in your browser's localStorage.

## Tests
```bash
npx vitest run
```
