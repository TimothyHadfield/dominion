# A Gardens + Workshop recipe for 3 and 4 players (branch `hard-gardens-34`, 2027-01)

## WHERE IT STANDS
Started 2027-01-02 from `hard-gardens` b0db3d1. Lower priority than the trained computer's self-play. **Nothing in `js/` is changed yet; no bar has been played.**
Development search: `tools/gardens/manyduel.js`. Why this exists: `docs/gardens-hole.md`, bars 10 and 11.

**The problem:** with 3 or 4 players Hard still plays the old rush. One person with "1 Workshop, then Gardens" wins 72% among two Hards (even share 33.3%) and 54% among three (25%).
The 2-player recipe stops that (7% and 17%) but loses to money: Big Money wins 88% and 62% among new Hards, because the Hards race each other.

## Rules, written before the first counted game
Limits: 8 job-hours in all; stop after two versions that miss a bar. Development seeds 7000 to 7999. Nothing goes to main before an auditor has looked.
A "person" below is one seat; all other seats are Hard, whole, as on the site. Kingdoms with Gardens and Workshop, 3 shuffles each played once from every seat. 95% intervals over kingdoms.

| Bar | Size | Seeds, version 1 | Seeds, version 2 |
|---|---|---|---|
| A. For each of 6 people (found5, found6, "1 Workshop, then Gardens", Big Money, Medium's plan, the best plan that isn't a Gardens rush), at 3 and at 4 players: the lower bound of their share is at or below the even share (33.3% / 25%) | 80 kingdoms each | 6803, 6804 | 6813, 6814 |
| B. Kingdoms without both cards, and every 2-player game: exactly the same computer as b0db3d1 | test, whole games replayed | | |
| C. Time per decision at most 1.10 times b0db3d1's, both timed in the same tables (one new Hard and one old among Mediums) | 20 kingdoms | 6823, 6824 | 6833, 6834 |

Reported without a bar: the same six people among today's Hards, and the best counter-plan the search knows.
Each seed is read once. A failed bar is reported as failed.

## Log
