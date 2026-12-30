import { useEffect, useRef } from 'react';
import { DEMO_MODE } from '../services/demoConfig';

const AUTHOR_NAME = 'The Padding Bits';
const CREDIT_LINE = 'Over-engineered by The Padding Bits';
const AUTHOR_URL = 'https://github.com/the-padding-bits';
const REPO_URL = 'https://github.com/kltso1212/car-your-log-book';
const LICENSE_URL = `${REPO_URL}/blob/master/LICENSE`;

// Shared About / Terms modal for both the static demo and the full app.
// Reuses the app's .dialog-backdrop / .dialog pattern and sits above the
// image lightbox (z-index 60) and the demo banner (50).
export default function AboutModal({ onClose }: { onClose: () => void }) {
  const okRef = useRef<HTMLButtonElement>(null);

  // Move focus into the dialog on open; App restores it to the trigger on close.
  useEffect(() => {
    okRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      id="about-modal"
      className="dialog-backdrop about-backdrop"
      onClick={onClose}
    >
      <div
        className="dialog about-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-heading"
        onClick={e => e.stopPropagation()}
      >
        <div className="about-header">
          <h2 id="about-heading">關於《車理數簿》</h2>
          <button
            type="button"
            id="btn-close-about"
            className="about-close"
            aria-label="關閉"
            title="關閉"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="about-body">
          <div className="about-author">
            <div className="about-author-mark" aria-hidden="true">車</div>
            <div>
              <div className="about-author-name">
                {AUTHOR_NAME} <span className="about-copy">© 2026</span>
              </div>
              <div className="about-credit">{CREDIT_LINE}</div>
              <div className="about-author-links">
                <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                <span aria-hidden="true">·</span>
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer">原始碼</a>
              </div>
            </div>
          </div>

          <section className="about-section">
            <h3>授權</h3>
            <p>
              本專案以{' '}
              <a href={LICENSE_URL} target="_blank" rel="noopener noreferrer">MIT License</a>{' '}
              授權，歡迎自由使用、修改、分享及商用，只須保留版權聲明及許可聲明。
            </p>
          </section>

          <section className="about-section">
            <h3>使用條款</h3>
            <ul>
              <li>本應用只供個人記錄及參考用途，不構成任何專業意見；隧道費、牌費、保險、罰款等金額及到期日請以官方或相關機構資料為準。</li>
              <li>本應用按「現狀」提供，不附任何明示或暗示保證；作者不對因使用本應用而引致的任何損失、資料遺失或計算錯誤負責。</li>
              <li>你須自行確保輸入資料準確並定期備份；示範模式嘅樣本資料純屬虛構，只供測試，請勿輸入真實個人資料。</li>
            </ul>
          </section>

          <section className="about-section">
            <h3>私隱</h3>
            {DEMO_MODE ? (
              <p>
                示範模式完全喺你嘅瀏覽器前端運作：車輛、記錄及圖片只會儲存在此瀏覽器（localStorage 及 IndexedDB），不會傳送到任何伺服器。本應用不設帳戶，亦不使用 cookies、廣告或追蹤／分析工具。
              </p>
            ) : (
              <p>
                正式版會將你輸入嘅車輛、記錄及上載嘅圖片儲存至你所連線嘅後端伺服器（SQLite 資料庫及 uploads 資料夾），由你或部署者自行管理，以便日後查閱。本應用不設帳戶，亦不使用 cookies、廣告或追蹤／分析工具。
              </p>
            )}
          </section>

          <section className="about-section">
            <h3>智識產權</h3>
            <p>
              應用程式碼、介面設計及示範樣本資料由 {AUTHOR_NAME} 原創。開源相依套件依其各自授權條款使用；Google、Microsoft、Yahoo 日曆及相關標誌屬其各自擁有人所有，本應用與其無關。
            </p>
          </section>
        </div>

        <div className="dialog-actions about-actions">
          <button type="button" id="btn-ok-about" className="about-ok" ref={okRef} onClick={onClose}>
            明晒！
          </button>
        </div>
      </div>
    </div>
  );
}
