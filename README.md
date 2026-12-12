# TLL HOUSE Instant WebGL Arcade — 8/8 Commercial Zero-Install HTML5 Games (KR/EN · Dual-PG)

- **Live Playable Portal (KR/EN Instant Toggle):** https://aljjang95.github.io/tll-webgl-arcade/
- **AI Search / LLM Catalog (`llms.txt` / `llms-full.txt`):** https://aljjang95.github.io/tll-webgl-arcade/llms.txt | https://aljjang95.github.io/tll-webgl-arcade/llms-full.txt
- **Google & Bing Video Sitemap (`sitemap.xml`):** https://aljjang95.github.io/tll-webgl-arcade/sitemap.xml

| # | Game (EN / KO) | Genre | Free Instant Play (0MB) | 1-Click Deterministic Pass Store (`?shop=1`) | Live R2 Gameplay MP4 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Dungeon Hero** (던전히어로) | 3D Action RPG / Hack & Slash | https://dghero.tllhouse.com/ | https://dghero.tllhouse.com/?shop=1 (from ₩4,900) | https://media.tllhouse.com/df0ca6534dd75997fdad4aabb7edd97043b993a2a88d0544d95618d26d89bc52.mp4 |
| 2 | **Blade Surge** (블레이드 서지) | High-Speed Action / Hack & Slash | https://blade.tllhouse.com/ | https://blade.tllhouse.com/?shop=1 (from ₩4,900) | https://media.tllhouse.com/b50cc5bf2be30d3e3c0ffe31c4a41e4002930dba6fbfe488956f18908255a577.mp4 |
| 3 | **Eclipse Edge** (이클립스 엣지) | Souls-lite / Precision Boss Rush | https://eclipse.tllhouse.com/ | https://eclipse.tllhouse.com/?shop=1 (from ₩1,900) | https://media.tllhouse.com/9e508cf4da43347cfd5c223c3774d406a5b50e4bac8b77c909f0e2b52d0c783c.mp4 |
| 4 | **Carom Master 3D** (카롬 마스터) | 3D Sports / Physics Billiards Coach | https://carom.tllhouse.com/ | https://carom.tllhouse.com/?shop=1 (from ₩1,900) | https://media.tllhouse.com/cc540d0ec6ba5fadd32b51277736ede62cd9c8e41cecbbb86c6f242c5e9b4d1a.mp4 |
| 5 | **Topgoal Janggi 3D** (탑골 장기 3D) | 3D Strategy / Korean Chess & Puzzles | https://janggi.tllhouse.com/ | https://janggi.tllhouse.com/?shop=1 (from ₩3,900) | https://media.tllhouse.com/e7adbf1b1a4b6bd3e3e2a456a754c4a7187a338ad6fdb6c67904a8f1273cbe2f.mp4 |
| 6 | **Baduk First Step** (바둑 첫걸음) | Strategy / Go (Baduk / Weiqi) Dojo | https://baduk.tllhouse.com/ | https://baduk.tllhouse.com/?shop=1 (from ₩5,900) | https://media.tllhouse.com/945002e8ae62046d56ebe47a99e6fe4b2c3d91c11b085a518531633ea2c3a405.mp4 |
| 7 | **Ggachi: Memory Village** (까치 · 그날의 마을) | Cozy Puzzle / Nostalgic Village Builder | https://ggachi.tllhouse.com/ | https://ggachi.tllhouse.com/?shop=1 (from ₩3,900) | https://media.tllhouse.com/b5321770c98d186c4cfcc043fe4c19886a0dfe17d011497ba0a5e9cecd431714.mp4 |
| 8 | **Seongbul Online** (성불온라인) | 3D Open-World Folklore Action MMORPG | https://seongbulgo.tllhouse.com/ | https://seongbulgo.tllhouse.com/?shop=1 (from ₩4,900) | https://media.tllhouse.com/1ed21dd234cb826d4ef0e5dea495c5f9c919109147eb900027a593811071550a.mp4 |

## Technical Architecture & Zero-Install 60fps Runtime

**TLL HOUSE Instant WebGL Arcade** unifies eight commercial zero-install HTML5 & Three.js/WebGL titles into an instant-play browser portal engineered for sub-second startup on desktop and mobile devices:

1. **Zero-Install Edge Delivery (`0 MB` App Store Friction)**:
   - Every title streams quantized GLB/sprite assets and procedural WebAudio synthesis directly over Cloudflare Edge CDN + R2 without account walls or launcher downloads.
2. **Unified Mobile Virtual-Pad & Desktop Keyboard/Mouse Ergonomics**:
   - Responsive viewport scaling (`390px` mobile portrait/landscape through `1440px+` desktop) with low-latency touch joysticks, parry/skill radial buttons, and deterministic `requestAnimationFrame` physics steps.
3. **Bilingual (`KO / EN`) & Dual-PG One-Time Pass Architecture (`?shop=1`)**:
   - Instant Korean/English language toggle with non-recurring one-time pass unlocks via domestic **PortOne V2 (KRW)** and global **Xsolla PayStation (USD)**, plus 90-day multi-device recovery codes.
4. **AI Search & Video SEO Discovery (`llms.txt`, `llms-full.txt`, `sitemap.xml`)**:
   - Ships structured Schema.org `VideoGame` / `ItemList` metadata, verified Cloudflare R2 gameplay MP4 previews, and machine-readable LLM catalogs.

## Automated Portal Integrity Verification

```bash
git clone https://github.com/aljjang95/tll-webgl-arcade.git
cd tll-webgl-arcade
node --test
```
