const LICENSE_URL = 'https://github.com/kltso1212/car-your-log-book/blob/master/LICENSE';

export default function Footer({ onOpenAbout }: { onOpenAbout: () => void }) {
    return (
        <footer className="App-footer">
            <div>
                <p>揸定唔揸，養得起先好揸。</p>
                <p className="footer-about-row">
                    Over-engineered by The Padding Bits © 2026 {' '}
                    <a href={LICENSE_URL} target="_blank" rel="noopener noreferrer">MIT License</a>
                    {' '}·{' '}
                    <button
                        type="button"
                        id="btn-footer-about"
                        className="text-link-btn"
                        onClick={onOpenAbout}
                    >
                        關於／使用條款
                    </button>
                </p>
            </div>
        </footer>
    );
}
