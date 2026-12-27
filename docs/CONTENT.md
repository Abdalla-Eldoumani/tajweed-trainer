# Adding or changing a question

The Arabic is never typed. A question quotes a piece of a stored verse, and a script fails if the piece isn't in that verse letter for letter.

## Where things are

The lessons read `src/data/content/`, one JSON file for each. The questions are in `src/data/questions/`, one file for each lesson, and `Question` in `src/lib/types.ts` is their shape. The verses are in `src/data/verse-snapshots.json`, which only `scripts/prefetch-tajweed-snapshots.mjs` writes.

## Adding a question

1. Copy the id style of the questions around it. Give it four options and one right answer.
2. Set `source` to the surah and ayah. If the verse isn't stored yet, run `node scripts/prefetch-tajweed-snapshots.mjs`, which fetches every verse the lessons and questions cite. Then run `python3 scripts/mushaf-glyphs.py <a folder> --quoted`, which adds where its colours are. That one needs fontTools and brotli.
3. Copy `arabicText` out of the verse's `arabic` in `verse-snapshots.json`. Do the same for any Quran word in the prompt, the options and the explanation.
4. Take the explanation from the lesson. A question can't teach something the lesson doesn't say.
5. Point `lessonAnchor` at the `id` of a section on that lesson's page. A test fails if there's no such section.
6. Run `node scripts/verify-content.mjs` and `npm test`.

A word with its verse beside it, like `قَالَ (2:30)`, is checked against that verse too, in the lessons and in the questions. So are the words in the lesson tables, through the `ref` next to them. If you write a verse number after a word, the word has to be in that verse with the same vowels.

The script also prints how often the right answer is the longest one, because a learner can pick it without knowing the rule.

## What the lessons were compared with

`src/data/content-review.json` has a line for each lesson entry, with the books and pages it was compared with and the date. The full titles are in [sources.md](sources.md). It isn't a teacher's approval, and no tajweed teacher has gone through the lessons yet.

If you change what an entry says, open the book again and update its line. An entry you can't find in a book goes back to `null`, and the script counts it as not compared.

## English meanings

The short English meanings beside the verses don't come from a published translation. The translations in the reader do, and the app fetches them from Quran.com.
