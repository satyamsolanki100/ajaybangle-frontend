/* AjayBangle Frontend JS (Connected to Backend API on Render)
   - Fetch products from backend
   - Search, filter, sort
   - Cart in localStorage
*/

// Backend API URL (change this after deploying to Render)
const API_BASE = "https://ajaybangle-backend.onrender.com";  

let PRODUCTS = [];  // will load from backend

// Fetch products from backend
async function loadProducts(){
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    PRODUCTS = await res.json();
    renderGrid();
    renderProductPage();
    renderCartPage();
  } catch (err) {
    console.error("❌ Error fetching products:", err);
  }
}

// ------------------- State -------------------
const state = {
  query: '',
  category: 'All',
  onlyInStock: false,
  sort: 'featured',
  page: 1,
  perPage: 12,
};

// ------------------- Cart -------------------
const CART_KEY = 'ajaybangle_cart';
function getCart(){ try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch(e){ return []; } }
function setCart(items){ localStorage.setItem(CART_KEY, JSON.stringify(items)); updateCartBadge(); }
function addToCart(id, qty=1){
  const cart = getCart();
  const found = cart.find(x => x.id === id);
  if(found) found.qty += qty; else cart.push({id, qty});
  setCart(cart);
  alert('Added to cart');
}
function removeFromCart(id){
  const cart = getCart().filter(x => x.id !== id);
  setCart(cart);
}
function updateQty(id, qty){
  const cart = getCart().map(x => x.id===id? {...x, qty: Math.max(1, qty)}: x);
  setCart(cart);
}
function updateCartBadge(){
  const count = getCart().reduce((s,x)=>s+x.qty,0);
  document.querySelectorAll('.js-cart-badge').forEach(el => el.textContent = count);
}

// ------------------- Helpers -------------------
function money(v){ return '₹' + v.toLocaleString('en-IN'); }

function filteredProducts(){
  let list = [...PRODUCTS];
  if(state.query) list = list.filter(p => p.title.toLowerCase().includes(state.query.toLowerCase()));
  if(state.category !== 'All') list = list.filter(p => p.category === state.category);
  if(state.onlyInStock) list = list.filter(p => p.stock);
  switch(state.sort){
    case 'price-asc': list.sort((a,b)=>a.price-b.price); break;
    case 'price-desc': list.sort((a,b)=>b.price-a.price); break;
    case 'az': list.sort((a,b)=>a.title.localeCompare(b.title)); break;
    default: break; // featured = default order
  }
  return list;
}

// ------------------- Render Functions -------------------
function renderGrid(){
  const grid = document.querySelector('.product-grid');
  if(!grid) return;

  const items = filteredProducts();
  const countEl = document.querySelector('.js-results-count');
  if(countEl) countEl.textContent = items.length;

  grid.innerHTML = items.map(p => `
    <article class="card">
      <div class="img-wrap"><img src="${p.img}" alt="${p.title}"></div>
      <h3>${p.title}</h3>
      <div class="price">${money(p.price)}</div>
      <div class="actions">
        <button class="btn btn-primary" onclick="addToCart('${p._id}',1)">Add to Cart</button>
        <a class="btn btn-outline" href="product.html?id=${encodeURIComponent(p._id)}">View</a>
      </div>
    </article>
  `).join('');
}

function renderProductPage(){
  const container = document.querySelector('.js-product');
  if(!container || PRODUCTS.length === 0) return;
  const params = new URLSearchParams(location.search);
  const id = params.get('id') || PRODUCTS[0]._id;
  const p = PRODUCTS.find(x => x._id === id) || PRODUCTS[0];
  container.innerHTML = `
    <div class="gallery">
      <img id="main-img" src="${p.img}" alt="${p.title}">
    </div>
    <div class="prod-info">
      <h1 style="font-size:24px">${p.title}</h1>
      <div class="m-Top" style="font-size:20px; color:#8a1538; font-weight:700;">${money(p.price)}</div>
      <div class="qty-row">
        <label class="text-sm">Qty</label>
        <input id="qty" type="number" min="1" value="1">
      </div>
      <div class="m-Top" style="display:flex; gap:10px;">
        <button class="btn btn-primary" onclick="addToCart('${p._id}', parseInt(document.getElementById('qty').value||'1'))">Add to Cart</button>
        <a class="btn btn-outline" href="cart.html">Go to Cart</a>
      </div>
      <hr/>
      <p class="m-Top text-sm">SKU: ${p.sku || p._id} • Category: ${p.category} • ${p.stock? 'In stock' : 'Out of stock'}</p>
    </div>
  `;
}

function renderCartPage(){
  const table = document.querySelector('.js-cart');
  if(!table || PRODUCTS.length === 0) return;
  const cart = getCart();
  const rows = cart.map(item => {
    const p = PRODUCTS.find(x => x._id === item.id);
    if(!p) return "";
    const subtotal = p.price * item.qty;
    return `
      <tr>
        <td><strong>${p.title}</strong></td>
        <td class="right">${money(p.price)}</td>
        <td><input type="number" min="1" value="${item.qty}" onchange="updateQty('${item.id}',parseInt(this.value||'1')); renderCartPage();" style="width:70px;"></td>
        <td class="right">${money(subtotal)}</td>
        <td class="right"><button class="btn" onclick="removeFromCart('${item.id}'); renderCartPage();">Remove</button></td>
      </tr>
    `;
  }).join('');

  const total = cart.reduce((sum, it) => {
    const p = PRODUCTS.find(x => x._id === it.id);
    return sum + (p ? p.price * it.qty : 0);
  }, 0);

  table.innerHTML = `
    <table class="table">
      <thead><tr><th>Item</th><th class="right">Price</th><th>Qty</th><th class="right">Subtotal</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5">Your cart is empty.</td></tr>'}</tbody>
      <tfoot><tr><th colspan="3" class="right">Total</th><th class="right">${money(total)}</th><th></th></tr></tfoot>
    </table>
  `;
}

// ------------------- Checkout -------------------
function bindCheckout(){
  const form = document.querySelector('#checkout-form');
  if(!form) return;
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    alert("✅ Order placed successfully!");
    setCart([]);
    window.location.href = 'order-confirmation.html';
  });
}

// ------------------- Init -------------------
document.addEventListener('DOMContentLoaded', ()=>{
  updateCartBadge();
  bindListingControls();
  loadProducts(); // fetch products from backend
  bindCheckout();
});
