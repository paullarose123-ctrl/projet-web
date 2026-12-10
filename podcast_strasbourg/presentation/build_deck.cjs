// Présentation orale (Canva) — « Neighbors Who Don't Pay Rent »
// DA reprise du modèle Canva : marron / crème / lavande, titres en police d'affichage, texte en Poppins.
// node build_deck.cjs  ->  presentation_neighbors.pptx (à importer dans Canva)
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const IMG = (f) => path.join(__dirname, "img", f);
const OUT = path.join(__dirname, "presentation_neighbors.pptx");

const THEME = {
  name: "Neighbors (DA Canva)",
  headFontFace: "Abril Fatface",
  bodyFontFace: "Poppins",
  colors: {
    dk1: "3A1808", // marron
    lt1: "FFFFFF",
    dk2: "6B4A33", // marron clair (texte secondaire)
    lt2: "FCF6BE", // crème (fond)
    accent1: "B8C7F9", // lavande
    accent2: "FFF9C7", // crème des cartes
    accent3: "FEFCC1", // crème des titres sur marron
    accent4: "8E9FE8", // lavande foncée
    accent5: "E8DE9A", // crème foncée
    accent6: "5C2E16",
    hlink: "3A1808",
    folHlink: "6B4A33",
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.title = "Neighbors Who Don't Pay Rent – final presentation";
pres.author = "Paul Larose";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const BROWN = C.text1, CREAM_BG = C.background2, LAV = C.accent1, CARD = C.accent2, CREAM_T = C.accent3, MUTED = C.text2;

// ---------- layouts ----------
const titleOpts = (color) => ({
  placeholder: {
    options: { name: "title", type: "title", x: 0.55, y: 0.32, w: 8.9, h: 0.85, fontFace: THEME.headFontFace,
      fontSize: 40, color, valign: "middle", align: "left", margin: 0 },
    text: "",
  },
});
pres.defineSlideMaster({ title: "TITLE_DARK", background: { color: BROWN }, objects: [] });
pres.defineSlideMaster({ title: "DARK", background: { color: BROWN }, objects: [titleOpts(CREAM_T)] });
pres.defineSlideMaster({ title: "CREAM", background: { color: CREAM_BG }, objects: [titleOpts(BROWN)] });
pres.defineSlideMaster({ title: "LAVENDER", background: { color: LAV }, objects: [titleOpts(BROWN)] });

const T = (o) => Object.assign({ isTextBox: true, margin: 0, fontFace: THEME.bodyFontFace, valign: "top" }, o);
const card = (s, x, y, w, h, fill, name) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { type: "none" }, objectName: name });

// ---------- 1. Titre ----------
pres.addSection({ title: "Intro" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Intro" });
s.addImage({ path: IMG("orangerie.jpg"), x: 5.6, y: 0, w: 4.4, h: 5.625, objectName: "Photo Orangerie", altText: "Lake in the Parc de l'Orangerie, Strasbourg" });
s.addText("M1 MCS  ·  FINAL PROJECT", T({ x: 0.55, y: 0.55, w: 4.8, h: 0.3, fontSize: 11, color: CREAM_T, charSpacing: 2, objectName: "Kicker" }));
s.addText("Neighbors Who Don’t Pay Rent", T({ x: 0.55, y: 0.95, w: 4.85, h: 2.05, fontFace: THEME.headFontFace, fontSize: 44, color: CREAM_T, valign: "middle", lineSpacingMultiple: 0.9, objectName: "Title" }));
s.addText("Biodiversity in Strasbourg", T({ x: 0.55, y: 3.05, w: 4.8, h: 0.4, fontSize: 18, color: LAV, objectName: "Subtitle" }));
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.55, y: 3.65, w: 3.55, h: 0.44, rectRadius: 0.22, fill: { color: LAV }, line: { type: "none" }, objectName: "Role pill" });
s.addText("Digital science communicator", T({ x: 0.55, y: 3.65, w: 3.55, h: 0.44, fontSize: 14, bold: true, color: BROWN, align: "center", valign: "middle", objectName: "Role" }));
s.addText([
  { text: "Paul Larose", options: { bold: true, fontSize: 15, color: CREAM_T, breakLine: true } },
  { text: "Podcast-video  ·  4 min 27", options: { fontSize: 12, color: LAV } },
], T({ x: 0.55, y: 4.45, w: 4.5, h: 0.65, objectName: "Author" }));
card(s, 4.75, 4.2, 2.75, 0.95, CARD, "Hook card");
s.addText("Who lives on your street for free?", T({ x: 4.95, y: 4.2, w: 2.4, h: 0.95, fontFace: THEME.headFontFace, fontSize: 17, color: BROWN, valign: "middle", objectName: "Hook" }));
s.addNotes("Hook: ask the question, pause. Topic: urban biodiversity, Strasbourg. Role: digital science communicator. Format: podcast-video, 4:27.");

