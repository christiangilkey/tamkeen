# Adventure: each foe attack's own effect (art brief, adv-foes, 2026-12-13)

The owner (2026-12-13): "I want actual specific particle effects for each enemy, right now they reuse the purple goop
looking attack animation, don't like it." Until now every foe, guardian and Word Collector attack landed with the
dusk element's burst (`battle/fx/dusk_burst.png`). The game is wired (prototype `adv_foe_fx`, `web/js/game/advfoefx.js`):
each attack belongs to one of 24 families of look-alike attacks, and each family's strips are shared by all its
attacks. A strip not drawn yet keeps the old look, so families can land one at a time, in the order below.

Style: `game/ART-STYLE.md`, the 64-colour Resurrect 64 palette, hand-drawn in Aseprite (sources in
`game/art-src/adventure/foefx/`). Effects only, no outlines round the whole thing; dark ink edges on drops and shards
are fine. They play over busy ground (grass, sand, dungeon floors) on phones 360-412 px wide: bold shapes, a bright
core, fading out in the last two frames.

## Files (web/game-art/adventure/foefx/, frames side by side, transparent background)

| File | Frames | Size | Plays | Anchor |
|---|---|---|---|---|
| `<family>_land.png` | 8 | 64x64 each (512x64) | once, about 0.65 s (60-110 ms a frame) | (32, 48): the ground point; it rises above it |
| `<family>_hit.png` | 6 | 48x48 each (288x48) | once on the creature it hits, about 0.45 s | (24, 24): the creature's body |
| `<family>_fly.png` | 4 | 32x32 each (128x32) | a loop while the shot flies after you, 90 ms a frame | (16, 16); round, it is not turned |

