import { useState, useEffect, createContext, useContext, useCallback } from 'react'
import {
  apiLogin as login,
  apiRegister as register,
  apiGetProducts as getProducts,
  apiGetProduct as getProduct,
  apiGetCart as getCart,
  apiAddToCart as addToCart,
  apiRemoveFromCart as removeFromCart,
  apiCheckout as checkout,
  apiGetAllOrders,
  apiCreateProduct,
  apiUpdateProduct,
  apiDeleteProduct,
} from './api/api'
import './App.css'


interface Product  { id: number; name: string; description: string; price: number; stock: number; imageUrl: string; categoryId: number }
interface CartItem { productId: number; productName: string; price: number; quantity: number; imageUrl?: string }
interface User     { id: number; name: string; email: string; role: string }

interface AppCtxType {
  user:    User | null
  token:   string | null
  cart:    CartItem[]
  setUser: (u: User | null, t: string | null) => void
  setCart: (c: CartItem[]) => void
  logout:  () => void
}

const AppCtx = createContext<AppCtxType>({
  user: null, token: null, cart: [],
  setUser: () => {}, setCart: () => {}, logout: () => {},
})

const useApp = () => useContext(AppCtx)

function AppProvider({ children }: { children: React.ReactNode }) {
  const [user,  setUserState] = useState<User | null>(null)
  const [token, setToken]     = useState<string | null>(null)
  const [cart,  setCart]      = useState<CartItem[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('yellowUser') || localStorage.getItem('user')
      const tok = localStorage.getItem('yellowToken') || localStorage.getItem('token')
      if (raw && tok) {
        const parsed = JSON.parse(raw)
        parsed.role = (parsed.role || 'user').toLowerCase()
        setUserState(parsed)
        setToken(tok)
      }
    } catch {}
  }, [])

  const setUser = useCallback((u: User | null, t: string | null) => {
    if (u) {
      u.role = (u.role || 'user').toLowerCase()
      localStorage.setItem('yellowUser', JSON.stringify(u))
      localStorage.setItem('user', JSON.stringify(u)) // сумісність
    }
    if (t) {
      localStorage.setItem('yellowToken', t)
      localStorage.setItem('token', t)
    }
    setUserState(u)
    setToken(t)
  }, [])

  const logout = useCallback(() => {
    ['yellowUser','yellowToken','user','token'].forEach(k => localStorage.removeItem(k))
    setUserState(null)
    setToken(null)
    setCart([])
  }, [])

  return (
    <AppCtx.Provider value={{ user, token, cart, setUser, setCart, logout }}>
      {children}
    </AppCtx.Provider>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  )
}

function AppInner() {
  const [page,    setPage]    = useState('home')
  const [prodId,  setProdId]  = useState<number | null>(null)
  const [searchQ, setSearchQ] = useState('')
  const [selCat,  setSelCat]  = useState<number | null>(null)

  const navigate = (to: string, productId?: number, categoryId?: number | null) => {
    setPage(to)
    if (productId !== undefined) setProdId(productId)
    if (categoryId !== undefined) setSelCat(categoryId)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <Header navigate={navigate} searchQ={searchQ} setSearchQ={setSearchQ} />
      <main className="main-content">
        {page === 'home'     && <HomePage     navigate={navigate} />}
        {page === 'products' && <ProductsPage navigate={navigate} searchQ={searchQ} initCat={selCat} />}
        {page === 'product'  && prodId && <ProductPage id={prodId} />}
        {page === 'cart'     && <CartPage navigate={navigate} />}
        {page === 'login'    && <LoginPage    navigate={navigate} />}
        {page === 'register' && <RegisterPage navigate={navigate} />}
        {page === 'admin'    && <AdminPage    navigate={navigate} />}
        {page === 'orders'   && <OrdersPage   navigate={navigate} />}
      </main>
      <Footer navigate={navigate} />
    </div>
  )
}

