import './App.css';
import Main from './Main';
import Header from './Header';
import DemoBanner from './components/DemoBanner';
import Footer from './Footer';
import ImageViewer from './components/ImageViewer';

export default function App() {
  return (
    <div className="App">
      <ImageViewer>
        <Header />
        <DemoBanner />
        <Main />
        <Footer />
      </ImageViewer>
    </div>
  );
}
