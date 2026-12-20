import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GUIDE } from "../src/lib/guide";
import { GUIDE_CHAPTERS, GUIDE_FAQ, GUIDE_OVERVIEW, SHOT_WIDTH, isPublicGuidePath, stepParts, topicShots } from "../src/lib/webGuide";

const imageDir = fileURLToPath(new URL("../public/guide-images/", import.meta.url));
const topics = GUIDE_CHAPTERS.flatMap((chapter) => chapter.topics);
const shots = topics.flatMap(topicShots);

/** WebP 파일 머리에서 그림 크기를 읽는다 (VP8, VP8L, VP8X) */
function webpSize(file: string): { width: number; height: number } {
  const buf = readFileSync(imageDir + file);
  expect(buf.toString("ascii", 0, 4)).toBe("RIFF");
  expect(buf.toString("ascii", 8, 12)).toBe("WEBP");
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  throw new Error(`${file}: 알 수 없는 WebP 형식 ${chunk}`);
}

describe("공개 사용 가이드 (/guide)", () => {
  it("장·주제·자주 묻는 질문의 주소(#id)가 겹치지 않는다", () => {
    const anchors = [
      "overview",
      "faq",
      ...GUIDE_CHAPTERS.map((chapter) => chapter.id),
      ...topics.flatMap((topic) => [topic.id, `${topic.id}-title`]),
      ...GUIDE_FAQ.map((item) => `faq-${item.id}`),
    ];
    expect(new Set(anchors).size).toBe(anchors.length);
  });

  it("한눈에 보기의 단계는 있는 주제로 이어진다", () => {
    const ids = new Set(topics.map((topic) => topic.id));
    for (const step of GUIDE_OVERVIEW) expect(ids.has(step.topic), step.topic).toBe(true);
  });

  it("주제마다 제목과 설명이 있고 빈 줄이 없다", () => {
    for (const chapter of GUIDE_CHAPTERS) {
      expect(chapter.topics.length).toBeGreaterThan(0);
      expect(chapter.intro.trim()).not.toBe("");
    }
    for (const topic of topics) {
      expect(topic.title.trim()).not.toBe("");
      expect(topic.lead.trim()).not.toBe("");
      for (const line of [...(topic.steps ?? []).map((step) => stepParts(step).text), ...(topic.notes ?? [])]) expect(line.trim(), topic.id).not.toBe("");
    }
  });

  it("그림 파일이 모두 있고, 적어 둔 높이가 실제와 같으며, 쓰지 않는 파일이 없다", () => {
    const files = readdirSync(imageDir).filter((name) => !name.startsWith("."));
    expect([...new Set(shots.map((shot) => shot.file))].sort()).toEqual(files.sort());
    for (const shot of shots) {
      expect(shot.alt.trim(), shot.file).not.toBe("");
      expect(shot.caption.trim(), shot.file).not.toBe("");
      expect(webpSize(shot.file), shot.file).toEqual({ width: shot.width ?? SHOT_WIDTH, height: shot.height });
    }
  });

  it("화면은 라이트 모드로 통일하고, 다크 모드 화면은 다크 모드 설명에만 쓴다", () => {
    for (const topic of topics) {
      for (const shot of topicShots(topic)) expect(shot.dark === true, shot.file).toBe(topic.id === "dark-mode");
    }
  });

  it("앱 화면은 폭 600px이고, 폭을 따로 적는 건 단계 아래 붙는 다른 사이트 캡처뿐이다(API Key 발급 6단계)", () => {
    for (const topic of topics) {
      for (const shot of topic.shots) expect(shot.width, shot.file).toBeUndefined();
    }
    const apiKey = topics.find((topic) => topic.id === "api-key")!;
    expect(apiKey.steps!.map((step) => stepParts(step).shot?.file).filter(Boolean)).toEqual([
      "nexon-menu.webp",
      "nexon-register.webp",
      "nexon-apps.webp",
      "nexon-key.webp",
      "api-key.webp",
    ]);
  });

  it("자주 묻는 질문은 설정 탭 가이드의 질문을 모두 담는다", () => {
    const inApp = GUIDE.find((section) => section.id === "faq")!.items.map((item) => item.id);
    expect(GUIDE_FAQ.map((item) => item.id).slice(0, inApp.length)).toEqual(inApp);
  });

  it("/guide 주소만 로그인 없이 연다", () => {
    expect(isPublicGuidePath("/guide")).toBe(true);
    expect(isPublicGuidePath("/guide/")).toBe(true);
    expect(isPublicGuidePath("/guides")).toBe(false);
    expect(isPublicGuidePath("/settings/guide")).toBe(false);
    expect(isPublicGuidePath("/")).toBe(false);
  });
});
