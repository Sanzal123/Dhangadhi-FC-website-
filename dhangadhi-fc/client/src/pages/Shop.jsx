import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FormStatus, Heading, Hero, Message, Page, Section, Title } from '../components.jsx';
import { rs, useApi, useForm } from '../hooks.js';
import { post } from '../api.js';
import { useCart } from '../cart.jsx';
import { useAuth } from '../auth.jsx';
import { useLanguage } from '../language.jsx';

export function Shop() {
  const { t, language } = useLanguage();
  return (
    <Page
      url="/products"
      title="Dhangadhi FC Official Merchandise & Shop"
      description="Explore Dhangadhi FC merchandise, football kits and club products. View product details, available sizes and prices."
    >{(products) => (<>
      <Hero kicker={t('Dhangadhi FC kits')} heading={t('WEAR THE COLORS.')}>
        <p className="ink">{t('Dhangadhi FC kit details and information on where to find club merchandise.')}</p>
      </Hero>
      {products.length > 0 && <Section tone="pale"><Heading>ITEMS LISTED BY THE CLUB</Heading><div className="grid three">{products.map((p) => (
        <Link key={p.id} className="card flush" to={`/shop/${p.id}`}>{p.image ? <img className="cover tall" src={p.image} alt="" /> : <div className="cover tall" />}<div className="pad"><h3>{p.name.toUpperCase()}</h3><strong>{rs(p.price, language)}</strong></div></Link>
      ))}</div></Section>}
    </>)}</Page>
  );
}

function ProductForm({ product }) {
  const { language, t } = useLanguage();
  const [version, setVersion] = useState('standard');
  const navigate = useNavigate();
  const { setCount } = useCart();
  const form = useForm(async (data) => {
    const cart = await post('/cart/add', { ...data, id: product.id });
    setCount(cart.cartCount);
    navigate('/cart');
  });
  const price = version === 'custom' ? product.custom_price : product.price;
  return (
    <Section><div className="split">
      <div className="center">{product.image && <img className="product" src={product.image} alt={product.name} />}</div>
      <div><h1 className="title">{product.name.toUpperCase()}</h1><div className="name">{rs(price, language)}</div><p>{product.description}</p>
        {product.stock > 0 ? (
          <form className="stack" onSubmit={form.onSubmit}>
            {product.custom_price && <label>{t('Version')}<select name="version" value={version} onChange={(e) => setVersion(e.target.value)}><option value="standard">{t('Player grade')}</option><option value="custom">{t('Customized')}</option></select></label>}
            {version === 'custom' && <label>{t('Name and number')}<input name="print" maxLength="20" /></label>}
            {product.sizes && <label>{t('Size')}<select name="size">{product.sizes.split(',').map((s) => <option key={s}>{s.trim()}</option>)}</select></label>}
            <label>{t('Quantity')}<input type="number" name="qty" defaultValue="1" min="1" max="10" required /></label>
            <button className="btn" disabled={form.busy}>{t('ADD TO CART')}</button>
            <FormStatus form={form} />
          </form>
        ) : <p className="empty">{t('Out of stock.')}</p>}
      </div>
    </div></Section>
  );
}

export function Product() {
  const { id } = useParams();
  return <Page
    url={`/products/${id}`}
    title={(p) => p.name}
    description={(p) => {
      const details = String(p.description || '').replace(/\s+/g, ' ').trim();
      const summary = details
        ? `${p.name} - ${details}`
        : `Explore ${p.name} in the Dhangadhi FC merchandise shop.`;

      return summary.length > 155 ? `${summary.slice(0, 152)}...` : summary;
    }}
  >{(product) => <ProductForm product={product} />}</Page>;
}

export function Cart() {
  const { language, t } = useLanguage();
  const initial = useApi('/cart');
  const [changed, setChanged] = useState();
  const [error, setError] = useState('');
  const { setCount } = useCart();
  const cart = changed || initial.data;
  if (initial.error) return <Message title="Something went wrong" text={initial.error.message} />;
  if (!cart) return <p className="wrap loading">{t('Loading…')}</p>;
  async function remove(index) {
    try {
      const next = await post('/cart/remove', { index });
      setChanged(next);
      setCount(next.cartCount);
    } catch (e) { setError(e.message); }
  }
  return (
    <div className="wrap narrow"><Title text={t('Cart')} /><h1 className="title">{t('YOUR CART')}</h1>
      {cart.lines.map((l) => <div key={l.index} className="card row between"><span className="name">{l.qty} × {l.product}</span><span>{l.size} {l.print}</span><strong>{rs(l.total, language)}</strong><button className="btn line" onClick={() => remove(l.index)}>{t('REMOVE')}</button></div>)}
      {error && <p className="empty" role="alert">{t(error)}</p>}
      {cart.lines.length ? (<><h2 className="title gap">{t('TOTAL')} {rs(cart.total, language)}</h2><Link className="btn" to="/checkout">{t('CHECKOUT')}</Link></>) : (<><p className="empty">{t('Your cart is empty.')}</p><p><Link className="btn" to="/shop">{t('GO TO SHOP')}</Link></p></>)}
    </div>
  );
}

export function Checkout() {
  const { language, t } = useLanguage();
  const [order, setOrder] = useState('');
  const { setCount } = useCart();
  const { user } = useAuth();
  const form = useForm(async (data) => {
    const result = await post('/checkout', data);
    setCount(0);
    setOrder(result.message);
  });
  if (order) return <Message title="Order received" text={order} />;
  return (
    <Page url="/cart" title="Checkout">{({ lines, total }) => (lines.length ? (
      <div className="wrap narrow"><h1 className="title">{t('CHECKOUT')}</h1>
        {lines.map((l) => <p key={l.index}>{l.qty} × {l.product} {l.size}: {rs(l.total, language)}</p>)}<p className="name">{t('TOTAL')} {rs(total, language)}</p>
        <form className="stack" onSubmit={form.onSubmit}><label>{t('Name')}<input name="name" defaultValue={user?.name || ''} required maxLength="80" /></label><label>{t('Phone')}<input name="phone" defaultValue={user?.phone || ''} required maxLength="30" /></label><label>{t('Address')}<textarea name="address" required maxLength="300" /></label><p>{t('Payment: cash on delivery. Online payment is not connected.')}</p><button className="btn" disabled={form.busy}>{t('PLACE ORDER')}</button><FormStatus form={form} /></form>
      </div>
    ) : <Message title="Your cart is empty" text="Add something from the shop first." />)}</Page>
  );
}