// ---------- 2. L'idée ----------
s = pres.addSlide({ masterName: "LAVENDER", sectionTitle: "Intro" });
s.addText("The idea", { placeholder: "title" });
card(s, 0.55, 1.35, 8.9, 1.3, CARD, "Message card");
s.addText("The city is already a habitat. We share it with neighbors we never notice.",
  T({ x: 0.85, y: 1.35, w: 8.3, h: 1.3, fontFace: THEME.headFontFace, fontSize: 24, color: BROWN, valign: "middle", objectName: "Main message" }));
const parts = [["1", "A hidden second city", "trees, parks, gaps between buildings"], ["2", "Why it’s cut into pieces", "roads, light, concrete"], ["3", "What anyone can do", "small, local, doable"]];
parts.forEach(([n, h, sub], i) => {
  const x = 0.55 + i * 3.0;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.0, w: 0.5, h: 0.5, rectRadius: 0.08, fill: { color: CARD }, line: { type: "none" }, objectName: `Num ${n}` });
  s.addText(n, T({ x, y: 3.0, w: 0.5, h: 0.5, fontFace: THEME.headFontFace, fontSize: 20, color: BROWN, align: "center", valign: "middle" }));
  s.addText([{ text: h, options: { bold: true, fontSize: 14, breakLine: true, paraSpaceAfter: 3 } }, { text: sub, options: { fontSize: 12, color: MUTED } }],
    T({ x: x + 0.65, y: 2.98, w: 2.3, h: 1.1, color: BROWN, objectName: `Part ${n}` }));
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.1, y: 4.55, w: 2.35, h: 0.55, rectRadius: 0.27, fill: { color: BROWN }, line: { type: "none" }, objectName: "Watch pill" });
s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: 7.42, y: 4.7, w: 0.22, h: 0.26, rotate: 90, fill: { color: CREAM_T }, line: { type: "none" }, objectName: "Play icon" });
s.addText("Let’s watch", T({ x: 7.75, y: 4.55, w: 1.55, h: 0.55, fontSize: 15, bold: true, color: CREAM_T, valign: "middle" }));
s.addNotes("Main message in one sentence. 3 movements of the video. Then: let's watch.");

// ---------- 3. Vidéo ----------
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Intro" });
s.addText("Let’s watch", { placeholder: "title" });
s.addImage({ path: IMG("video_thumb.png"), x: 1.9, y: 1.3, w: 6.2, h: 3.4875, objectName: "Video thumbnail", altText: "Title card of the video" });
s.addShape(pres.shapes.OVAL, { x: 4.55, y: 2.6, w: 0.9, h: 0.9, fill: { color: BROWN }, line: { color: CREAM_T, width: 2 }, objectName: "Play circle" });
s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: 4.88, y: 2.83, w: 0.36, h: 0.44, rotate: 90, fill: { color: CREAM_T }, line: { type: "none" }, objectName: "Play triangle" });
s.addText("Neighbors Who Don’t Pay Rent  ·  4:27", T({ x: 1.9, y: 4.95, w: 6.2, h: 0.35, fontSize: 13, color: LAV, align: "center" }));
s.addNotes("Play the video (in Canva: replace the thumbnail with the video file).");