`_fly` only for fire, static, crystal and fog (the four foes' shots that chase you). One `_land` burst is small on
purpose: the game spreads copies over a big area (a run along a line, two rounds on a rolling ring, several across a
cone or a wide circle, everywhere but the dry spot of a "safe" attack), so draw one burst, not the whole area.
`_hit` is optional: without it, the hit shows the element's usual impact.

The Marid's Crackle and Stopper Slam already have their own landing art (`boss/fx/`) and keep it; the family strip
only covers his other two attacks.

## The families, in the order to draw them (the attacks every area has first, then area by area)
1. **bite**: snapping jaws: two white tooth crescents closing, a fleck of spit. Plays just in front of the foe.
   Moves: Ink Nip, Claw Pinch, Gull Peck, Tick Nip, Bat Bite, Maw Chomp, Rat Nip, Rat Lunge, Mite Nibble, Mandible, Tortoise Bite, Rook Peck, Magpie Peck. Foes: Inkling, Lampshell, Fog gull, Ember tick, Glow bat, Bog maw, Grate rats, Index mites, Geode beetle, Shield guard, Tower rook, Banner bearer.
2. **claw**: three quick slash streaks, pale, fading fast. Plays just in front of the foe, or on you (a blink-slash).
   Moves: Tail Whip, Stone Claw, Shovel Swipe, Straw Swat, Wing Clip, Double Slash. Foes: Cinder newt, Gargoyle, Ore slinger, Crossbow scarecrow, Echo bat, Lure wisp.
3. **thud**: a heavy landing: a ring of dust and a few pebbles kicked up. Plays in front of the foe, or where it lands on you.
   Moves: Jar Bump, Seal Bump, Headbutt, Grub Bump, Shelf Slam, Gargoyle Slam, Hop Crash, Plant Banner. Foes: Jar-keeper, Wax seal, Small wax seal, Storm ram, Cave grub, Shelf golem, Gargoyle, The Nasnas, Banner bearer.
4. **thorns**: thorny brambles stabbing up out of the ground, a few leaves. Plays along a thorn roll and the Si'lat's lashes.
   Moves: Bramble Jab, Thorn Roll, Thorn Lash, Bramble Snare, Thicket Ring. Foes: Thornhog, The Si'lat.
5. **spores**: a soft green puff of spores, little motes floating up. Plays where you stand, and round a Puffcap's moss ring.
   Moves: Spore Puff, Moss Ring. Foes: Puffcap.
6. **splash**: a splash of sea water: a crown of drops and foam. Plays where it lands, along water jets, round water rings.
   Moves: Jelly Sting, Tide Pulse, Tongue Flick, Lily Leap, Barnacle Lob, Tidal Slam, Undertow, Spray Volley, Whirlpool, Drown Out. Foes: Tide jelly, Lily leaper, Lampshell, The Tide leviathan, The Mumbler.
7. **ink**: a splash of black-blue ink with drops and a glossy rim. Plays where it lands on you, and all along ink lines and waves.
   Moves: Blot Hop, Nib Jab, Inkline, Ink Wave, Quill Storm, Ink Tide, Maw Spit. Foes: Inkling, Quill knight, Shelf golem, The Word Collector, Bog maw.
8. **paper**: torn paper scraps and paper darts fluttering out. Plays along the darts' fan and over a folded-page cone.
   Moves: Paper Cuts, Page Fold, Margin Lines. Foes: Page wisp, Blank Page.
9. **glass**: a jar shattering: glass shards and a burst of trapped light. Plays where a jar lands, and along a jar's light beam.
   Moves: Jar-light, Jar Toss, Set the Jars, The Collection. Foes: Jar-keeper, The Word Collector.
10. **dust**: a puff of pale grey moth dust with a few glints. Plays where you stand.
   Moves: Dust Flick, Hush Dust. Foes: Hush moth.
11. **wax**: a splat of hot red wax, a seal's ring pressed in it. Plays where you stand.
   Moves: Stamp, Drip Splat. Foes: Wax seal, Small wax seal, Wax drip.
12. **gust**: white wind streaks and a couple of feathers. Plays along a dive's line and in front of beating wings.
   Moves: Gull Dive, Wing Buffet. Foes: Fog gull, Moon moth.
13. **fire** (+ fly): a burst of orange flame and embers. Plays where a fireball or lava lands, round a ring of fire.
   Moves: Cinder Spit, Tick Pop, Lava Lob, Vent Burst, Ember Spit, Flare. Foes: Cinder newt, Ember tick, Vent toad, The Ifrit.
14. **smoke**: rolling dark smoke with falling ash flakes. Plays over the Ifrit's smoke cone and ash circles.
   Moves: Smoke Breath, Ash Fall. Foes: The Ifrit.
15. **static** (+ fly): yellow electric zigzags crackling over the ground. Plays on the ground where it strikes, along feedback lines.
   Moves: Static Zap, Spark Ball, Spark Chain, Static Burst, Feedback Line, White Noise, Spilled Words, Bottled Storm. Foes: Static sprite, Static, The Marid.
16. **lightning**: a bolt striking down from the sky, a bright flash at its foot. Plays where each lightning mark lands.
   Moves: Bell Strike, Thunder Ring, Crackle, Stopper Slam. Foes: Tower rook, Storm ram, The Marid.
17. **crystal** (+ fly): violet-blue crystal shards bursting, a sparkle on each. Plays where crystals fall or burst, round crystal rings.
   Moves: Crystal Spike, Crystal Shard, Geode Roll, Crystal Rain, Geode Slam, Shard Spray, Crystal Ring. Foes: Crystal lurker, Geode beetle, The Geode warden.
18. **moon**: a pale silver-lilac glow bursting, moth-wing scales drifting. Plays at each of the moth's orbs, and the wisp's touch.
   Moves: Twin Orbs, Wisp Touch. Foes: Moon moth, Lure wisp.
19. **sound**: curved sound waves rippling out, a little shake to them. Plays over a shriek's or an alarm's cone, and where an echo lands.
   Moves: Shriek, Echo, Alarm Cone. Foes: Glow bat, Echo bat, Static.
20. **fog** (+ fly): grey-violet fog curling open, a wisp's two eyes in it. Plays over the Nasnas's fans and rings, and its chasing wisp.
   Moves: Half Shadow, Wisp Chase, Split Fog, Borrowed Voice. Foes: The Nasnas, The Si'lat.
21. **clang**: metal on metal: a white-gold star and sparks flying off. Plays in front of the foe, and along a crossbow bolt's line.
   Moves: Helm Bash, Shield Bash, Chain Sweep, Bolt. Foes: Empty helm, Shield guard, Crossbow scarecrow.
22. **rocks**: rocks crashing down and breaking into rubble and dust. Plays where each rock or bomb lands, round a falling roof.
   Moves: Rock Bombs, Roof Fall, Ore Drop. Foes: Cave grub, Ore slinger.
23. **letters**: loose letters scattering and spinning out, a little ink. Plays where words drip and round word rings and chains.
   Moves: Mumble Wave, Chain of Words, Dripping Words, Call the Makings. Foes: The Mumbler, The Word Collector.
24. **blank**: a white flash that wipes the colour out, eraser crumbs drifting. Plays where you stand (Blank Page's erasing).
   Moves: Erase, Blank Out. Foes: Blank Page.

