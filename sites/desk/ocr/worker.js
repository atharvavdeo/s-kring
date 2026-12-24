// Reads the words in a picture. It runs in its own thread, on this device. The picture is never sent anywhere.
// The reader is Tesseract (Apache-2.0, see LICENSE.txt). It is loaded only when somebody adds a scan or a photo.
importScripts("core.js");
let ready;
async function start() {
  const [T, box] = await Promise.all([TesseractCore({ locateFile: () => new URL("core.wasm", self.location.href).href }), fetch("eng.data")]);
  if (!box.ok) throw new Error("no language file");
  T.FS.writeFile("eng.traineddata", new Uint8Array(await new Response(box.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()));
  const api = new T.TessBaseAPI(); if (api.Init(null, "eng", 1) === -1) throw new Error("the reader did not start");
  // Columns stay apart, so a label and the value beside it are not run together.
  api.SetVariable("preserve_interword_spaces", "1"); return { T, api };
}
self.onmessage = async ({ data: { id, picture, turn = 0, mode = "3" } }) => {
  try {
    const { T, api } = await (ready ||= start());
    T.FS.writeFile("/input", new Uint8Array(picture));
    api.SetVariable("tessedit_pageseg_mode", mode);
    if (api.SetImageFile(1, turn * Math.PI / 180) === 1) throw new Error("not a picture");
    api.Recognize(null);
    // One row for each word: line, place, size, and how sure the reader is.
    const words = api.GetTSVText(0).split("\n").map(r => r.split("\t")).filter(c => c[0] === "5" && c[11]?.trim()).map(c => ({ line: `${c[2]}.${c[3]}.${c[4]}`, x: +c[6], y: +c[7], w: +c[8], h: +c[9], sure: +c[10], str: c.slice(11).join(" ") }));
    T.FS.unlink("/input"); self.postMessage({ id, words });
  } catch (e) { self.postMessage({ id, error: String(e?.message || e) }); }
};
