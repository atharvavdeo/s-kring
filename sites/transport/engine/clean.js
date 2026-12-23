// Every digit people type in India, written as 0-9. Each block runs from zero to nine.
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0x1c50, 0xabf0];
const digit = c => { const n = c.codePointAt(0), z = ZEROS.find(z => n >= z && n <= z + 9); return z === undefined ? c : String(n - z); };
const tidyLine = s => s.normalize("NFKC").replace(/\p{Nd}/gu, digit).replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim();
// For text we keep and show. Malayalam, Bengali, Urdu and others need the two joiners (U+200C, U+200D).
export const tidy = raw => tidyLine(String(raw ?? ""));
// For comparing words. Joiners are dropped, so both spellings match.
export const clean = raw => tidyLine(String(raw ?? "").replace(/[\u200c\u200d]/g, ""));
