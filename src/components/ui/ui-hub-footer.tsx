import Link from "next/link";
import { LazyFooterEffect } from "./ui-hub-footer-lazy";
import "./ui-hub-footer.css";

export type FooterLink = { label: string; href: string };
export type FooterColumn = { label: string; links: FooterLink[] };

export interface UIHubFooterProps {
  brand: string;
  pitch: string;
  /** Chữ lớn vẽ bằng canvas ở cuối trang, chỉ để trang trí. */
  wordmark: string;
  copyright: string;
  guideLabel?: string;
  columns: FooterColumn[];
  social?: FooterLink[];
  legal?: FooterLink[];
}

/** Chân trang có luồng sáng WebGL. Không có link mẫu: nơi dùng phải truyền link thật. */
export function UIHubFooter({ brand, pitch, wordmark, copyright, guideLabel, columns, social = [], legal = [] }: UIHubFooterProps) {
  return (
    <footer className="vfoot">
      <LazyFooterEffect />
      <div className="vfoot-wrap">
        <div className="vfoot-top">
          <div>
            <Link className="vfoot-brand" href="/">{brand}</Link>
            <p className="vfoot-pitch">{pitch}</p>
            {social.length > 0 && (
              <ul className="vfoot-social">
                {social.map(({ label, href }) => (
                  <li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{label}</a></li>
                ))}
              </ul>
            )}
          </div>
          <nav className="vfoot-cols" aria-label="Chân trang">
            {columns.map((column) => (
              <ul key={column.label} aria-label={column.label}>
                {column.links.map(({ label, href }) => <li key={href}><Link href={href}>{label}</Link></li>)}
              </ul>
            ))}
          </nav>
        </div>
        <div className="vfoot-stage" aria-hidden="true">
          <LazyFooterEffect wordmark={wordmark} />
          <div className="vfoot-guides">
            <div className="h" />
            <span className="tick" style={{ left: 0, top: "6%" }} />
            <span className="tick" style={{ left: "100%", top: "6%" }} />
            {guideLabel && <span className="lbl" style={{ left: 4, top: "calc(6% - 18px)" }}>{guideLabel}</span>}
          </div>
        </div>
        <div className="vfoot-bottom">
          <span>{copyright}</span>
          {legal.length > 0 && (
            <nav aria-label="Quy định">
              {legal.map(({ label, href }) => <Link key={href} href={href}>{label}</Link>)}
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}
