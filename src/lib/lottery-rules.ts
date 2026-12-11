/* Pure rules for the lottery checker (no database access), so checks also work offline. */

export const LOTTERY_MAX_CHARS = 20000;
export const LOTTERY_NOTICE_MAX_CHARS = 500;
export const LOTTERY_TITLE_MAX_CHARS = 150;

export type NoticeStyle = "marquee" | "normal" | "blink";

export type LotteryNotice = {
  text: string;
  style: NoticeStyle;
};

export type LotteryDraw = {
  id: string;
  title: string;
  body: string;
};

export type LotteryDisplayBlock =
  | { type: "system"; text: string }
  | { type: "prize"; text: string; tickets: string[] };

const NOTICE_PREFIX = "[[NOTICE:";
const NOTICE_SUFFIX = "]]";
const DRAW_SPLIT = "\n[[DRAW_SEP]]\n";
const DRAW_TITLE_PREFIX = "[[DRAW_TITLE:";
const DRAW_TITLE_SUFFIX = "]]";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const LETTERS = "\u1000-\u103F\u104A-\u109F";
const TICKET = new RegExp(`([${LETTERS}]+)[\\s\\-–.()/]*(\\d+)`, "g");

const tidy = (raw: string) => raw.normalize("NFC").replace(/[\u200B-\u200D\uFEFF]/g, "");

function latinDigits(text: string): string {
  return text.replace(/[၀-၉]/g, (ch) => String(MM_DIGITS.indexOf(ch)));
}

const clean = (raw: string) => latinDigits(tidy(raw));

const keyOf = (letters: string | undefined, digits: string) =>
  (letters ?? "").replace(new RegExp(`[^${LETTERS}]`, "g"), "") + digits;

/**
 * Checks whether a line is a prize/system heading vs a line containing lottery tickets.
 * Headings like "ဆတိုးထီဆုကြီး စနစ် - ကျပ်သိန်း ၁၅၀၀" or "(ဂဏန်း ၅ လုံး ထီစနစ် - ၅၀ ကြိမ်မြောက်)"
 * are preserved intact and never mistaken for ticket numbers.
 */
function classifyLine(shown: string):
  | { kind: "system"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "tickets"; tickets: { display: string; key: string }[] } {
  const cleanLine = shown.replace(/^[•·\-\*]\s*/, "").trim();

  // Lines starting with "(" like "(ဂဏန်း ၅ လုံး ထီစနစ် - ၅၀ ကြိမ်မြောက်)" are system headers
  if (cleanLine.startsWith("(") && cleanLine.endsWith(")")) {
    return { kind: "system", text: cleanLine };
  }

  // Lines containing prize keywords like ဆု, ကျပ်, သိန်း, စနစ်, ကြိမ် are always headings
  if (/(ဆု|ကျပ်|သိန်း|စနစ်|ကြိမ်)/.test(cleanLine)) {
    return { kind: "heading", text: cleanLine };
  }

  const matches = Array.from(latinDigits(cleanLine).matchAll(TICKET));
  if (!matches.length) {
    return { kind: "heading", text: cleanLine };
  }

  // Extract the original substring (keeping Burmese or Latin digits as typed by Admin)
  const tickets: { display: string; key: string }[] = [];
  for (const m of matches) {
    const start = m.index ?? 0;
    const rawDisplay = cleanLine.slice(start, start + m[0].length).trim();
    const key = keyOf(m[1], m[2]);
    tickets.push({ display: rawDisplay, key });
  }

  return { kind: "tickets", tickets };
}

/** Extracts the notice and list of draws (အကြိမ်ရေခွဲ) from stored database text. */
export function extractLotteryStore(raw: string): {
  notice: LotteryNotice | null;
  draws: LotteryDraw[];
} {
  let remaining = tidy(raw);
  let notice: LotteryNotice | null = null;

  if (remaining.startsWith(NOTICE_PREFIX)) {
    const endIdx = remaining.indexOf(NOTICE_SUFFIX);
    if (endIdx !== -1) {
      const meta = remaining.slice(NOTICE_PREFIX.length, endIdx);
      const colonIdx = meta.indexOf(":");
      const rawStyle = colonIdx !== -1 ? meta.slice(0, colonIdx) : "normal";
      const style: NoticeStyle =
        rawStyle === "marquee" || rawStyle === "blink" || rawStyle === "normal" ? rawStyle : "normal";
      const text = colonIdx !== -1 ? meta.slice(colonIdx + 1) : "";
      remaining = remaining.slice(endIdx + NOTICE_SUFFIX.length).replace(/^\r?\n/, "");
      notice = text.trim() ? { text, style } : null;
    }
  }

  // Backward compatibility with single [[TITLE:...]] format
  if (remaining.startsWith("[[TITLE:")) {
    const endIdx = remaining.indexOf("]]");
    if (endIdx !== -1) {
      const legacyTitle = remaining.slice(8, endIdx).trim();
      const legacyBody = remaining.slice(endIdx + 2).replace(/^\r?\n/, "");
      return {
        notice,
        draws: legacyTitle || legacyBody.trim()
          ? [{ id: "draw-0", title: legacyTitle || "ထီပေါက်စဉ်", body: legacyBody }]
          : [],
      };
    }
  }

  if (!remaining.trim()) {
    return { notice, draws: [] };
  }

  const rawChunks = remaining.split(DRAW_SPLIT);
  const draws: LotteryDraw[] = rawChunks.map((chunk, idx) => {
    let textChunk = chunk.trim();
    let title = "";
    if (textChunk.startsWith(DRAW_TITLE_PREFIX)) {
      const endIdx = textChunk.indexOf(DRAW_TITLE_SUFFIX);
      if (endIdx !== -1) {
        title = textChunk.slice(DRAW_TITLE_PREFIX.length, endIdx).trim();
        textChunk = textChunk.slice(endIdx + DRAW_TITLE_SUFFIX.length).replace(/^\r?\n/, "");
      }
    }
    return {
      id: `draw-${idx}`,
      title,
      body: textChunk,
    };
  });

  return { notice, draws };
}