// ---------- 4. Public ----------
pres.addSection({ title: "Audience" });
s = pres.addSlide({ masterName: "CREAM", sectionTitle: "Audience" });
s.addText("Who is it for?", { placeholder: "title", w: 5.4 });
s.addImage({ path: IMG("bench.jpg"), x: 6.2, y: 0, w: 3.8, h: 5.625, objectName: "Photo bench", altText: "People on a park bench with pigeons" });
s.addText([
  { text: "Strasbourg residents: students, young workers", options: { bullet: { indent: 16 }, breakLine: true } },
  { text: "No science background", options: { bullet: { indent: 16 }, breakLine: true } },
  { text: "Watching on YouTube or Instagram, on the go", options: { bullet: { indent: 16 }, breakLine: true } },
  { text: "They walk past these places every day", options: { bullet: { indent: 16 } } },
], T({ x: 0.55, y: 1.35, w: 5.3, h: 1.9, fontSize: 15, color: BROWN, paraSpaceAfter: 6, objectName: "Persona" }));
[["18–35", "age group"], ["0", "prior knowledge needed"], ["4:27", "one coffee break"]].forEach(([big, small], i) => {
  const x = 0.55 + i * 1.8;
  s.addText([{ text: big, options: { fontFace: THEME.headFontFace, fontSize: 30, breakLine: true } }, { text: small, options: { fontSize: 12, color: MUTED } }],
    T({ x, y: 3.75, w: 1.7, h: 1.0, color: BROWN, objectName: `Stat ${i + 1}` }));
});
s.addNotes("Who exactly: young Strasbourg locals, non-specialists, phone viewers. Why: they know these places → local = relatable.");

// ---------- 5. Défi ----------
s = pres.addSlide({ masterName: "LAVENDER", sectionTitle: "Audience" });
s.addText("The challenge", { placeholder: "title" });
const ch = [["Jargon", "habitat fragmentation, ecological corridors, Trame verte et bleue"], ["Abstract ideas", "a network of habitats nobody can see"],
  ["No lecturing", "curious, not guilty: nature is already here"], ["Short format", "real science in under 5 minutes"]];
ch.forEach(([h, b], i) => {
  const x = 0.55 + (i % 2) * 4.55, y = 1.4 + Math.floor(i / 2) * 1.9;
  card(s, x, y, 4.35, 1.7, CARD, `Challenge ${i + 1}`);
  s.addText([{ text: h, options: { fontFace: THEME.headFontFace, fontSize: 24, breakLine: true, paraSpaceAfter: 6 } }, { text: b, options: { fontSize: 16 } }],
    T({ x: x + 0.3, y: y + 0.22, w: 3.8, h: 1.3, color: BROWN }));
});
s.addNotes("What made it hard to make accessible: jargon, invisible networks, tone (no guilt), time limit.");

// ---------- 6. Boîte à outils ----------
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Audience" });
s.addText("My toolbox", { placeholder: "title" });
const tools = [["Metaphor", "“Neighbors who don’t pay rent”"], ["Analogy", "corridors work “like a bridge between habitats”"],
  ["Image first, term second", "“There’s a name for this: habitat fragmentation”"], ["Conversational transitions", "“Here’s the problem.” “So how do you reconnect them?”"],
  ["Informal register", "“you”, contractions, questions"], ["Visual support", "keywords on screen, animated network, real places"]];
tools.forEach(([h, b], i) => {
  const x = 0.55 + (i % 3) * 3.0, y = 1.35 + Math.floor(i / 3) * 2.0;
  card(s, x, y, 2.85, 1.8, CARD, `Tool ${i + 1}`);
  s.addText([{ text: h, options: { fontFace: THEME.headFontFace, fontSize: 16, breakLine: true } }, { text: b, options: { fontSize: 14, italic: i < 4 } }],
    T({ x: x + 0.22, y: y + 0.2, w: 2.45, h: 1.45, color: BROWN, paraSpaceAfter: 4 }));
});
s.addNotes("Give 2–3 examples, not all 6. Metaphor of the title. Bridge analogy. Image before the term. Tone: talking to a friend.");

