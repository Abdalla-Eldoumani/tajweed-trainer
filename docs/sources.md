# Sources and attribution

This page lists what the site uses and who made it. If you reuse the project, keep these credits and follow each source's own terms.

## The pages of the mushaf

- **The fonts are the King Fahd Complex's**, version 4, for the mushaf it printed in 1441 AH. There's one for each of the 604 pages, with a glyph for every word as Uthman Taha wrote it and the tajweed colours inside. The site loads them from the Quran Foundation (`https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/`), which asks for a credit, and that's in the footer. They aren't in this repo and the service worker doesn't keep them, because the fonts say they aren't for sale and can't be published without the Complex's permission.
- **Where each colour sits** was read out of the fonts by `scripts/mushaf-glyphs.py`, so that a line can go from a letter to the words under it. It writes `src/data/mushaf-glyphs.jsonl`, about 4 kB a page, and the first verse of every page.
- **What a note says** comes from the colour. The rule's name comes from Quran.com's coloured text, where the two could be matched. They could for 97% of the coloured parts that have a name there. For the others the site gives only what the colour says. The text has no name for a heavy letter, so that one is only a colour everywhere.
- **Two rules are named again.** A madd at the end of a word with its hamzah in the next word is munfasil. Quran.com calls 495 of those muttasil, and 240 more in words like يَـٰٓأَيُّهَا (2:21) and هَـٰٓؤُلَآءِ (2:31), which are two words in one (al-Marsafi, Hidayat al-Qari 1:283). The site says munfasil.
- **A saad read as a seen.** In 2:245 and 7:69 the mushaf prints a small seen over the saad and the saad in grey. By the way of al-Shatibiyyah, Hafs says a seen there (Hidayat al-Qari 2:577), so the note says that.
- **The thin box is off.** The fonts can draw a box round what changes when you stop on a word. I found nobody who says that this is what it means, so the site doesn't draw it.
- **Small things in the fonts.** In ten words a coloured shape lies under another one and can't be seen, so it has no note. In 40:77 two words are one glyph, so they light up together. The raa of the last word of 89:4 and of 54:16 is printed heavy. Both ways are read when you stop there, and the lesson says which one is preferred.

## The text behind the pages

- **Quran.com's API** (`https://api.quran.com/api/v4`) sends each verse in two fields. `text_uthmani` has the letters. `text_uthmani_tajweed` has the colours as `<tajweed class="...">` markup, but it leaves a letter out of 454 words and joins two words in 2:181 and 13:37. So the site takes the letters of the first and the colours of the second, and `src/lib/coloured-verse.ts` puts them together. Translations, tafsirs, word meanings and the names of the surahs come from the same API. It's free and needs no key.
- **It's what a screen reader reads, what you copy, and what shows until the page's font is there or when it can't be had.** Then it's drawn in Amiri Quran with the same colours, from `src/lib/text-inks.ts`.
- **It has the stopping signs of an older printing** on about 380 words, and 22 pages began with another verse. The pages show the printing of 1441 AH.
- **Two marks are changed for drawing only.** The API writes every sukoon as U+0652, which fonts made for the Qur'an draw as the circle over a silent letter, and every tanween the same. The site draws the head of a khaa and the open tanween where the King Fahd text has them. The script above checks both, word by word over the whole Qur'an.
- **What the site writes its own way.** A pause sign sits on its word, and a tanween before baa is one vowel with the small meem, as the mushaf prints them. In two verses the markup names the wrong rule (17:7 and 75:27), and in 78 it leaves a madd or a hidden noon without its colour. Those 80 places get the colour of their rule. Nothing else about the verse changes.
- **Checked against the King Fahd text.** The letters of all 6,236 verses were compared with the Complex's Hafs text (`text_qpc_hafs` in the same API) on 27 December 2026, and they agree. 23 verses write the same letters with another code or space.
- **The verses in the lessons and quizzes** are stored in `src/data/verse-snapshots.json`, so they work offline.

## Tajweed rules

The lessons were compared with these works on 27 December 2026, and [content-review.json](../src/data/content-review.json) has the pages for each entry. The first is a printed mushaf. The others were read on shamela.ws, which gives the page numbers of the printed books.

