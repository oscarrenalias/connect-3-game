# The Warden’s Hall · masters

Original game artwork created with OpenAI image generation for this project, December 2026. Project source is docs/concept/battle-hud.png and the original review sheet. No third-party game sprites. Owner approved both subjects and the seven icon designs on 12 December.

- portraits.png uses the revised concept as the identity reference. Four equal columns show neutral, flinch, wounded and defeated. Mara occupies the top row, the Warden the bottom. Preserve costumes, crop, warm ochre against cold steel and inward gaze.
- tiles.png uses the concept review sheet as reference. Four columns on transparent ground. Top row ruby triangle, sapphire drop, emerald hexagon and golden star. Bottom row ivory skull, amethyst shard, oak coin and spare flare.
- Use tools/art.json for stable mapping. Keep frames, counters and typography separate. Run npm run assets:preview to review revisions. Check alpha, grayscale, identity and scale before replacing a master. Keep the optional bottom action region collapsed until there are actions to display.

Ember Skull (assets/ember.png) is an original OpenAI-generated transparent sprite based on this project’s skull and tile atlas. Vermilion fire distinguishes the six-damage variant. The packer appends it to the atlas as E.

M3 adds original OpenAI-generated masters hall.png (sunset above the castle) and foes.png (a 1254 px square sheet). Read the quadrants in row order as Plague Witch, Iron Revenant, Ember Demon and Frost Sorcerer. The packer crops five pixels inside each cell and writes WebP portraits. Combat uses CSS colour and brightness changes for their reactions.

## Cathedral artwork

The owner approved the [HUD concept](../docs/concept/cathedral-hud.png) and insignia sheet. The original masters were created with OpenAI image generation for this game. The concept is a visual reference only.

- cathedral.png supplies the scene behind combat. frame.png provides transparent trim, cropped and scaled to a 720 px square for nine-slice borders. CSS desaturates enemy trim.
- insignia.png contains four rows of four transparent cells. The row-major mapping in tools/art.json lists ten relics, five conditions and the empty socket. Keep IDs aligned with the sheet. The title sun uses the first medallion.
- Run `npm run assets:build` to validate coverage, extract individual 144 px WebP marks and generate manifest hashes. Keep text, turn counts, spell costs and interaction targets live.

## The Gauntlet

The [map study](../docs/concept/gauntlet.png) and the separate landscape master `assets/gauntlet.png` are original OpenAI-generated illustrations for this project. The packer crops the five 70 px legend emblems from the study and packages the clean terrain separately. Preserve the 1024 × 1536 coordinate system and review the anchor positions when changing geography. Routes, state, glow and counts are rendered at runtime.

### Run assets

Original OpenAI-generated masters for the Gauntlet. lands.png holds the six approved battle paintings in two columns. stops.png supplies crops for the merchant, unoccupied camp and Hollow Throne. host.png contains three rows of three enemies in the order of the host array in src/run.js. treasures.png supplies the nine additional marks in the order of the treasures catalog. The packer crops the source sheets before writing individual WebP files. Prices, items, names and actions are live UI.

## Cael

Original OpenAI-generated character art, December 2026. The 1536 × 1024 WebP master uses a two-by-two grid with idle and hit on top, wounded and defeated below. The amber monocle and embroidered star charts distinguish the Sorcerer. The asset build crops each pose to 378 × 506 and hashes it in the manifest. Review all four at `?gallery`.

`champions.webp` is an original AI-generated portrait sheet for this game, packaged at 1536 × 1024. The rows are Rhea and Orin. Each row has four equally sized expressions in the same order as the other hero sheets. The asset builder crops them and records hashes for the offline build.

## Living Gauntlet

Original OpenAI-generated illustrations packaged as WebP. The three columns of living.webp contain regional foes 9–14, minibosses 15–17, then the Broodmother, Frost Sovereign and Seer. The four columns of heirlooms.webp follow the order of the 16 entries in src/living.js. The asset build crops the sheets and hashes every game sprite. The signature animations use procedural Three.js geometry.


## Home Screen icon

`app-icon.webp` is an original OpenAI-generated illustration for this game, December 2026. The brief paired the triangular fire ruby with an eight-point engraved brass sun on dark slate. Preserve the centred full-bleed square without rounding the corners. The 1024 px master supplies the opaque 32 px favicon, 180 px Apple touch icon and 192 and 512 px manifest icons through the regular asset build.