// ---------- 7. Rôle ----------
pres.addSection({ title: "Reflection" });
s = pres.addSlide({ masterName: "CREAM", sectionTitle: "Reflection" });
s.addText("My role", { placeholder: "title" });
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.55, y: 1.3, w: 3.9, h: 0.5, rectRadius: 0.25, fill: { color: LAV }, line: { type: "none" }, objectName: "Role pill" });
s.addText("Digital science communicator", T({ x: 0.55, y: 1.3, w: 3.9, h: 0.5, fontSize: 15, bold: true, color: BROWN, align: "center", valign: "middle" }));
s.addText("What the role expects", T({ x: 0.55, y: 2.05, w: 4.2, h: 0.35, fontSize: 13, bold: true, color: MUTED }));
s.addText([
  { text: "Accurate and sourced", options: { bullet: { indent: 16 }, breakLine: true } },
  { text: "Engaging for non-experts", options: { bullet: { indent: 16 }, breakLine: true } },
  { text: "Short, visual, with rhythm", options: { bullet: { indent: 16 }, breakLine: true } },
  { text: "A personal voice people trust", options: { bullet: { indent: 16 } } },
], T({ x: 0.55, y: 2.45, w: 4.3, h: 2.2, fontSize: 16, color: BROWN, paraSpaceAfter: 12, objectName: "Expectations" }));
s.addImage({ path: IMG("video_frame.png"), x: 4.95, y: 1.3, w: 4.5, h: 2.531, objectName: "Video frame", altText: "Frame of the video: checklist, subtitles and voice widget" });
s.addText("Subtitles, on-screen keywords, cuts on the beat", T({ x: 4.95, y: 3.95, w: 4.5, h: 0.35, fontSize: 12, color: MUTED, align: "center" }));
s.addNotes("Role = explain science on social platforms. Did I adopt it? Strong: sources, rhythm, local. Less: my English delivery, expert voice missing.");

// ---------- 8. Bilan ----------
s = pres.addSlide({ masterName: "LAVENDER", sectionTitle: "Reflection" });
s.addText("Looking back", { placeholder: "title" });
const cols = [["What worked", ["Local places people know", "One clear message", "Rhythm: cuts, keywords"]],
  ["What was hard", ["Recording in English: many retakes", "Footage of Strasbourg", "Simplifying without distorting"]],
  ["Next time", ["Film my own shots", "Interview an expert", "Show sources on screen"]]];
cols.forEach(([h, items], i) => {
  const x = 0.55 + i * 3.0;
  card(s, x, 1.35, 2.85, 2.95, CARD, `Column ${i + 1}`);
  s.addText(h, T({ x: x + 0.22, y: 1.55, w: 2.45, h: 0.45, fontFace: THEME.headFontFace, fontSize: 19, color: BROWN }));
  s.addText(items.map((t, k) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: k < items.length - 1 } })),
    T({ x: x + 0.22, y: 2.1, w: 2.45, h: 2.05, fontSize: 14, color: BROWN, paraSpaceAfter: 6 }));
});
s.addText("Behind the scenes:  14 voice recordings  ·  50 video clips  ·  6 sources  ·  4 min 27",
  T({ x: 0.55, y: 4.6, w: 8.9, h: 0.4, fontSize: 13, bold: true, color: BROWN, objectName: "Making-of" }));
s.addNotes("Strengths, difficulties, improvements. One concrete example for each.");

// ---------- 9. IA ----------
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Reflection" });
s.addText("AI: who did what?", { placeholder: "title" });
const ai = [["100% me", ["Topic and angle", "The script, every word", "My voice and my English", "Choice of clips, final decisions"]],
  ["With AI", ["Video editing and animations", "Sound clean-up and mix", "Subtitle timing", "Finding sources (checked by me)"]]];
ai.forEach(([h, items], i) => {
  const x = 0.55 + i * 4.55;
  card(s, x, 1.35, 4.35, 3.0, i === 0 ? CARD : LAV, `AI column ${i + 1}`);
  s.addText(h, T({ x: x + 0.3, y: 1.6, w: 3.8, h: 0.5, fontFace: THEME.headFontFace, fontSize: 22, color: BROWN }));
  s.addText(items.map((t, k) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: k < items.length - 1 } })),
    T({ x: x + 0.3, y: 2.25, w: 3.8, h: 2.3, fontSize: 15, color: BROWN, paraSpaceAfter: 8 }));
});
s.addNotes("Be precise and honest. Fact-finding: yes, AI found sources, I checked them. Brainstorming: say what is true.");

