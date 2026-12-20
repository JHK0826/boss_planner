// 로그인 없이 보는 공개 사용 가이드(/guide). 실제 화면과 함께 처음 시작부터 정산까지 설명한다.
// 내용은 lib/webGuide.ts에 있고, 자주 묻는 질문은 설정 탭 가이드와 같은 것을 쓴다.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { guideBlocks, type GuideItem } from "../lib/guide";
import {
  GUIDE_CHAPTERS,
  GUIDE_FAQ,
  GUIDE_OVERVIEW,
  SHOT_WIDTH,
  guideImage,
  stepParts,
  type GuideLink,
  type GuideShot,
  type GuideTopic,
} from "../lib/webGuide";

export function PublicGuideScreen() {
  const { hash } = useLocation();
  const [zoomed, setZoomed] = useState<GuideShot | null>(null);
  const closeZoom = useCallback(() => setZoomed(null), []);

  useEffect(() => {
    const previous = document.title;
    document.title = "사용 가이드 · 보스 스케줄 매니저";
    return () => {
      document.title = previous;
    };
  }, []);

  // 주소에 #항목이 붙어 있으면 화면을 그린 뒤 그 위치로 옮긴다.
  useEffect(() => {
    if (hash.length > 1) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="pg">
      <header className="pg-hero">
        <p className="pg-app">보스 스케줄 매니저</p>
        <h1>사용 가이드</h1>
        <p className="muted">
          메이플스토리 고정 파티의 보스 일정을 맞추고 분배금을 정산하는 앱입니다. 실제 화면과 함께 처음 시작부터 정산까지 설명합니다.
        </p>
        <div className="row wrap">
          <Link className="btn" to="/">
            웹앱 열기
          </Link>
          <a className="btn-outline" href="#faq">
            자주 묻는 질문
          </a>
        </div>
      </header>

      <div className="pg-layout">
        <nav className="pg-toc" aria-label="목차">
          <h2>목차</h2>
          <ol>
            {GUIDE_CHAPTERS.map((chapter, index) => (
              <li key={chapter.id}>
                <a href={`#${chapter.id}`}>
                  {index + 1}. {chapter.title}
                </a>
                <ol>
                  {chapter.topics.map((topic) => (
                    <li key={topic.id}>
                      <a href={`#${topic.id}`}>{topic.title}</a>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
            <li>
              <a href="#faq">자주 묻는 질문</a>
            </li>
          </ol>
        </nav>

        <main className="pg-main">
          <section className="card pg-overview" aria-labelledby="overview">
            <h2 id="overview">한눈에 보기</h2>
            <p className="small muted">한 주기는 이렇게 흘러갑니다. 누르면 해당 설명으로 갑니다.</p>
            <ol className="pg-flow">
              {GUIDE_OVERVIEW.map((step) => (
                <li key={step.topic}>
                  <a href={`#${step.topic}`}>{step.label}</a>
                </li>
              ))}
            </ol>
          </section>

          {GUIDE_CHAPTERS.map((chapter, index) => (
            <section key={chapter.id} className="pg-chapter" aria-labelledby={chapter.id}>
              <h2 id={chapter.id}>
                {index + 1}. {chapter.title}
              </h2>
              <p className="pg-chapter-intro muted">{chapter.intro}</p>
              {chapter.topics.map((topic) => (
                <Topic key={topic.id} topic={topic} onZoom={setZoomed} />
              ))}
            </section>
          ))}

          <section className="pg-chapter stack" aria-labelledby="faq">
            <h2 id="faq">자주 묻는 질문</h2>
            {GUIDE_FAQ.map((item) => (
              <Faq key={item.id} item={item} />
            ))}
          </section>

          <footer className="pg-footer small muted">
            <span>이 가이드는 버전 {__APP_VERSION__} 기준입니다.</span>
            <span>Data based on NEXON Open API</span>
            <Link to="/">웹앱 열기</Link>
          </footer>
        </main>
      </div>

      {zoomed && <Zoom shot={zoomed} onClose={closeZoom} />}
    </div>
  );
}

function Topic({ topic, onZoom }: { topic: GuideTopic; onZoom: (shot: GuideShot) => void }) {
  return (
    <article id={topic.id} className={`pg-topic${topic.shots.length === 0 ? " no-shots" : ""}`} aria-labelledby={`${topic.id}-title`}>
      <div className="pg-text">
        <h3 id={`${topic.id}-title`}>
          {topic.title}
          {topic.who && <span className="badge info">{topic.who}</span>}
        </h3>
        <p>{topic.lead}</p>
        {topic.steps && (
          <ol className="pg-steps">
            {topic.steps.map(stepParts).map(({ text, shot }) => (
              <li key={text}>
                {text}
                {shot && (
                  // 앱 화면(폭을 적지 않은 그림)은 옆에 붙는 화면과 같은 크기로, 다른 사이트 캡처는 원래 크기까지
                  <figure className={`pg-step-shot${shot.width ? "" : " app"}`}>
                    <ShotButton shot={shot} onZoom={onZoom} />
                    <figcaption>{shot.caption}</figcaption>
                  </figure>
                )}
              </li>
            ))}
          </ol>
        )}
        {topic.notes && (
          <ul className="pg-notes">
            {topic.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        {topic.links && (
          <div className="row wrap">
            {topic.links.map((link) => (
              <GuideAnchor key={link.href} link={link} />
            ))}
          </div>
        )}
      </div>
      {topic.shots.length > 0 && (
        <div className="pg-shots">
          {topic.shots.map((shot) => (
            <figure key={shot.file} className="pg-shot">
              <ShotButton shot={shot} onZoom={onZoom} />
              <figcaption>
                {shot.dark && <span className="badge info">다크 모드</span>} {shot.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </article>
  );
}

/** 누르면 크게 보는 그림 */
function ShotButton({ shot, onZoom }: { shot: GuideShot; onZoom: (shot: GuideShot) => void }) {
  return (
    <button type="button" onClick={() => onZoom(shot)} aria-label={`크게 보기: ${shot.caption}`}>
      <img
        src={guideImage(shot.file)}
        alt={shot.alt}
        width={shot.width ?? SHOT_WIDTH}
        height={shot.height}
        loading="lazy"
        decoding="async"
      />
    </button>
  );
}

function GuideAnchor({ link }: { link: GuideLink }) {
  if (link.href.startsWith("/")) {
    return (
      <Link className="btn-outline" to={link.href}>
        {link.label}
      </Link>
    );
  }
  return (
    <a className="btn-outline" href={link.href} target="_blank" rel="noopener noreferrer">
      {link.label} ↗
    </a>
  );
}

function Faq({ item }: { item: GuideItem }) {
  return (
    <details id={`faq-${item.id}`} className="guide-item">
      <summary>{item.title}</summary>
      <div className="guide-body">
        {guideBlocks(item.body).map((block, index) =>
          block.kind === "paragraph" ? (
            <p key={index}>{block.text}</p>
          ) : (
            <ul key={index}>
              {block.items.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          ),
        )}
      </div>
    </details>
  );
}

/** 그림 크게 보기. 누르거나 닫기, Esc로 닫는다. */
function Zoom({ shot, onClose }: { shot: GuideShot; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);
  return (
    <div className="dialog-backdrop pg-zoom" role="dialog" aria-modal="true" aria-label={shot.caption} onClick={onClose}>
      {/* 다른 사이트 캡처는 원래 크기로 두고 밀어서 보고, 앱 화면은 폭에 맞춰 위아래로 밀어서 본다 */}
      <div className="pg-zoom-frame">
        <img
          className={shot.width ? "native" : undefined}
          src={guideImage(shot.file)}
          alt={shot.alt}
          width={shot.width ?? SHOT_WIDTH}
          height={shot.height}
        />
      </div>
      <p className="pg-zoom-caption">{shot.caption}</p>
      <button ref={closeRef} type="button" className="btn" onClick={onClose}>
        닫기
      </button>
    </div>
  );
}
