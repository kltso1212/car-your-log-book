export default function Header({ onOpenAbout }: { onOpenAbout: () => void }) {
    return (
        <header className="App-header">
            <div>
                <h1>🚗車理數簿📝</h1>
                <p>幫你輕鬆找🔍Car數</p>
            </div>
            <button
                type="button"
                id="btn-about"
                className="about-open-btn"
                title="關於／使用條款"
                aria-label="關於／使用條款"
                onClick={onOpenAbout}
            >
                ⓘ
            </button>
        </header>
    );
}