/** Packs notice and multiple draws into a single string for database storage. */
export function packLotteryStore(notice: LotteryNotice | null, draws: LotteryDraw[]): string {
  const parts: string[] = [];

  if (notice && notice.text.trim()) {
    const safeText = Array.from(notice.text.trim()).slice(0, LOTTERY_NOTICE_MAX_CHARS).join("");
    parts.push(`${NOTICE_PREFIX}${notice.style}:${safeText}${NOTICE_SUFFIX}`);
  }

  const validDraws = draws.filter((d) => d.title.trim() || d.body.trim());
  if (validDraws.length > 0) {
    const packedDraws = validDraws.map((d) => {
      const safeTitle = Array.from(d.title.trim()).slice(0, LOTTERY_TITLE_MAX_CHARS).join("");
      const cleanBody = d.body.trim();
      if (safeTitle) {
        return cleanBody
          ? `${DRAW_TITLE_PREFIX}${safeTitle}${DRAW_TITLE_SUFFIX}\n${cleanBody}`
          : `${DRAW_TITLE_PREFIX}${safeTitle}${DRAW_TITLE_SUFFIX}`;
      }
      return cleanBody;
    });
    parts.push(packedDraws.join(DRAW_SPLIT));
  }

  return parts.join("\n");
}

/** Builds structured blocks for displaying all prizes, system headers, and ticket numbers in User App. */
export function buildDisplayBlocks(body: string): LotteryDisplayBlock[] {
  const blocks: LotteryDisplayBlock[] = [];
  let currentPrizeBlock: { type: "prize"; text: string; tickets: string[] } | null = null;

  for (const rawLine of tidy(body).split(/\r?\n/)) {
    const shown = rawLine.trim();
    if (!shown) continue;

    const classified = classifyLine(shown);
    if (classified.kind === "system") {
      blocks.push({ type: "system", text: classified.text });
      currentPrizeBlock = null;
    } else if (classified.kind === "heading") {
      currentPrizeBlock = { type: "prize", text: classified.text, tickets: [] };
      blocks.push(currentPrizeBlock);
    } else {
      if (!currentPrizeBlock) {
        currentPrizeBlock = { type: "prize", text: "ထီပေါက်စဉ်များ", tickets: [] };
        blocks.push(currentPrizeBlock);
      }
      for (const t of classified.tickets) {
        if (!currentPrizeBlock.tickets.includes(t.display)) {
          currentPrizeBlock.tickets.push(t.display);
        }
      }
    }
  }

  return blocks;
}

export type LotteryIndex = {
  prizes: Map<string, { prize: string; drawTitle: string }[]>;
  prizeCount: number;
  ticketCount: number;
};

export function parseLottery(rawOrBody: string, drawTitleOverride?: string): LotteryIndex {
  const prizes = new Map<string, { prize: string; drawTitle: string }[]>();
  const names = new Set<string>();

  // If raw store is passed, parse all draws; if single draw body is passed, parse that draw.
  const store = extractLotteryStore(rawOrBody);
  const drawsToParse: LotteryDraw[] =
    drawTitleOverride !== undefined
      ? [{ id: "single", title: drawTitleOverride, body: rawOrBody }]
      : store.draws;

  for (const draw of drawsToParse) {
    let currentPrize = "";
    for (const rawLine of tidy(draw.body).split(/\r?\n/)) {
      const shown = rawLine.trim();
      if (!shown) continue;
      const classified = classifyLine(shown);
      if (classified.kind === "system") {
        continue;
      }
      if (classified.kind === "heading") {
        currentPrize = classified.text;
        names.add(currentPrize);
        continue;
      }
      for (const t of classified.tickets) {
        const list = prizes.get(t.key) ?? [];
        const exists = list.some((item) => item.prize === currentPrize && item.drawTitle === draw.title);
        if (!exists) {
          list.push({ prize: currentPrize, drawTitle: draw.title });
        }
        prizes.set(t.key, list);
      }
    }
  }

  return { prizes, prizeCount: names.size, ticketCount: prizes.size };
}

export type LotteryCheck =
  | { status: "invalid" }
  | { status: "win"; ticket: string; matches: { prize: string; drawTitle: string }[] }
  | { status: "lose"; ticket: string; missingLetter: boolean };

export function checkTicket(index: LotteryIndex, query: string): LotteryCheck {
  const first = clean(query).matchAll(TICKET).next().value;
  if (!first) return { status: "invalid" };
  const letter = first[1];
  const digits = first[2];
  const ticket = keyOf(letter, digits);

  const exactMatches = index.prizes.get(ticket);
  if (exactMatches?.length) {
    return { status: "win", ticket, matches: [...exactMatches] };
  }

  const sortedEntries = Array.from(index.prizes.entries()).sort(
    (a, b) => b[0].length - a[0].length
  );

  for (const [savedKey, matchList] of sortedEntries) {
    if (ticket.startsWith(savedKey)) {
      return { status: "win", ticket, matches: [...matchList] };
    }
  }

  return { status: "lose", ticket, missingLetter: !letter };
}

export function validateLotteryText(text: string): string {
  if (Array.from(text).length > LOTTERY_MAX_CHARS * 3) {
    throw new Error("စာလုံးရေ သတ်မှတ်ချက်ထက် မကျော်ရပါ။");
  }
  return text;
}