| Work | Author |
| --- | --- |
| Mushaf al-Tajweed (مصحف التجويد), Dar al-Ma'rifah, Damascus, 4th printing, 1420 AH, pages 49 to 62 of its appendix | |
| [al-Nashr](https://shamela.ws/book/22642) (النشر في القراءات العشر) | Ibn al-Jazari |
| [al-Tamhid](https://shamela.ws/book/8194) (التمهيد في علم التجويد) | Ibn al-Jazari |
| [al-Muqaddimah al-Jazariyyah](https://shamela.ws/book/581) (المقدمة الجزرية) | Ibn al-Jazari |
| [Tuhfat al-Atfal](https://shamela.ws/book/9632) (تحفة الأطفال) | Sulayman al-Jamzuri |
| [Hidayat al-Qari](https://shamela.ws/book/22869) (هداية القاري إلى تجويد كلام الباري) | Abd al-Fattah al-Marsafi |
| [Ghayat al-Murid](https://shamela.ws/book/7311) (غاية المريد في علم التجويد) | Atiyyah Qabil Nasr |
| [Ilal al-Wuquf](https://shamela.ws/book/30007) (علل الوقوف) | al-Sajawandi |
| [al-Muharrar](https://shamela.ws/book/13896) (المحرر في علوم القرآن) | Musa'id al-Tayyar |
| [Liqa'at Multaqa Ahl al-Hadith](https://shamela.ws/book/4382) (لقاءات ملتقى أهل الحديث بالعلماء), part 13 | Musa'id al-Tayyar |
| [Qawa'id al-Tajweed](https://shamela.ws/book/11301) (قواعد التجويد) | Abd al-Aziz al-Qari |
| [Mu'jam Ulum al-Quran](https://shamela.ws/book/38068) (معجم علوم القرآن) | Ibrahim al-Jarmi |
| [al-Mizan](https://shamela.ws/book/38104) (الميزان في أحكام تجويد القرآن) | Faryal al-Abd |
| [Fath Rabb al-Bariyyah](https://shamela.ws/book/21580) (فتح رب البرية شرح المقدمة الجزرية) | Safwat Mahmud Salim |
| [al-Wafi](https://shamela.ws/book/37615) (الوافي في كيفية ترتيل القرآن الكريم) | Ahmad al-Hafyan |
| [Lata'if al-Isharat](https://shamela.ws/book/30041) (لطائف الإشارات لفنون القراءات) | al-Qastallani |
| [al-Durr al-Nathir](https://shamela.ws/book/16999) (الدر النثير والعذب النمير) | al-Malaqi |
| [al-Rawdah al-Nadiyyah](https://shamela.ws/book/17065) (الروضة الندية شرح متن الجزرية) | Mahmud al-Abd |
| [Safahat fi Ulum al-Qira'at](https://shamela.ws/book/8639) (صفحات في علوم القراءات) | Abd al-Qayyum al-Sindi |

## Recitation audio

- **Quran.com Foundation API v4** for per-ayah audio (`/recitations/{id}/by_ayah/{key}`). The returned paths resolve to the Quran.com audio CDNs (`verses.quran.com` and the `quranicaudio.com` mirrors).
- **EveryAyah** (`https://everyayah.com`) for most of the reciters, served as per-ayah files. Their file paths are built from the folders recorded in `src/lib/reciters.ts`.
- **Warsh narration (separate):** one per-surah recitation (Younes Souilass), behind a disclaimer on the list of surahs and served from `https://server16.mp3quran.net`. It's kept apart from the other reciters, because the text and the colours here are those of Hafs from Asim.

The full list is in `src/lib/reciters.ts`. The default is Mahmoud Khalil Al-Husary in the mu'allim (teaching) style, which is slow and clear. Where a reciter's file for a verse is missing, cut short or holds another verse, he reads it instead and the player says so.

## The colours

There are eight, and each one means a rule. Nothing else on the site has a colour.

| Colour | What to do | Which rules |
| --- | --- | --- |
| Gold | hold 2 | the small alif, waw and yaa |
| Orange | hold 2, 4 or 6 | the madd when you stop, and leen |
| Red | hold 4 or 5 | muttasil and munfasil |
| Dark red | hold 6 | lazim |
| Green | through the nose, 2 | ghunnah, ikhfaa, iqlab, idgham with ghunnah |
| Dark blue | heavy | the heavy letters, raa and the laam of Allah's name when they're heavy |
| Light blue | bounce | qalqalah |
| Grey | silent | what's written and not said |

They're the Complex's own colours in slightly different shades, one set for each of the five papers, in `src/lib/inks.ts`. `scripts/verify-themes.mjs` checks that all of them can be read on every paper and that no two look alike.

## Fonts

- **Markazi Text** for everything that isn't the Qur'an, in both languages. It was drawn as one family for Arabic and Latin.
- **Amiri Quran** for the text version, and for the letter in the icon.
- Single letters in the lessons are drawn in the Complex's Hafs font, loaded from the Quran Foundation like the pages.

Markazi Text and Amiri Quran are under the SIL Open Font License and served from the site itself.

`src/fonts/small-alif.woff2` holds one letter of Amiri Quran. The coloured text from Quran.com writes some small alifs with a character that Amiri Quran doesn't have, and browsers drew an alif with a hamza in its place. `src/fonts/small-alif.py` builds it.

## The drawings of the mouth

They were made for this site. The proportions are those of plate 994 in Gray's Anatomy (1918), with the jaw a little lower so there's room to see the tongue, and each letter stands where the lesson's books put it. Nobody who teaches tajweed or anatomy has checked them.

## Who writes what

The site shows the letters and vowels of the Qur'an as its source gives them and never writes any. [How the text is checked](../README.md#how-the-text-is-checked) is in the README.

## Licence

The code is under the [MIT licence](../LICENSE). That covers what was written for this project. The text of the Qur'an, the recitations, the data and the fonts above stay under their own terms.
