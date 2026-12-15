# Art direction · The Warden's Hall

**Concept A · reference approved 12 December 2026.** The owner accepted both portraits and the seven tile designs. See [the revised HUD](docs/concept/battle-hud.png) and [the production sheets](assets/README.md). The gallery presents the four expression states per character and tile sizes for playtesting.

## Look and light

A medieval oil portrait on either side of a slate playing surface. Warm directional light catches worn steel, engraved brass and the ridges of the stones. Use deep shadows and natural faces. Reserve the brightest highlights for playable pieces, selection and the active turn. Keep the centre quiet between moves.

| Role | Starting colour |
| --- | --- |
| Slate background | #121315 |
| Raised cells | #242629 |
| Worn brass | #AB8047 |
| Ivory lettering | #F1DEBA |
| Health | #AD1933 |

## Tile sheet

Paint with one upper-left key light. Preserve a clear outline, a broad midtone and a few bright facets. Centre each object optically, occupying about 80% of its cell. No baked grid, letters, permanent glow or frame.

| ID | Shape and material | Meaning |
| --- | --- | --- |
| R | Crimson triangular ruby, tip up | Fire |
| B | Blue sapphire drop | Water |
| G | Emerald hexagon with a broad face | Earth |
| Y | Golden four-point sun with extended vertical tips | Air |
| S | Frontal ivory skull, deep sockets and narrow jaw | Damage |
| E | Ivory skull crowned in vermilion fire | Skull damage +5 and blast |
| P | Leaning violet amethyst shard | XP |
| C | Round bronze coin with oak sprig and beaded rim | Gold |

Check at 32, 48 and 80 px on the actual slate background and in greyscale. Keep the coin darker than the sun. Test all eight together in a shuffled grid. End the battle view directly beneath the board and side panels. Omit the oversized tile strip. Reserve an optional collapsible lower region for future spells or contextual actions, with zero height when empty.

## Portrait anchors

- **Mara, left.** Veteran knight around forty. Chestnut braid, nicked brow, ochre mantle and weathered steel gorget. Warm light on her cheek. Her eyes face right towards the board.
- **The Warden, right.** Gaunt undead ruler with clouded eyes, long ash hair, broken iron crown and torn mail. Cold reflected light beneath a tarnished rim. Face left towards the board.

Use matching bust crops and eye lines. Approve a neutral master for each before deriving hit, wounded and defeated variants. Keep the camera, facial proportions, clothing, light and silhouette fixed. A hit is a brief flinch. Low health changes posture and expression. Defeat lowers the gaze. Test crossfades for visual jumps.

## HUD

On wide screens, centre a square board between matching portrait panels. Put a short turn label over the board. Beneath each portrait place a serif name, a ruby HP bar with current and maximum values, then four mana counters and a separate XP and gold row. Use live text and tabular digits. Leave room for three-digit totals. Keep the combat log collapsible.

Use a thin brass border and corner engraving. Show selection with ivory brackets, active side with a lit crest and text, and damage with a brief flash plus a number. Reduce motion without losing feedback. On narrow screens use compact opposing busts and status rows above the board. Keep all eight columns visible.

## Production handoff

Keep transparent tile masters at 512 px square and unframed portrait masters at 1024 × 1536 or larger. Save source references, prompts, rights, crop anchors and revisions alongside each asset family. Export the same character across states at identical bounds. See [packaging](ARCHITECTURE.md). The concept sheet illustrates mood and proportions. Its numbers and board arrangement are illustrative.

## Approved cathedral HUD

Use the [cathedral composition](docs/concept/cathedral-hud.png) for combat. Warm brass frames the paladin and aged silver frames the opponent. Keep both portrait windows level. Inset permanent relics along the lower edge of the player portrait. Temporary conditions sit at the top on desktop and in a separate touch row on phones. The board and labels remain live. See [source artwork](assets/README.md) for packing details.

## The Gauntlet preview

The [map study](docs/concept/gauntlet.png) sets the direction for branching paths. Village fires give way to the Blackwood and cemetery, followed by the abbey and frozen pass. Reserve the eclipse for the keep. Use warm gold for the path taken, pulsing rings for choices, muted brass for later encounters and charcoal for inaccessible branches. Future encampment scenes should retain the tents, fire and moonlight with no playable character baked into the background.

## Audio

See the [M10 audio direction](docs/design/m10-audio.md) for the sound palette, scene music and first listening pass.
