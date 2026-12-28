"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { BackIcon, CloseIcon, NextIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useMemorization } from "@/hooks/useMemorization";
import { useLitWord } from "@/hooks/useLitWord";
import { usePlayer } from "@/hooks/usePlayer";
import { useReader } from "@/hooks/useReader";
import { useSettings } from "@/hooks/useSettings";
import { useVerseNotes } from "@/hooks/useVerseNotes";
import { parsePage, parseWords, type InkedPart, type RawPage, type RawWord } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { INKS, type Ink } from "@/lib/inks";
import { setPage, type PageWord } from "@/lib/mushaf-page";
import { TOTAL_MUSHAF_PAGES } from "@/lib/navigation";
import { useNoteText } from "@/lib/note-text";
import { pageFontUrl, type Inking } from "@/lib/page-font";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { ruleFor } from "@/lib/rules";
import { setLastRead } from "@/lib/storage";
import type { TextWord } from "@/lib/text-inks";
import { surahName, toArabicIndic } from "@/lib/utils";
import type { MushafPageData, SurahHeader } from "@/lib/types";
import { Jump } from "./Jump";
import { KeyInWords } from "./KeyInWords";
import { MushafPage, type Look } from "./MushafPage";
import { ReaderMenu } from "./ReaderMenu";
import { StoppedListening } from "./StoppedListening";
import { useTurning } from "./useTurning";
import { useVerseList } from "./useVerseList";
import { WordPanel } from "./WordPanel";

interface MushafReaderProps {
  page: number;
  glyphs: RawPage;
  /** The words of the basmala, when a surah on the page opens with it. */
  basmala: { glyphs: RawWord[]; words: TextWord[] } | null;
  data: MushafPageData;
  surahs: SurahHeader[];
}

