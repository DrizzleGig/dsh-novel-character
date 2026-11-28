import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { strToU8, zipSync } from "fflate";
import { parseDocx, parseEpub } from "../lib/import/epub.mjs";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";
import { FakeMindEngine } from "../lib/mind/engine.mjs";

const CONTAINER = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;

const OPF = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>测试 EPUB</dc:title></metadata>
  <manifest>
    <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine><itemref idref="ch1"/><itemref idref="ch2"/></spine>
</package>`;

const CH1 = `<?xml version="1.0"?><html><head><title>第一章 药铺</title></head><body>
<h1>第一章 药铺</h1><p>沈砚说道：“这药不对。”</p><p>阿沅笑道：“你倒会挑。”</p></body></html>`;
const CH2 = `<?xml version="1.0"?><html><head><title>第二章 夜行</title></head><body>
<h1>第二章 夜行</h1><p>阿沅提着灯，低声道：“走吧。”</p><p>沈砚道：“你先。”</p></body></html>`;

const DOCX_XML = `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:r><w:t>第一章 药铺</w:t></w:r></w:p>
<w:p><w:r><w:t>沈砚说道：“这药不对。”</w:t></w:r></w:p>
<w:p><w:r><w:t>阿沅笑道：“你倒会挑。”</w:t></w:r></w:p>
<w:p><w:r><w:t>第二章 夜行</w:t></w:r></w:p>
<w:p><w:r><w:t>阿沅提着灯，低声道：“走吧。”</w:t></w:r></w:p>
<w:p><w:r><w:t>沈砚道：“你先。”</w:t></w:r></w:p>
</w:body></w:document>`;

const DOCX_CORE = `<?xml version="1.0"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>测试 DOCX</dc:title></cp:coreProperties>`;

function epubBuffer() {
  return zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8(CONTAINER),
    "OEBPS/content.opf": strToU8(OPF),
    "OEBPS/ch1.xhtml": strToU8(CH1),
    "OEBPS/ch2.xhtml": strToU8(CH2),
  });
}

function docxBuffer() {
  return zipSync({
    "word/document.xml": strToU8(DOCX_XML),
    "docProps/core.xml": strToU8(DOCX_CORE),
  });
}

test("parseEpub reads opf spine and chapter text", () => {
  const parsed = parseEpub(epubBuffer());
  assert.equal(parsed.title, "测试 EPUB");
  assert.equal(parsed.chapters.length, 2);
  assert.equal(parsed.chapters[0].title, "第一章 药铺");
  assert.match(parsed.chapters[0].text, /这药不对/);
  assert.match(parsed.chapters[1].text, /走吧/);
});

test("parseDocx keeps paragraph breaks and title", () => {
  const parsed = parseDocx(docxBuffer());
  assert.equal(parsed.title, "测试 DOCX");
  assert.match(parsed.text, /第一章 药铺/);
  assert.match(parsed.text, /沈砚说道/);
  assert.match(parsed.text, /\n\n第二章 夜行/);
});

test("service.importFile imports EPUB and DOCX into works", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-formats-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const service = new CharacterService({ store, engine: new FakeMindEngine() });

    const epub = await service.importFile({ buffer: epubBuffer(), fileName: "test.epub" });
    assert.equal(epub.work.title, "测试 EPUB");
    assert.equal(epub.chapterCount, 2);
    assert.ok(epub.candidates.some((c) => c.name === "沈砚"));

    const docx = await service.importFile({ buffer: docxBuffer(), fileName: "test.docx" });
    assert.equal(docx.work.title, "测试 DOCX");
    assert.equal(docx.chapterCount, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
