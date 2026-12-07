# First Print Finder

Search a Magic card and see which set it was first printed in. Built for the store counter, where the answer decides which binder a card goes in.

Vite + React + TypeScript, styled with the Kaika design system (`src/kaika/`). Card data and images come from the [Scryfall API](https://scryfall.com/docs/api) in the browser; there is no backend.

```sh
npm install
npm run dev          # add --host to open it to your phone on the same Wi-Fi
npm run build        # type-checks, then builds to dist/
```

Deploys to Vercel as a plain Vite project (no config needed).

## How "first printing" is decided

All printings of the card are fetched from Scryfall. The first printing is the earliest **paper, non-promo** one. Scryfall's own `is:firstprinting` is not used because it can land on a promo or digital release. A card with only promo or digital printings falls back to the earliest of those, with a warning.

## Binder mode (on by default)

Mirrors how the store files cards: only known sets count. A printing qualifies if it is from Legends (1994-06-01) or later and is an expansion or a Magic 2010 or newer core set, **or** it is in one of these binders:

| Binder | Sets |
| --- | --- |
| Arabian Nights / Antiquities (shared) | ARN, ATQ |
| Core sets (shared) | M10–M15. Magic Origins, Core Set 2019, 2020, 2021 and Foundations each have their own binder |
| Planechase / Battlebond / Game Night / Commander Masters (shared) | HOP, PC2, PCA, BBD, GNT, GN2, GN3, CMM |
| Commander 2011–2021 (shared) | The yearly decks: Commander 2011, then 2013–2021 (CMD, C13–C21; there is no 2012 deck). Earliest printing wins, so a card first printed here files here even if it was reprinted in a later set |
| Conspiracy (shared) | CNS, CN2 |
| Mystical Archive (shared) | STA, SOA (Secrets of Strixhaven) |
| Universes Beyond (shared) | Fallout, Doctor Who, Warhammer 40,000 |
| A set's binder, at the front | The commander decks released with a set (New Capenna Commander, MH3 Commander, Final Fantasy Commander, ...), divided from the set. The list is `COMMANDER_PARENT`; add new ones as they release |
| A set's binder, eternal section at the front | The Eternal sets and similar add-ons, filed at the front of their set's binder like the commander decks: Avatar: The Last Airbender Eternal (TLE, which also holds the Avatar Jumpstart cards), Teenage Mutant Ninja Turtles Eternal (TMC), Marvel's Spider-Man Eternal (SPE), The Hobbit Eternal (HOC), Jurassic World Collection (REX, in The Lost Caverns of Ixalan), and Zendikar Expeditions / Zendikar Rising Expeditions (EXP, ZNE; an Expeditions tab at the front of Battle for Zendikar / Zendikar Rising). Ravnica: Clue Edition (CLU) is at the front of Murders at Karlov Manor. On a same-day tie the set itself wins, so the BFZ dual lands file in Battle for Zendikar, not Expeditions. Foundations also wins a same-day tie over Foundations Jumpstart: the six cards first printed in both (Dropkick Bomber, Dawnwing Marshal, Firespitter Whelp, Goblin Surprise, Hinterland Sanctifier, Starlight Snare) file in Foundations, so Goblin Surprise sorts as a common. Also in `COMMANDER_PARENT` |
| Bonus sheets, shown as their parent set | Transformers (Optimus Prime) is shown as The Brothers' War everywhere and mixed in with it. The list is `BONUS_SHEETS` |
| Their own binders | Commander Legends, Commander Legends: Battle for Baldur's Gate; Unglued, Unstable, Unfinity; Time Spiral Timeshifted; Modern Horizons 1–3; Jumpstart, Jumpstart 2022, Foundations Jumpstart; Lord of the Rings; Assassin's Creed; Marvel Universe (MAR); Marvel Super Heroes Commander (MSC, which also holds the Marvel Jumpstart cards) |

Shared binders are divided by set, so the app still names the set and adds "in the … binder". In the List, sets in one shared binder sit next to each other.

Everything else is skipped: the old "Edition" core sets, Portal (all three), Anthologies, Unhinged, Unsanctioned, Duel Decks, From the Vault, other Masters sets, other Commander decks, box sets, promos, and so on. So Goblin Matron files in Urza's Saga, not Portal Second Age. The rules live in `isBinderSet` / `SHARED_BINDERS` / `EXTRA_BINDER_SETS` in `src/scryfall.ts`. If a card has no qualifying printing, the app shows its true first printing and says so.

M19 Gift Pack cards are promos, so they file under their next printing in a qualifying set (Angler Turtle → Battle for Baldur's Gate, Rampaging Brontodon → Jumpstart). Vengeant Vampire was never reprinted and shows as a promo-only Gift Pack card.

### Commander box

Cards in `src/commanderBox.ts` (Sol Ring, Command Tower, Mind Stone, Lightning Greaves and the rest of the list) show **Commander box** as the headline in binder mode, with their first printing under the binder rules below (Sol Ring: Commander 2011, not Alpha), since a copy may also be filed there. Add card names to that list as the box changes.

## List tab

Paste a decklist, upload a `.txt`/`.csv`, or search cards one at a time to build a list. Cards are grouped by the binder they're filed in, so a coworker can walk the binders without looking at card images:

- **Groups**: first-print sets oldest first, then **Commander box**, **No binder** (binder mode on, nothing qualifies) and **Basic lands**.
- **Rows** follow binder order: mythic/rare together, then uncommon, then common, then special/bonus (e.g. timeshifted); within each W, U, B, R, G, multicolor, colorless, land; then A–Z. Tap a row for the image, printing details and links.
- **Color** is read from the mana symbols in the mana cost only, not color identity. Hybrid pips count both colors. Split cards use both halves; DFCs and adventures use the front face. No colored pips means Land if it's a land, else Colorless (so no-cost cards like Ancestral Vision are Colorless).
- **Parsing** (`src/parseList.ts`) accepts `4 Card`, `4x Card`, `Card x4` and bare names, ignores set codes, foil marks and section headers, and reads CSVs with a name column. Duplicates merge.
- Lines that don't match a card go to **Not recognized**; "Search" there replaces the line with the card you pick.
- Every search box has a ✕ button to clear it.
- The list (names, counts and marks) is kept in `localStorage` (`fpf-list`); printings are looked up again on each visit.

Two modes (saved as `fpf-list-mode`; pair pulling is saved as `fpf-list-pair`):

- **Sorting**: a card added by search is highlighted briefly in its binder group, so you can see what else goes in that binder. The page doesn't scroll and the search box keeps focus, so you can keep adding cards.
  - **Quick remove** (Sorting only, off by default): adds a **✕ Remove** button to every row, for taking cards off the list as they're put away. It removes the card and all its copies, and an **Undo** message stays at the bottom of the screen for 8 seconds. The toggle is not saved, so it is off again after a reload and nobody inherits it switched on.
- **Pulling**: for a customer's decklist. Each row gets **Found** (all copies) / **Not found** (none) buttons, and rows with more than one copy also get a "2 of 4 found" counter. The message box at the bottom builds the reply ("Cards we had" / "We didn't have") with a Copy button; a partly found card appears in both sections with its counts. Unmarked cards and unrecognized lines are left out of it, and a banner above the list names every card not yet marked so none are missed. Marks never rely on color alone (two coworkers are colorblind): the pressed button is filled, bold and shows ✓/✕, fully found names are struck through, a partial count is bold, and the row edge is solid for found, dashed for not found, dotted for partly found.

### Pair pulling (Pulling mode)

For two people pulling one list at the same computer. In Pulling mode, the **Pair pulling** button splits the screen into two panes over the same list: Person A starts at the top, Person B starts at the bottom, and they meet in the middle.

- Each pane has its own scroll position and open card, so previewing a card in one never moves the other. Both panes show the whole list rather than fixed halves; marks are shared, so a card marked in one pane shows as marked in the other, and each pane header shows how many cards are still unmarked.
- The panes use the full width and height of the screen (everything else on the page keeps its normal width). The search and paste controls are hidden while it is on; turn it off to add cards.
- On a phone the panes become a Person A / Person B switcher showing one at a time.
- The setting is remembered (`fpf-list-pair`). The unmarked-cards banner and the customer message work as in normal Pulling mode.

## Case cards

Cards worth $11+ at Star City Games go in the case, not a binder. Scryfall has no Star City prices and usually comes in lower, so the app warns from Scryfall's price of the card's **cheapest** paper printing (non-foil; foil only for foil-only printings; gold-bordered and other memorabilia skipped):

- **$8–13: "Maybe a case card"**. Check the Star City link before walking to the binder.
- **$14+: "Case card"**. Almost surely in the case; the Star City link is there to confirm.

The Card tab shows the warning under the set name with the price and a Star City link. In the List tab (Sorting and Pulling) cards stay in their binder group with a "Case card" / "Maybe case" badge and price on the row, the same note in the row details, and a case count in the summary bar. Like the Pulling marks, the badges differ by text, icon (▲/△) and solid vs dashed edge, not color alone.

## Known gaps — check at the store

- **Binder list** above was confirmed at the store. Add or remove sets in `SHARED_BINDERS` / `EXTRA_BINDER_SETS` in `src/scryfall.ts`. Not yet confirmed:
  - Other draft-innovation sets (Mystery Booster Commander), Modern Horizons Timeshifts (H1R/H2R) and Planechase plane cards are skipped.
  - From the Dec 2026 set audit, still skipped (cards first printed there show **No binder**): Secret Lair (94 cards first printed there), Mystery Booster 2 (115, mostly playtest cards), Mythic Edition, Ponies: The Galloping.
- **Case card warning** thresholds come from comparing 292 random cards' cheapest Scryfall price with Star City's cheapest NM non-foil price (Oct 2026). Star City ran a median 1.15× Scryfall above $3; the cheapest case card was $8.60 on Scryfall (Mnemonic Deluge) and the priciest non-case card $13.07 (Jace, Cunning Castaway), so $8 has little margin. Prices drift: recheck now and then, and adjust `CASE_MAYBE_USD` / `CASE_USD` in `src/scryfall.ts`. It compares the cheapest copy at each store; a pricier printing of a cheaper card can still be a case card.
- **Commander decks**: the yearly decks 2011–2021 share one binder (earliest printing wins, so a card first in Commander 2021 files there even if reprinted later). Decks tied to a set are filed with that set. Commander Anthology, Commander Collection and other Commander products are still skipped.
- **Prepared-spell cards** (Scryfall layout `prepare`, mostly Secrets of Strixhaven, e.g. "Emeritus of Ideation // Ancestral Recall") are separate cards. They are dropped from printings when you search the spell's name, and kept when you search their own name.
- **Commander box list** is the 23 cards the store has named so far (`src/commanderBox.ts`); more may be missing.