export function MushafReader({ page, glyphs, basmala, data, surahs }: MushafReaderProps) {
  const { settings, updateSettings } = useSettings();
  const { t, isAr } = useTranslation();
  const router = useRouter();
  const wide = useIsDesktop();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const setting = useMemo(
    () => setPage(parsePage(glyphs), Object.fromEntries(data.verses.map(({ verseKey, tajweedHtml }) => [verseKey, tajweedHtml]))),
    [glyphs, data],
  );
  const words = useMemo(() => setting.lines.flatMap((line) => (line.kind === "words" ? line.words : [])), [setting]);
  const opening = useMemo(() => (basmala && { glyphs: parseWords(basmala.glyphs), words: basmala.words }), [basmala]);

  const [open, setOpen] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [jumping, setJumping] = useState(false);
  const word = open === null ? null : words[open];
  const side = word ? "word" : menu ? "menu" : null;
  const close = useCallback(() => {
    setOpen(null);
    setMenu(false);
  }, []);

  const swipe = useTurning(page);
  const { look, uncover } = useLook(words, open);
  const colours = useColours();

  // A link from a lesson or a search has ?v=surah:ayah. Read once, from the address, because useSearchParams
  // would stop the page from being built ahead.
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("v");
    const at = words.findIndex(({ verse, marker }) => marker && verse === key);
    if (at === -1) return;
    setOpen(at);
    document.querySelector(`[data-verse-key="${key}"]`)?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    updateSettings({ lastMushafPage: page });
    setLastRead(data.verses[0].verseKey, page);
    // Turning a page never loads its address, so ask the service worker to keep it for offline.
    navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ save: `/mushaf/page/${page}` }));
  }, [page, data, updateSettings]);

  // Most pages are built on the first visit, so the neighbours are fetched early, and the next one's font too.
  useEffect(() => {
    if (page > 1) router.prefetch(`/mushaf/page/${page - 1}`);
    if (page === TOTAL_MUSHAF_PAGES) return;
    router.prefetch(`/mushaf/page/${page + 1}`);
    const link = Object.assign(document.createElement("link"), { rel: "prefetch", as: "font", href: pageFontUrl(page + 1), crossOrigin: "anonymous" });
    document.head.append(link);
    return () => link.remove();
  }, [page, router]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setJumping(true);
      } else if (event.key === "Escape" && wide) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wide, close]);

  const press = (pressed: PageWord) => {
    if (uncover(pressed.verse)) return;
    setMenu(false);
    setOpen(pressed.at);
  };

  const first = data.verses[0];
  const header = (surah: number) => surahs.find((own) => own.number === surah)!;
  const nameOf = (surah: number) => surahName(header(surah), isAr);
  const player = usePlayer((s) => s.status);
  const playing = player === "playing" || player === "loading";
  // Pressing play after a pause goes on from there, if that's on this page.
  const halfway = usePlayer((s) => {
    const current = s.queue[s.index];
    return s.status === "paused" && s.mode === "continuous" && !!current && data.verses.some(({ verseKey }) => verseKey === `${current.surah}:${current.ayah}`);
  });
  const playFrom = (surah: number, ayah: number) =>
    usePlayer.getState().playSurah(surah, ayah, header(surah).versesCount, { reciter: settings.reciter, speed: settings.playbackSpeed, surahName: nameOf(surah) });
  const play = () => {
    const state = usePlayer.getState();
    if (playing) state.pause();
    else if (halfway) state.resume();
    else playFrom(first.surah, first.ayah);
  };

  const title =
    side === "word"
      ? word!.marker
        ? `${nameOf(Number(word!.verse.split(":")[0]))} ${isAr ? toArabicIndic(word!.verse) : word!.verse}`
        : t("read.wordAt")
            .replace("{surah}", nameOf(Number(word!.verse.split(":")[0])))
            .replace("{ref}", isAr ? toArabicIndic(word!.verse) : word!.verse)
            .replace("{n}", num(word!.word + 1))
      : t("read.settings");
  const contents =
    side === "word" ? (
      <WordPanel page={page} word={word!} verse={words.filter(({ verse }) => verse === word!.verse)} surah={header(Number(word!.verse.split(":")[0]))} onMove={(to) => setOpen(to.at)} />
    ) : side === "menu" ? (
      <ReaderMenu page={page} surahName={nameOf(first.surah)} onPlaySurah={() => playFrom(first.surah, 1)} />
    ) : null;

  const pageLink = (to: number, label: string, icon: React.ReactNode) => (
    <ButtonLink href={`/mushaf/page/${to}`} variant="ghost" aria-label={label} title={label} aria-disabled={to < 1 || to > TOTAL_MUSHAF_PAGES || undefined} tabIndex={to < 1 || to > TOTAL_MUSHAF_PAGES ? -1 : undefined}>
      {icon}
    </ButtonLink>
  );

  return (
    <div className="pb-10 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-x-16 print:block print:p-0">
      <div className="min-w-0">
        <div className="flex min-h-14 items-center justify-between gap-x-3 whitespace-nowrap print:hidden sm:min-h-16 sm:justify-start sm:gap-x-8">
          <Button variant="ghost" className="no-underline" onClick={play}>
            {playing ? <PauseIcon /> : <PlayIcon />}
            <span className="underline decoration-1 underline-offset-[0.22em]">
              {playing ? t("player.pause") : halfway ? t("player.play") : <PlayWords t={t} />}
            </span>
          </Button>
          <div className="flex items-center max-sm:absolute">
            <span className="hidden sm:contents">{pageLink(page - 1, t("mushaf.previousPage"), <BackIcon />)}</span>
            <h1 className="whitespace-nowrap font-bold max-sm:sr-only sm:min-w-24 sm:text-center">
              {t("mushaf.pageNumber")} {num(page)}
            </h1>
            <span className="hidden sm:contents">{pageLink(page + 1, t("mushaf.nextPage"), <NextIcon />)}</span>
          </div>
          <Button variant="ghost" onClick={() => setJumping(true)}>
            {t("read.jumpTo")}
          </Button>
          <span title={t("read.notesHint")}>
            <Check checked={!!settings.mushafNotes} onChange={(mushafNotes) => updateSettings({ mushafNotes })} className="gap-2">
              {t("read.notes")}
            </Check>
          </span>
          <Button variant="ghost" aria-expanded={side === "menu"} onClick={() => (setOpen(null), setMenu(side !== "menu"))}>
            {t("mushaf.more")}
          </Button>
        </div>

        <div {...swipe}>
          <MushafPage
            page={page}
            setting={setting}
            juz={data.juzNumber}
            surahs={surahs}
            basmala={opening}
            look={look}
            onPress={press}
            {...colours}
          />
        </div>

        <nav className="mt-4 flex justify-between gap-4 print:hidden" aria-label={t("mushaf.turnPage")}>
          {page > 1 ? (
            <ButtonLink href={`/mushaf/page/${page - 1}`} variant="ghost">
              {t("mushaf.pageNumber")} {num(page - 1)}
            </ButtonLink>
          ) : (
            <span />
          )}
          {page < TOTAL_MUSHAF_PAGES && (
            <ButtonLink href={`/mushaf/page/${page + 1}`} variant="ghost">
              {t("mushaf.pageNumber")} {num(page + 1)}
            </ButtonLink>
          )}
        </nav>
        <div className="lg:hidden print:hidden">
          <StoppedListening />
        </div>
      </div>

      {/* The margin. On a narrower screen its contents come up as a sheet. */}
      <aside className="hidden lg:block print:hidden">
        <div className="sticky top-4 max-h-[calc(100dvh-1rem-var(--player))] overflow-y-auto overscroll-contain pb-6 pe-3 ps-1">
          {side ? (
            <div role="dialog" aria-label={title}>
              <div className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-4 bg-paper">
                <h2 className="text-h3 font-bold">{title}</h2>
                <button type="button" onClick={close} aria-label={t("reading.close")} className="-me-3 grid size-11 shrink-0 place-items-center">
                  <CloseIcon />
                </button>
              </div>
              {wide && contents}
            </div>
          ) : (
            <div className="space-y-6 pt-[1.1rem]">
              <p>{t("read.pressAWord")}</p>
              <KeyInWords />
              <StoppedListening />
            </div>
          )}
        </div>
      </aside>
      {wide === false && (
        <Sheet open={side !== null} onClose={close} title={title}>
          {contents}
        </Sheet>
      )}

      <Jump open={jumping} onClose={() => setJumping(false)} surahs={surahs} />
    </div>
  );
}