// ---------- 10. Sources ----------
pres.addSection({ title: "End" });
s = pres.addSlide({ masterName: "CREAM", sectionTitle: "End" });
s.addText("Sources", { placeholder: "title" });
const refs = [
  [["Aronson, M. F. J., Lepczyk, C. A., Evans, K. L., Goddard, M. A., Lerman, S. B., MacIvor, J. S., Nilon, C. H., & Vargo, T. (2017). Biodiversity in the city: Key challenges for urban green space management. ", false], ["Frontiers in Ecology and the Environment, 15", true], ["(4), 189–196. https://doi.org/10.1002/fee.1480", false]],
  [["Beninde, J., Veith, M., & Hochkirch, A. (2015). Biodiversity in cities needs space: A meta-analysis of factors determining intra-urban biodiversity variation. ", false], ["Ecology Letters, 18", true], ["(6), 581–592. https://doi.org/10.1111/ele.12427", false]],
  [["City and Eurometropolis of Strasbourg. (n.d.). ", false], ["Strasbourg and biodiversity", true], [". Retrieved December 9, 2026, from https://int.strasbourg.eu/en/strasbourg-and-biodiversity", false]],
  [["Commune nouvelle de Saint-Denis. (2025, July 10). ", false], ["À Saint-Denis, la nature prend ses quartiers", true], [" [In Saint-Denis, nature moves into the neighbourhoods]. https://www.saintdenis.fr/actualites/nature-quartiers", false]],
  [["Ville et Eurométropole de Strasbourg. (n.d.). ", false], ["Trame nocturne de Strasbourg", true], [" [Strasbourg’s night-time ecological network]. Retrieved December 9, 2026, from https://www.strasbourg.eu/fr/trame-nocturne-de-strasbourg", false]],
  [["Ville et Eurométropole de Strasbourg. (2026). ", false], ["Trame verte et bleue : les corridors", true], [" [Green and blue network: Corridors] [Data set]. Open Data Strasbourg. https://data.strasbourg.eu/explore/dataset/na_tvb_corridor/", false]],
];
const runs = [];
refs.forEach((r, i) => r.forEach(([t, it], k) => runs.push({ text: t, options: { italic: it, breakLine: k === r.length - 1 && i < refs.length - 1, paraSpaceAfter: 7, indentLevel: 0 } })));
s.addText(runs, T({ x: 0.55, y: 1.3, w: 8.9, h: 3.95, fontSize: 10.5, color: BROWN, objectName: "References" }));
s.addNotes("Only if asked: which source supports which claim (see SOURCES.md).");

// ---------- 11. Merci ----------
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "End" });
s.addText("Thank you!", T({ x: 0.55, y: 1.2, w: 6.0, h: 1.1, fontFace: THEME.headFontFace, fontSize: 54, color: CREAM_T, valign: "middle", objectName: "Thanks" }));
s.addText("Questions?", T({ x: 0.55, y: 2.3, w: 6.0, h: 0.8, fontFace: THEME.headFontFace, fontSize: 36, color: LAV, valign: "middle", objectName: "Questions" }));
s.addImage({ path: IMG("hedgehog.png"), x: 6.55, y: 1.15, w: 2.9, h: 2.9, objectName: "Hedgehog", altText: "A hedgehog in the grass" });
s.addText("Paul Larose  ·  M1 MCS", T({ x: 0.55, y: 4.25, w: 6.0, h: 0.35, fontSize: 13, bold: true, color: CREAM_T }));
s.addText("Music: “Sun Flower Fields”, SnoozyBeats (Pixabay)  ·  Footage: Pixabay, Pexels, Wikimedia Commons",
  T({ x: 0.55, y: 4.65, w: 8.9, h: 0.35, fontSize: 10, color: LAV }));
s.addNotes("Thank the audience. Open the Q&A.");

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
