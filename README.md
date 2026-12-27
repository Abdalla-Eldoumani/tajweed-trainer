# Tajweed Trainer

Tajweed is the set of rules for reciting the Qur'an properly. This site teaches them by writing what to do under the letters: "hold 4 or 5", "nose, 2", "silent". It has nine lessons with a quiz for each, all 604 pages of the mushaf, and exercises for learning the Qur'an by heart, in English and Arabic. [Try it here](https://tajweedtrainer.vercel.app).

![A verse on the first page of the site, with words such as heavy, silent and nose, 2 under its coloured letters](docs/verse.png)

A colour always means a rule. Red is held, and the darker it is the longer. Green goes through the nose, dark blue is heavy, light blue bounces, and grey is written but not said.

## What's in it

The mushaf has the lines of the printed one. "Notes" writes what to do under every coloured letter of a page. Press play and each word lights up as the reciter says it. Press a word and it opens with its sound, its meaning and its rules.

![Page 3 of the mushaf with its notes, and one word open beside it](docs/mushaf.png)

A lesson has one rule at a time with examples to listen to, a button to hold for the length of a madd, and drawings of where each letter is made. A quiz asks ten questions, and what you miss comes back the next day.

If you're learning the Qur'an by heart, tell the site which verses you know. It asks for each one again before you'd forget it, and the exercises have you recite, join, write, repeat and test yourself. One drawing of all 604 pages shows what you know.

![Three screens of a phone: a mushaf page with notes, a quiz question with its answer, and the drawing of all the pages](docs/phone.png)

## How the text is checked

The pages show the mushaf that the King Fahd Complex in Madinah printed in 1441 AH, in the Complex's own fonts, which come from the Quran Foundation. The text for offline use and for screen readers comes from Quran.com, and on some words it has the stopping signs of an older printing.

Quran.com's API sends each verse twice, plain and with the tajweed colours. The coloured copy leaves a letter out of about 450 words, so the site takes the letters from the plain one and only the colours from the other. The verses that the lessons and quizzes quote are stored in the repo.

This command asks the API for those verses again and compares them, then looks for every quoted piece inside the verse it cites, letter for letter with the vowels. It does the same for each word in the lessons that has a verse number beside it. It needs Node 24 and nothing installed, and it takes a few seconds.

```bash
node scripts/prefetch-tajweed-snapshots.mjs --check && node scripts/verify-content.mjs
```

```
PASS: 118 stored verses match api.quran.com letter for letter
PASS: 194 words with a verse beside them are in that verse, vowels included
PASS: 276 questions have an id of their own, four options and one right answer
PASS: 276 questions and 50 lesson examples quote their verse letter for letter, vowels included
PASS: 194 words with a stored verse beside them are in that verse, vowels included
PASS: Every lesson entry has a line in content-review.json
  47 of 47 compared with a book
```

The second script had been printing a warning since June, and the build passed anyway. In October I went through the 29 questions on its list. 25 cited the wrong verse, and four used a phrase that isn't in the Qur'an at all. I fixed or removed them, and now the script stops the build.

The 47 lesson entries were compared with a printed tajweed mushaf and with tajweed works such as Ibn al-Jazari's al-Nashr and al-Marsafi's Hidayat al-Qari on 27 December 2026. [content-review.json](src/data/content-review.json) names the pages for each entry, and the [changelog](docs/CHANGELOG.md) lists the rules that were corrected. Where the books differ, the lesson says so.

The text and the rules are those of Hafs 'an 'Asim, and the rules follow the way of al-Shatibiyyah. There's one recitation of Warsh 'an Nafi' in the list of surahs. It's kept apart, and it says so before it plays.

## Run it

```bash
npm install
npm run dev
```

It opens on http://localhost:3000. `npm test` runs the unit tests and `npm run e2e` the browser ones.

There's no account, and your progress stays in your browser. Once you've opened the site, the lessons, the quizzes and the exercises work offline, and so do the mushaf pages you've opened. Sound needs a connection.

## What it doesn't do yet

No tajweed teacher has gone through the lessons. The 47 of 47 above means that each entry was compared with books. A book can't tell you how your own reciting sounds, so learn with a teacher if you can. Nobody who teaches anatomy has looked at the drawings of the mouth either.

Some reciters have files on the audio sites that are missing, are cut short, or hold another verse. For those verses the default reciter reads instead, and the player says so. The ones that are known are listed in [reciters.ts](src/lib/reciters.ts), and most files haven't been listened to.

## More

[Adding or changing a question](docs/CONTENT.md), [where the pages, the text, the sound and the colours come from](docs/sources.md), and the [changelog](docs/CHANGELOG.md). The code is under the [MIT licence](LICENSE).
