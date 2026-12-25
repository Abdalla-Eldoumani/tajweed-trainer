# Tajweed Trainer

Tajweed is the set of rules for reciting the Qur'an properly. This is a web app for learning them, in English and Arabic. It has nine lessons, a quiz for each one, and all 604 pages of the mushaf with the tajweed colours. Press play on a verse and each word lights up as the reciter says it. [Try it here](https://tajweedtrainer.vercel.app).

![Page 3 of the mushaf in the app, with the tajweed colours on the letters and one word lit up while verse 2:6 plays](docs/reader.png)

## How the text is checked

The verses come from the Quran.com API and the app doesn't change them. The ones that the lessons and quizzes quote are stored in the repo. This command asks the API for those verses again and compares them, then looks for every quoted piece inside the verse it cites, letter for letter with the vowels. It needs Node 24 and nothing installed, and it takes a few seconds.

```bash
node scripts/prefetch-tajweed-snapshots.mjs --check && node scripts/verify-content.mjs
```

```
PASS: 68 stored verses match api.quran.com letter for letter
PASS: 276 questions have an id of their own, four options and one right answer
PASS: 276 questions and 43 lesson examples quote their verse letter for letter, vowels included
PASS: The opening basmala is the stored text of 1:1
PASS: Every lesson entry has a line in content-review.json
  0 of 47 read against a book so far
```

The second script had been printing a warning since June, and the build passed anyway. In October I went through the 29 questions on its list. 25 cited the wrong verse, and four used a phrase that isn't in the Qur'an at all. I fixed or removed them, and now the script stops the build.

Hafs 'an 'Asim for the text and the rules. No mixing of qira'aat; beat counts and letter sets follow Hafs. The single Warsh ‘an Nāfi‘ recitation on the surah index is a separate listening option behind a disclaimer. The lessons teach Hafs, and the recitation never touches the Hafs text or the per-verse player.

## Run it

```bash
npm install
npm run dev
```

It opens on http://localhost:3000. `npm test` runs the unit tests and `npm run e2e` the browser ones.

There's no account, and your progress stays in your browser. The lessons and quizzes work offline once you've opened the site. The mushaf pages you've already opened do too. Audio needs a connection.

## What it doesn't do yet

Nobody has read the lesson rules against a book and signed them off, which is the 0 of 47 above. [content-review.json](src/data/content-review.json) has a line for each entry, with room for who read it, in which book and when.

The lesson tables also use single example words with no verse beside them. The check doesn't look at those.

Some reciters have files on the audio site that are missing or hold the wrong verse. The app skips them and asks you to pick another reciter. They're listed in [reciters.ts](src/lib/reciters.ts).

## More

[Adding or changing a question](docs/CONTENT.md), [where the text, audio, colours and fonts come from](docs/sources.md), and the [changelog](docs/CHANGELOG.md). The code is under the [MIT licence](LICENSE).
