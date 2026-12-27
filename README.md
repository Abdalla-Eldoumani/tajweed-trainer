# Tajweed Trainer

Tajweed is the set of rules for reciting the Qur'an properly. This is a web app for learning them, in English and Arabic. It has nine lessons, a quiz for each one, and all 604 pages of the mushaf with the tajweed colours. Press play on a verse and each word lights up as the reciter says it. [Try it here](https://tajweedtrainer.vercel.app).

![Page 3 of the mushaf in the app, with the tajweed colours on the letters and one word lit up while verse 2:6 plays](docs/reader.png)

## How the text is checked

The verses come from the Quran.com API, which sends each one twice, plain and with the tajweed colours. The coloured copy leaves a letter out of about 450 words, so the app takes the letters from the plain one and only the colours from the other. The verses that the lessons and quizzes quote are stored in the repo.

This command asks the API for those verses again and compares them, then looks for every quoted piece inside the verse it cites, letter for letter with the vowels. It does the same for each word in the lessons that has a verse number beside it. It needs Node 24 and nothing installed, and it takes a few seconds.

```bash
node scripts/prefetch-tajweed-snapshots.mjs --check && node scripts/verify-content.mjs
```

```
PASS: 86 stored verses match api.quran.com letter for letter
PASS: 194 words with a verse beside them are in that verse, vowels included
PASS: 276 questions have an id of their own, four options and one right answer
PASS: 276 questions and 50 lesson examples quote their verse letter for letter, vowels included
PASS: 135 words with a stored verse beside them are in that verse, vowels included
PASS: The opening basmala is the stored text of 1:1
PASS: Every lesson entry has a line in content-review.json
  47 of 47 compared with a book
```

The second script had been printing a warning since June, and the build passed anyway. In October I went through the 29 questions on its list. 25 cited the wrong verse, and four used a phrase that isn't in the Qur'an at all. I fixed or removed them, and now the script stops the build.

The 47 lesson entries were compared with a printed tajweed mushaf and with tajweed works such as Ibn al-Jazari's al-Nashr and al-Marsafi's Hidayat al-Qari on 27 December 2026. [content-review.json](src/data/content-review.json) names the pages for each entry, and the [changelog](docs/CHANGELOG.md) lists the rules that were corrected. Where the books differ, the lesson says so.

The text and the rules are Hafs 'an 'Asim, and the rules follow the way of al-Shatibiyyah. The single Warsh ‘an Nāfi‘ recitation on the surah index is a separate listening option behind a disclaimer. The lessons teach Hafs, and the recitation never touches the Hafs text or the per-verse player.

## Run it

```bash
npm install
npm run dev
```

It opens on http://localhost:3000. `npm test` runs the unit tests and `npm run e2e` the browser ones.

There's no account, and your progress stays in your browser. The lessons and quizzes work offline once you've opened the site. The mushaf pages you've already opened do too. Audio needs a connection.

## What it doesn't do yet

No tajweed teacher has gone through the lessons. The 47 of 47 above means that each entry was compared with books. A book can't tell you how your own reciting sounds, so learn with a teacher if you can.

Some reciters have files on the audio sites that are missing, are cut short, or hold another verse. For those verses the default reciter reads instead, and the player says so. The ones that are known are listed in [reciters.ts](src/lib/reciters.ts), and most files haven't been listened to.

## More

[Adding or changing a question](docs/CONTENT.md), [where the text, audio, colours and fonts come from](docs/sources.md), and the [changelog](docs/CHANGELOG.md). The code is under the [MIT licence](LICENSE).