/** "Play the page", and only "Play" where the row is short of room. */
const PlayWords = ({ t }: { t: (key: string) => string }) => (
  <>
    <span className="sm:hidden">{t("player.play")}</span>
    <span className="hidden sm:inline">{t("read.playPage")}</span>
  </>
);

/** How each word looks: which one is recited, which are covered or faded. */
function useLook(words: PageWord[], open: number | null) {
  const { follow, coverKnown, coverPage, uncover: byEar, fade } = useReader();
  const { isMemorized } = useMemorization();
  const { hasNote } = useVerseNotes();
  const { list: picked } = useVerseList();
  // Verses uncovered by hand, until the page is turned or the covers change.
  const [bare, setBare] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => setBare(new Set()), [coverPage, coverKnown]);

  const current = usePlayer((s) => {
    const verse = s.queue[s.index];
    return verse && s.status !== "idle" ? `${verse.surah}:${verse.ayah}` : null;
  });
  const sounding = usePlayer((s) => s.status === "playing" || s.status === "loading");
  const count = useMemo(() => words.filter(({ verse, marker }) => verse === current && !marker).length, [words, current]);
  const [surah, ayah] = (current ?? "0:0").split(":").map(Number);
  const lit = useLitWord(surah, ayah, count, true);

  const opened = open === null ? null : words[open];
  const kept = (sounding ? current : null) ?? opened?.verse ?? null;
  const isCovered = (verse: string) => !bare.has(verse) && (coverPage || (coverKnown && isMemorized(verse)));

  const look: Look = ({ at, verse, word, marker }) => {
    const says: string[] = [];
    if (verse === current && sounding) says.push("playing");
    if (follow && verse === current && word === lit && !marker) says.push("lit");
    if (at === open) says.push("open");
    if (!marker) {
      // Word by word, a covered verse comes out as it's recited, and so does every verse with that turned on.
      const byVoice = verse === current && lit !== null && (byEar || isCovered(verse));
      if (byVoice ? word > lit : isCovered(verse)) says.push("covered");
    } else {
      // The numbers stay, to say which verse is which.
      if (isCovered(verse)) says.push("closed");
      if (picked.includes(verse)) says.push("picked");
      if (hasNote(verse)) says.push("noted");
    }
    if (fade && kept && verse !== kept) says.push("faded");
    return says.join(" ");
  };

  /** Uncovers a verse, and says whether there was anything to uncover. */
  const uncover = (verse: string) => {
    if (!isCovered(verse)) return false;
    setBare((before) => new Set(before).add(verse));
    return true;
  };
  return { look, uncover };
}

/** Which rules are coloured and noted: all of them, one ink, or one rule by name. */
function useColours() {
  const { settings } = useSettings();
  const only = useReader((s) => s.only);
  const noteText = useNoteText();

  return useMemo(() => {
    const rule = ruleFor(only);
    const ink = rule?.ink ?? ((INKS as readonly string[]).includes(only) ? (only as Ink) : null);
    const has = (part: InkedPart) => (rule ? part.rules.includes(rule.id) : part.ink === ink);
    return {
      inkings: (ink ? ["plain", ink] : ["full"]) as readonly Inking[],
      inking: ({ glyph }: PageWord): Inking => (!ink ? "full" : glyph.parts.some(has) ? ink : "plain"),
      noteFor: settings.mushafNotes ? (part: InkedPart) => (!ink || has(part) ? noteText(part) : null) : undefined,
    };
  }, [only, settings.mushafNotes, noteText]);
}