const CATS = [
  { name: 'Apple',              id: 1, subs: ['iPhone', 'iPad', 'Macbook', 'iWatch', 'iMac'] },
  { name: 'Смартфони Планшети', id: 2, subs: ['Samsung', 'Xiaomi', 'OnePlus', 'Планшети'] },
  { name: 'Ноутбуки',           id: 3, subs: ['Apple', 'Asus', 'Lenovo', 'HP', 'Dell'] },
  { name: 'Фото Аудіо PS5',     id: 4, subs: ['Фотоапарати', 'Навушники', 'PlayStation 5'] },
  { name: 'Телевізори',         id: 5, subs: ['Samsung', 'LG', 'Sony', 'Philips'] },
  { name: 'Побутова техніка',   id: 6, subs: ['Пральні машини', 'Холодильники', 'Пилососи'] },
]

function Header({ navigate, searchQ, setSearchQ }: any) {
  const { user, cart, logout } = useApp()
  const [hovCat, setHovCat] = useState<string | null>(null)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigate('products', undefined, null)
  }

  const isAdmin = user && (
    user.role === 'admin' ||
    user.email === 'admintest123@email.com' ||
    user.email === 'admintest1234@email.com'
  )

  return (
    <header className="header">
      <div className="header-main">
        <div className="container header-main-inner">

          <div className="logo" onClick={() => navigate('home')}>
            <span className="logo-yellow">yellow</span>
            <span className="logo-desc">все для технотебе</span>
          </div>

          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Пошук товарів"
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
            />
            <button type="submit">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
          </form>

          <div className="header-buttons">
            {user ? (
              <>
                {isAdmin && (
                  <button className="btn-admin" onClick={() => navigate('admin')}>
                    Адмін панель
                  </button>
                )}
                <button className="btn-orders" onClick={() => navigate('orders')}>
                  Замовлення
                </button>
                <span className="user-name">{user.name || user.email}</span>
                <button className="btn-dark" onClick={logout}>Вийти</button>
              </>
            ) : (
              <button className="btn-yellow" onClick={() => navigate('login')}>
                Увійти
              </button>
            )}

            <button className="cart-button" onClick={() => navigate('cart')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
              {cart.length > 0 && <span className="cart-count">{cart.length}</span>}
            </button>
          </div>

        </div>
      </div>

      <div className="header-categories">
        <div className="container categories-nav">
          {CATS.map(cat => (
            <div key={cat.id} className="cat-nav-item"
              onMouseEnter={() => setHovCat(cat.name)}
              onMouseLeave={() => setHovCat(null)}
            >
              <button onClick={() => navigate('products', undefined, cat.id)}>{cat.name}</button>
              {hovCat === cat.name && (
                <div className="cat-dropdown">
                  {cat.subs.map(sub => (
                    <button key={sub} onClick={() => navigate('products', undefined, cat.id)}>{sub}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </header>
  )
}

// ГЛАВНАЯ
function HomePage({ navigate }: any) {
  const [products, setProducts] = useState<Product[]>([])
  const { user, setCart } = useApp()

  useEffect(() => { getProducts().then(setProducts).catch(() => {}) }, [])

  const handleBuy = async (product: Product) => {
    if (!user)             { alert('Спочатку увійдіть в акаунт'); return }
    if (product.stock <= 0){ alert('Товару немає на складі'); return }
    try {
      const updated = await addToCart(user.id, {
        productId: product.id, productName: product.name,
        imageUrl: product.imageUrl, price: product.price, quantity: 1,
      })
      if (Array.isArray(updated)) { setCart(updated); alert('Додано в кошик!') }
      else alert(updated?.message || 'Помилка додавання')
    } catch { alert('Помилка з\'єднання з сервером') }
  }

  return (
    <div>
      <div className="hero-banner">
        <div className="hero-banner-inner">
          <div className="hero-content">
            <div className="hero-text">
              <h1>Samsung S26 Ultra</h1>
              <p>Відчуйте майбутнє вже сьогодні разом з Yellow</p>
              <button className="btn-slide" onClick={() => navigate('products')}>
                Купити зараз →
              </button>
            </div>
            <div className="hero-phone">
              <img
                src="https://fdn2.gsmarena.com/vv/pics/samsung/samsung-galaxy-s25-ultra-1.jpg"
                alt="Samsung S26 Ultra"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="quick-links">
        <div className="container quick-links-inner">
          {['Galaxy S26 Ultra','iPhone 17','Cashback','EcoFlow DELTA 3','Telegram'].map((item, i) => (
            <button key={item} className={i === 0 ? 'quick-link-active' : ''} onClick={() => navigate('products')}>
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="container section">
        <div className="categories-row">
          {[
            { name: 'Apple',              id: 1, img: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg' },
            { name: 'Смартфони\nПланшети',id: 2, img: 'https://cdn-icons-png.flaticon.com/512/545/545245.png' },
            { name: 'Ноутбуки',           id: 3, img: 'https://cdn-icons-png.flaticon.com/512/689/689396.png' },
            { name: 'Фото Аудіо PS5',     id: 4, img: 'https://cdn-icons-png.flaticon.com/512/3659/3659784.png' },
            { name: 'Телевізори',         id: 5, img: 'https://cdn-icons-png.flaticon.com/512/3659/3659899.png' },
            { name: 'Побутова\nтехніка',  id: 6, img: 'https://cdn-icons-png.flaticon.com/512/2942/2942909.png' },
          ].map(c => (
            <button key={c.id} className="cat-row-item" onClick={() => navigate('products', undefined, c.id)}>
              <img src={c.img} alt={c.name} />
              <span style={{ whiteSpace: 'pre-line' }}>{c.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="container section" style={{ paddingTop: 0 }}>
        <h2 className="section-title">Хіти продажів</h2>
        {products.length === 0 ? (
          <div className="empty-block">
            <p>Товари ще не додані</p>
            <small>Зайдіть в Адмін панель та додайте товари</small>
          </div>
        ) : (
          <div className="products-grid">
            {products.slice(0, 8).map(p => (
              <PCard key={p.id} product={p}
                onView={() => navigate('product', p.id)}
                onBuy={() => handleBuy(p)} />
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

// КАРТОЧКА ТОВАРА
function PCard({ product: p, onView, onBuy }: { product: Product; onView: () => void; onBuy: () => void }) {
  return (
    <div className="product-card">
      <div className="product-image" onClick={onView}>
        {p.imageUrl
          ? <img src={p.imageUrl} alt={p.name} onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
          : <div className="product-no-image">Фото відсутнє</div>}
      </div>
      <div className="product-body">
        <h3 className="product-name" onClick={onView}>{p.name}</h3>
        <div className="product-price">{p.price?.toLocaleString()} грн</div>
        <div className={p.stock > 0 ? 'stock-yes' : 'stock-no'}>
          {p.stock > 0 ? `В наявності: ${p.stock} шт` : 'Немає в наявності'}
        </div>
        <button className="btn-yellow btn-full" onClick={onBuy} disabled={p.stock <= 0}>
          {p.stock > 0 ? 'Купити' : 'Немає'}
        </button>
      </div>
    </div>
  )
}

function ProductsPage({ navigate, searchQ, initCat }: any) {
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [loading,     setLoading]     = useState(true)
  const [selCat,      setSelCat]      = useState<number | null>(initCat ?? null)
  const [minP,        setMinP]        = useState(0)
  const [maxP,        setMaxP]        = useState(9999999)
  const [maxAvail,    setMaxAvail]    = useState(9999999)
  const { user, setCart } = useApp()

  useEffect(() => {
    setLoading(true)
    getProducts(undefined, searchQ || undefined)
      .then((data: Product[]) => {
        setAllProducts(data)
        if (data.length > 0) {
          const prices = data.map(p => p.price)
          const mx = Math.max(...prices)
          setMaxAvail(mx); setMaxP(mx); setMinP(Math.min(...prices))
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [searchQ])

  useEffect(() => { setSelCat(initCat ?? null) }, [initCat])

  const filtered = allProducts.filter(p =>
    (selCat === null || p.categoryId === selCat) && p.price >= minP && p.price <= maxP
  )

  const handleBuy = async (p: Product) => {
    if (!user)       { alert('Спочатку увійдіть'); return }
    if (p.stock <= 0){ alert('Товару немає на складі'); return }
    try {
      const updated = await addToCart(user.id, {
        productId: p.id, productName: p.name,
        imageUrl: p.imageUrl, price: p.price, quantity: 1,
      })
      if (Array.isArray(updated)) { setCart(updated); alert('Додано в кошик!') }
      else alert(updated?.message || 'Помилка')
    } catch { alert('Помилка з\'єднання') }
  }

  const clearFilters = () => { setSelCat(null); setMinP(0); setMaxP(maxAvail) }
  const catName = selCat ? CATS.find(c => c.id === selCat)?.name : null

  return (
    <div className="container section">
      <h2 className="section-title">
        {searchQ ? `Результати: "${searchQ}"` : catName || 'Всі товари'}
      </h2>
      <div className="products-page-layout">

        <aside className="filters-sidebar">
          {(selCat !== null || minP > 0) && (
            <button className="clear-filters-btn" onClick={clearFilters}>Очистити ×</button>
          )}
          <div className="filter-block">
            <h4>Ціна, грн</h4>
            <div className="price-inputs">
              <input type="number" value={minP} onChange={e => setMinP(+e.target.value)} placeholder="від" />
              <span>—</span>
              <input type="number" value={maxP} onChange={e => setMaxP(+e.target.value)} placeholder="до" />
            </div>
          </div>
          <div className="filter-block">
            <h4>Категорія</h4>
            <div className="filter-cats">
              <label className="filter-cat-item">
                <input type="radio" name="cat" checked={selCat === null} onChange={() => setSelCat(null)} />
                <span>Всі</span>
              </label>
              {CATS.map(c => (
                <label key={c.id} className="filter-cat-item">
                  <input type="radio" name="cat" checked={selCat === c.id} onChange={() => setSelCat(c.id)} />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-block">
            <h4>Знайдено</h4>
            <p className="filter-count">{filtered.length} товарів</p>
          </div>
        </aside>

        {/* СПИСОК */}
        <div className="products-main">
          {loading && <div className="info-block">Завантаження...</div>}
          {!loading && filtered.length === 0 && <div className="info-block">Товарів не знайдено</div>}
          {!loading && filtered.length > 0 && (
            <div className="products-grid">
              {filtered.map(p => (
                <PCard key={p.id} product={p}
                  onView={() => navigate('product', p.id)}
                  onBuy={() => handleBuy(p)} />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

function ProductPage({ id }: { id: number }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [stock,   setStock]   = useState(0)
  const { user, setCart } = useApp()

  useEffect(() => {
    getProduct(id).then((p: Product) => { setProduct(p); setStock(p.stock) }).catch(() => {})
  }, [id])

  const handleBuy = async () => {
    if (!product || !user) { if (!user) alert('Спочатку увійдіть'); return }
    if (stock <= 0) { alert('Немає на складі'); return }
    try {
      const updated = await addToCart(user.id, {
        productId: product.id, productName: product.name,
        imageUrl: product.imageUrl, price: product.price, quantity: 1,
      })
      if (Array.isArray(updated)) {
        setCart(updated)
        setStock(s => Math.max(0, s - 1))
        alert('Товар додано в кошик!')
      } else {
        alert(updated?.message || 'Помилка')
      }
    } catch { alert('Помилка з\'єднання') }
  }

  if (!product) return <div className="container section info-block">Завантаження...</div>

  return (
    <div className="container section">
      <div className="product-detail-card">
        <div className="detail-image">
          {product.imageUrl
            ? <img src={product.imageUrl} alt={product.name} />
            : <div className="product-no-image">Фото відсутнє</div>}
        </div>
        <div className="detail-info">
          <h1 className="detail-name">{product.name}</h1>
          <p  className="detail-desc">{product.description}</p>
          <div className="detail-price">{product.price?.toLocaleString()} грн</div>
          <div className={`detail-stock ${stock > 0 ? 'in-stock' : 'out-stock'}`}>
            {stock > 0 ? `В наявності: ${stock} шт` : 'Немає в наявності'}
          </div>
          <button className="btn-yellow detail-btn" onClick={handleBuy} disabled={stock === 0}>
            {stock > 0 ? 'Додати в кошик' : 'Немає в наявності'}
          </button>
        </div>
      </div>
    </div>
  )
}

// КОРЗИНА
function CartPage({ navigate }: any) {
  const { user, cart, setCart } = useApp()
  const [address, setAddress] = useState('')
  const [ordered, setOrdered] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => { if (user) getCart(user.id).then(setCart).catch(() => {}) }, [user])

  const handleRemove = async (productId: number) => {
    if (!user) return
    const updated = await removeFromCart(user.id, productId).catch(() => null)
    if (Array.isArray(updated)) setCart(updated)
  }

  const handleOrder = async () => {
    if (!user) return
    if (!address.trim()) { alert('Введіть адресу доставки'); return }
    if (cart.length === 0) { alert('Кошик порожній'); return }
    setLoading(true)
    try {
      await checkout(user.id, address, user.email)
      setCart([])
      setOrdered(true)
    } catch { alert('Помилка оформлення. Спробуйте ще раз.') }
    setLoading(false)
  }

  if (!user) return (
    <div className="container section">
      <div className="info-block">
        Увійдіть щоб переглянути кошик
        <br /><br />
        <button className="btn-yellow" onClick={() => navigate('login')}>Увійти</button>
      </div>
    </div>
  )

  if (ordered) return (
    <div className="container section">
      <div className="success-box">
        <div className="success-check">&#10003;</div>
        <h2>Замовлення оформлено!</h2>
        <p>Дякуємо за покупку.</p>
        <button className="btn-yellow" style={{ marginTop: 20 }} onClick={() => navigate('orders')}>
          Мої замовлення
        </button>
      </div>
    </div>
  )

  const total = cart.reduce((s: number, i: CartItem) => s + i.price * i.quantity, 0)

  return (
    <div className="container section">
      <h2 className="section-title">Кошик</h2>
      {cart.length === 0 ? (
        <div className="info-block">Кошик порожній</div>
      ) : (
        <div className="cart-layout">
          <div className="cart-list">
            {cart.map((item: CartItem) => (
              <div key={item.productId} className="cart-item">
                <div className="cart-item-image">
                  {item.imageUrl
                    ? <img src={item.imageUrl} alt={item.productName} />
                    : <div className="no-img-small" />}
                </div>
                <div className="cart-item-info">
                  <h3>{item.productName}</h3>
                  <p>{item.price?.toLocaleString()} грн × {item.quantity} шт</p>
                </div>
                <span className="cart-item-sum">{(item.price * item.quantity).toLocaleString()} грн</span>
                <button className="cart-remove" onClick={() => handleRemove(item.productId)}>&times;</button>
              </div>
            ))}
          </div>
          <div className="cart-checkout">
            <h3>Оформлення</h3>
            <div className="checkout-total">
              <span>Разом:</span>
              <strong>{total.toLocaleString()} грн</strong>
            </div>
            <input type="text" placeholder="Адреса доставки"
              value={address} onChange={e => setAddress(e.target.value)} />
            <button className="btn-yellow btn-full" onClick={handleOrder} disabled={loading}>
              {loading ? 'Оформлення...' : 'Замовити'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function OrdersPage({ navigate }: any) {
  const { user } = useApp()
  const [orders,  setOrders]  = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    fetch(`http://localhost:5004/api/order/user/${user.id}`)
      .then(r => r.json())
      .then((data: any[]) => { setOrders(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [user])

  if (!user) return (
    <div className="container section">
      <div className="info-block">
        Увійдіть щоб переглянути замовлення
        <br /><br />
        <button className="btn-yellow" onClick={() => navigate('login')}>Увійти</button>
      </div>
    </div>
  )

  return (
    <div className="container section">
      <h2 className="section-title">Мої замовлення</h2>
      {loading && <div className="info-block">Завантаження...</div>}
      {!loading && orders.length === 0 && <div className="info-block">Замовлень ще немає</div>}
      {!loading && orders.map((o: any) => (
        <div key={o.id} className="order-card">
          <div className="order-header">
              <div className="order-head-left">
                <span className="order-id">Замовлення #{o.id}</span>
                 <span className="status-paid">✅ Оплачено</span>
                 <span className="order-date">
                {new Date(o.createdAt).toLocaleString('uk-UA')}
                 </span>
               </div>
  
              <span className="order-total">{o.totalPrice?.toLocaleString()} грн</span>
            </div>
          <div className="order-addr"> {o.deliveryAddress}</div>
          {o.items?.map((item: any) => (
            <div key={item.id} className="order-item-row">
              <span className="order-item-name">{item.productName}</span>
              <span className="order-item-qty">{item.price?.toLocaleString()} грн × {item.quantity} шт</span>
              <span className="order-item-sum">{(item.price * item.quantity).toLocaleString()} грн</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// ЛОГИН
function LoginPage({ navigate }: any) {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const { setUser } = useApp()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) { setError('Заповніть всі поля'); return }
    setError(''); setLoading(true)
    try {
      const res = await login({ email: email.trim().toLowerCase(), password })
      if (res.token) {
        const raw = res.user ?? res
        const userData: User = {
          id:    raw.id    ?? raw.Id    ?? 0,
          name:  raw.name  ?? raw.Name  ?? '',
          email: raw.email ?? raw.Email ?? '',
          role:  (raw.role ?? raw.Role  ?? 'user').toLowerCase(),
        }
        setUser(userData, res.token)
        navigate('home')
      } else {
        setError(res.message || 'Невірний email або пароль')
      }
    } catch { setError('Сервер недоступний') }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-box">
        <h2>Вхід</h2>
        <form onSubmit={handleSubmit}>
          <input type="email" placeholder="Email" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder="Пароль" value={password}
            onChange={e => setPassword(e.target.value)} required />
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="btn-yellow btn-full" disabled={loading}>
            {loading ? 'Завантаження...' : 'Увійти'}
          </button>
        </form>
        <p className="auth-link">
          Немає акаунту?{' '}
          <button className="link-btn" onClick={() => navigate('register')}>Зареєструватися</button>
        </p>
      </div>
    </div>
  )
}

// РЕГИСТРАЦИЯ
function RegisterPage({ navigate }: any) {
  const [name,     setName]     = useState('')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) { setError('Заповніть обов\'язкові поля'); return }
    if (password.length < 6) { setError('Пароль мінімум 6 символів'); return }
    setError(''); setLoading(true)
    try {
      const res = await register({ name: name || email, email: email.trim().toLowerCase(), password })
      if (res.message === 'Реєстрація успішна') {
        alert('Успішно зареєстровано! Тепер увійдіть.')
        navigate('login')
      } else {
        setError(res.message || 'Помилка реєстрації')
      }
    } catch { setError('Сервер недоступний') }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-box">
        <h2>Реєстрація</h2>
        <form onSubmit={handleSubmit}>
          <input type="text"     placeholder="Ваше ім'я (необов'язково)" value={name}
            onChange={e => setName(e.target.value)} />
          <input type="email"    placeholder="Email" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder="Пароль (мінімум 6 символів)" value={password}
            onChange={e => setPassword(e.target.value)} required />
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="btn-yellow btn-full" disabled={loading}>
            {loading ? 'Завантаження...' : 'Зареєструватися'}
          </button>
        </form>
        <p className="auth-link">
          Вже є акаунт?{' '}
          <button className="link-btn" onClick={() => navigate('login')}>Увійти</button>
        </p>
      </div>
    </div>
  )
}

// АДМИНН ПАНЕЛЬ
function AdminPage({ navigate }: any) {
  const { user } = useApp()
  const [products, setProducts]   = useState<Product[]>([])
  const [orders,   setOrders]     = useState<any[]>([])
  const [loading,  setLoading]    = useState(false)
  const [message,  setMessage]    = useState('')
  const [srch,     setSrch]       = useState('')
  const [activeTab, setActiveTab] = useState<'products' | 'payments'>('products')

  const emptyForm = { id: 0, name: '', description: '', price: 0, stock: 0, imageUrl: '', categoryId: 1 }
  const [form,      setForm]      = useState(emptyForm)
  const [isEditing, setIsEditing] = useState(false)

  const isAdmin = user && (
    user.role === 'admin' ||
    user.email === 'admintest123@email.com' ||
    user.email === 'admintest1234@email.com'
  )

  useEffect(() => {
    if (!user || !isAdmin) { navigate('home'); return }
    loadProducts()
    loadOrders()
  }, [])

  const loadProducts = () => { getProducts().then(setProducts).catch(() => {}) }

  const loadOrders = async () => {
    try {
      const data = await apiGetAllOrders()
      setOrders(Array.isArray(data) ? data : [])
    } catch { setOrders([]) }
  }
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: ['price','stock','categoryId'].includes(name) ? Number(value) : value }))
  }

  const handleSave = async () => {
    if (!form.name.trim()) { setMessage('Введіть назву товару'); return }
    if (form.price <= 0)   { setMessage('Ціна має бути більше 0'); return }
    setLoading(true)
    const payload = { name: form.name, description: form.description, price: form.price, stock: form.stock, imageUrl: form.imageUrl, categoryId: form.categoryId }
    try {
      if (isEditing) { await apiUpdateProduct(form.id, payload); setMessage('Товар оновлено!') }
      else           { await apiCreateProduct(payload);           setMessage('Товар додано!') }
      setForm(emptyForm); setIsEditing(false); loadProducts()
    } catch { setMessage('Помилка збереження') }
    setLoading(false)
  }

  const handleEdit   = (p: Product) => { setForm(p); setIsEditing(true); window.scrollTo(0, 0) }
  const handleCancel = ()           => { setForm(emptyForm); setIsEditing(false); setMessage('') }
  const handleDelete = async (id: number) => {
    if (!window.confirm('Видалити товар?')) return
    try { await apiDeleteProduct(id); setMessage('Товар видалено'); loadProducts() }
    catch { setMessage('Помилка видалення') }
  }

  const filtered = products.filter(p => p.name.toLowerCase().includes(srch.toLowerCase()))

  return (
    <div className="container section">
      <h2 className="section-title">Адмін-панель</h2>

      <div className="admin-tabs">
        <button className={`admin-tab ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>
          Товари
        </button>
        <button className={`admin-tab ${activeTab === 'payments' ? 'active' : ''}`} onClick={() => setActiveTab('payments')}>
          Історія покупок ({orders.length})
        </button>
      </div>

      {activeTab === 'products' && (
        <>
          <div className="admin-form-box">
            <h3>{isEditing ? 'Редагувати товар' : 'Додати товар'}</h3>
            {message && <div className="admin-message">{message}</div>}
            <div className="admin-form-grid">
              <div className="form-group">
                <label>Назва товару *</label>
                <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Samsung Galaxy S26 Ultra" />
              </div>
              <div className="form-group">
                <label>Ціна (грн) *</label>
                <input type="number" name="price" value={form.price || ''} onChange={handleChange} placeholder="56349" />
              </div>
              <div className="form-group">
                <label>Кількість на складі</label>
                <input type="number" name="stock" value={form.stock || ''} onChange={handleChange} placeholder="10" />
              </div>
              <div className="form-group">
                <label>Категорія</label>
                <select name="categoryId" value={form.categoryId} onChange={handleChange}>
                  <option value={1}>Apple</option>
                  <option value={2}>Смартфони Планшети</option>
                  <option value={3}>Ноутбуки</option>
                  <option value={4}>Фото Аудіо PS5</option>
                  <option value={5}>Телевізори</option>
                  <option value={6}>Побутова техніка</option>
                </select>
              </div>
              <div className="form-group form-group-full">
                <label>Посилання на фото (URL)</label>
                <input type="text" name="imageUrl" value={form.imageUrl} onChange={handleChange} placeholder="https://example.com/image.jpg" />
              </div>
              <div className="form-group form-group-full">
                <label>Опис</label>
                <textarea name="description" value={form.description} onChange={handleChange} rows={2} placeholder="Опис товару..." />
              </div>
            </div>
            {form.imageUrl && <div className="img-preview"><img src={form.imageUrl} alt="preview" /></div>}
            <div className="admin-form-actions">
              <button className="btn-yellow" onClick={handleSave} disabled={loading}>
                {loading ? 'Збереження...' : isEditing ? 'Зберегти зміни' : 'Додати товар'}
              </button>
              {isEditing && <button className="btn-dark" onClick={handleCancel}>Скасувати</button>}
            </div>
          </div>

          <div className="admin-search-box">
            <input type="text" className="admin-search-input"
              placeholder="Пошук товару в таблиці..."
              value={srch} onChange={e => setSrch(e.target.value)} />
          </div>

          <div className="admin-table-box">
            <h3>Всі товари ({filtered.length})</h3>
            {filtered.length === 0 ? (
              <div className="info-block">Товарів немає — додайте перший!</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr><th>Фото</th><th>Назва</th><th>Ціна</th><th>Залишок</th><th>Дії</th></tr>
                </thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.id}>
                      <td>{p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="table-img" /> : <div className="no-img-small" />}</td>
                      <td>{p.name}</td>
                      <td>{p.price?.toLocaleString()} грн</td>
                      <td>{p.stock} шт</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn-edit"   onClick={() => handleEdit(p)}>Редагувати</button>
                          <button className="btn-delete" onClick={() => handleDelete(p.id)}>Видалити</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {activeTab === 'payments' && (
        <div className="admin-table-box">
          <h3>Історія покупок ({orders.length})</h3>
          {orders.length === 0 ? (
            <div className="info-block">
              Замовлень ще немає
              <small style={{ display: 'block', marginTop: 8 }}>
                Замовлення з'являться після того як користувачі зроблять покупки
              </small>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Користувач (email)</th>
                  <th>Товари</th>
                  <th>Сума</th>
                  <th>Адреса</th>
                  <th>Статус</th>
                  <th>Дата і час</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o: any) => (
                  <tr key={o.id}>
                    <td><strong>#{o.id}</strong></td>
                    <td>
                      <div style={{ fontSize: 13 }}>
                        <div style={{ fontWeight: 600 }}>{o.userEmail || `ID: ${o.userId}`}</div>
                        {o.userEmail && <div style={{ color: '#999', fontSize: 11 }}>User ID: {o.userId}</div>}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {(o.items || []).map((item: any, idx: number) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {item.imageUrl
                              ? <img src={item.imageUrl} alt={item.productName}
                                  style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 4, border: '1px solid #eee' }} />
                              : <div style={{ width: 36, height: 36, background: '#f0f0f0', borderRadius: 4 }} />
                            }
                            <span style={{ fontSize: 13 }}>
                              {item.productName} <span style={{ color: '#888' }}>×{item.quantity}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td><strong>{o.totalPrice?.toLocaleString()} грн</strong></td>
                    <td style={{ fontSize: 12, color: '#666', maxWidth: 150 }}>{o.deliveryAddress || '—'}</td>
                       <td style={{ padding: '8px', textAlign: 'center' }}>
                       <span className="status-label status-green" style={{
                      padding: '4px 12px',
                       borderRadius: '12px',
                         backgroundColor: '#d1fae5',
                          color: '#065f46',
                          fontWeight: 'bold',
                         fontSize: '12px',
                        display: 'inline-block'
                        }}>
                       Оплачено
                      </span>
                   </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

function Footer({ navigate }: any) {
  return (
    <footer className="footer">
      <div className="container footer-inner">

        <div className="footer-col">
          <div className="footer-logo-large" onClick={() => navigate('home')}>yellow</div>
          <p className="footer-phone">(093) 811 28 44</p>
          <div className="footer-socials">
            <a href="#" className="soc-icon">f</a>
            <a href="#" className="soc-icon">▶</a>
            <a href="#" className="soc-icon">◉</a>
            <a href="#" className="soc-icon">♪</a>
          </div>
        </div>

        <div className="footer-col">
          <h4>Покупцям</h4>
          <a href="#">Мапа сайту</a>
          <a href="#">Угода користувача</a>
          <a href="#">Гарантія та Повернення товару</a>
          <a href="#">Доставка і Оплата</a>
        </div>

        <div className="footer-col">
          <h4>Чекаємо Вас</h4>
          <div className="footer-address">
            <strong>м. Дніпро</strong>
            <p>пр. Науки, 27, ТРЦ DELMAR MALL, 2й рівень</p>
          </div>
          <div className="footer-address">
            <strong>м. Київ</strong>
            <p>вул. В'ячеслава Чорновола, 41</p>
          </div>
        </div>

      </div>
      <div className="footer-bottom">
        <div className="container">© Yellow 2026</div>
      </div>
    </footer>
  )
}