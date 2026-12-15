import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer, Header, Message, WelcomeDialog } from './components.jsx';
import Home from './pages/Home.jsx';
import { Article, News } from './pages/News.jsx';
import { Match, Matches } from './pages/Matches.jsx';
import { Player, Squad } from './pages/Squad.jsx';
import { Cart, Checkout, Product, Shop } from './pages/Shop.jsx';
import { Contact, Sponsors } from './pages/Club.jsx';
import Account from './pages/Account.jsx';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <WelcomeDialog />
      <Header />
      <main>
        <div key={pathname} className="route-transition">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/news" element={<News />} />
            <Route path="/news/:id" element={<Article />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/matches/:id" element={<Match />} />
            <Route path="/squad" element={<Squad />} />
            <Route path="/players/:id" element={<Player />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/shop/:id" element={<Product key={pathname} />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/sponsors" element={<Sponsors />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/account" element={<Account />} />
            <Route path="*" element={<Message title="Page not found" text="That page does not exist." />} />
          </Routes>
        </div>
      </main>
      <Footer />
    </>
  );
}
