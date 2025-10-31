/*
  cart.js - Frontend-only cart logic using localStorage.
  - Single-restaurant cart stored under key 'swiggy_clone_cart_v1'.
  - If user adds same itemId from another restaurant, increment qty in existing cart silently.
  - If user adds different item from another restaurant, show modal: Keep / Replace / View.
  - Provides helpers: getSwiggyCart(), clearSwiggyCart()
*/

(function () {
  const STORAGE_KEY = 'swiggy_clone_cart_v1';

  function getCart() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null; } catch (e) { return null; }
  }

  function saveCart(cart) {
    cart.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    try { window.dispatchEvent(new Event('storage')); } catch (e) { }
    updateCartBadge();
  }

  function clearCart() {
    localStorage.removeItem(STORAGE_KEY);
    updateCartBadge();
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.innerText = msg;
    t.style.position = 'fixed';
    t.style.right = '20px';
    t.style.bottom = '20px';
    t.style.background = 'rgba(0,0,0,0.8)';
    t.style.color = 'white';
    t.style.padding = '10px 14px';
    t.style.borderRadius = '6px';
    t.style.zIndex = 99999;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }

  function createModal(existingSummary, onReplace, onKeep, onView) {
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.left = 0;
    overlay.style.top = 0;
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0,0,0,0.5)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = 100000;

    const box = document.createElement('div');
    box.style.background = 'white';
    box.style.padding = '18px';
    box.style.borderRadius = '8px';
    box.style.maxWidth = '420px';
    box.style.boxShadow = '0 8px 24px rgba(0,0,0,0.2)';
    box.style.fontFamily = 'Arial, sans-serif';
    box.innerHTML = `
      <h3 style="margin:0 0 8px 0;">Items already exist in your cart</h3>
      <p style="margin:0 0 12px 0;">${existingSummary.restaurantName} has ${existingSummary.itemCount} item(s) (₹${existingSummary.total}).</p>
      <p style="margin:0 0 12px 0;">If you add from a new restaurant, your current items will be removed. What would you like to do?</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">
        <button id="keepBtn" style="padding:8px 10px;border-radius:6px;border:1px solid #ccc;background:#fff;cursor:pointer;">Keep Current</button>
        <button id="viewBtn" style="padding:8px 10px;border-radius:6px;border:1px solid #ccc;background:#fff;cursor:pointer;">View Cart</button>
        <button id="replaceBtn" style="padding:8px 10px;border-radius:6px;border:none;background:#0b74de;color:#fff;cursor:pointer;">Replace</button>
      </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    document.getElementById('replaceBtn').addEventListener('click', () => { overlay.remove(); onReplace(); });
    document.getElementById('keepBtn').addEventListener('click', () => { overlay.remove(); onKeep(); });
    document.getElementById('viewBtn').addEventListener('click', () => { overlay.remove(); onView(); });

    function escHandler(e) {
      if (e.key === 'Escape') {
        overlay.remove();
        document.removeEventListener('keydown', escHandler);
      }
    }
    document.addEventListener('keydown', escHandler);
  }

  function addItemToCart(payload) {
    if (!payload || !payload.itemId) { showToast('Item data missing'); return; }

    let cart = getCart();
    if (!cart) {
      const newCart = {
        userId: payload.userId || null,
        restaurantId: payload.restaurantId || '',
        restaurantName: payload.restaurantName || '',
        items: [{ itemId: payload.itemId, name: payload.itemName, qty: Number(payload.qty || 1), price: Number(payload.price || 0) }]
      };
      saveCart(newCart);
      showToast('Item added to cart');
      return;
    }

    // same restaurant -> merge/increment
    if (cart.restaurantId === payload.restaurantId || !cart.restaurantId) {
      const existing = cart.items.find(i => i.itemId === payload.itemId);
      if (existing) existing.qty = Number(existing.qty) + Number(payload.qty || 1);
      else cart.items.push({ itemId: payload.itemId, name: payload.itemName, qty: Number(payload.qty || 1), price: Number(payload.price || 0) });
      saveCart(cart);
      showToast('Item added to cart');
      return;
    }

    // different restaurant -> if same item exists in existing cart, increment that item silently
    const existingSameItem = cart.items.find(i => i.itemId === payload.itemId);
    if (existingSameItem) {
      existingSameItem.qty = Number(existingSameItem.qty) + Number(payload.qty || 1);
      saveCart(cart);
      showToast('Item quantity increased in previous restaurant (' + (cart.restaurantName || cart.restaurantId) + ')');
      return;
    }

    // otherwise prompt user with modal
    const existingSummary = {
      restaurantId: cart.restaurantId,
      restaurantName: cart.restaurantName || 'a restaurant',
      itemCount: cart.items.reduce((s, i) => s + Number(i.qty || 0), 0),
      total: cart.items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.price || 0), 0)
    };

    createModal(existingSummary,
      function onReplace() {
        const newCart = {
          userId: payload.userId || null,
          restaurantId: payload.restaurantId,
          restaurantName: payload.restaurantName,
          items: [{ itemId: payload.itemId, name: payload.itemName, qty: Number(payload.qty || 1), price: Number(payload.price || 0) }]
        };
        saveCart(newCart);
        showToast('Cart replaced and item added');
      },
      function onKeep() { showToast('Current cart kept'); },
      function onView() { window.location.href = 'cart.html'; }
    );
  }

  // attach to buttons with class 'add-to-cart'
  function initAddButtons() {
    document.addEventListener('click', function (ev) {
      const btn = ev.target.closest && ev.target.closest('.add-to-cart');
      if (!btn) return;
      ev.preventDefault();

      const venueSel = document.getElementById('venueSelect');
      const payload = {
        userId: btn.getAttribute('data-user-id') || null,
        restaurantId: btn.getAttribute('data-restaurant-id') || (venueSel ? venueSel.value : ''),
        restaurantName: btn.getAttribute('data-restaurant-name') || (venueSel ? (venueSel.options[venueSel.selectedIndex] && venueSel.options[venueSel.selectedIndex].text) : ''),
        itemId: btn.getAttribute('data-item-id'),
        itemName: btn.getAttribute('data-item-name') || 'Item',
        price: Number(btn.getAttribute('data-item-price') || 0),
        qty: Number(btn.getAttribute('data-item-qty') || 1)
      };

      if (!payload.restaurantId) {
        showToast('Please select a venue or include data-restaurant-id in the button');
        return;
      }

      addItemToCart(payload);
    }, false);
  }

  // cart helpers
  window.getSwiggyCart = getCart;
  window.clearSwiggyCart = clearCart;

  function updateCartBadge() {
    try {
      const badge = document.getElementById('cartBadge');
      if (!badge) return;
      const cart = getCart();
      const count = cart && cart.items ? cart.items.reduce((s, i) => s + Number(i.qty || 0), 0) : 0;
      badge.innerText = count;
    } catch (e) { }
  }

  // initialize
  document.addEventListener('DOMContentLoaded', function () {
    initAddButtons();
    updateCartBadge();

    const sel = document.getElementById('venueSelect');
    const cart = getCart();

    if (sel && cart && cart.restaurantId) {
      for (let i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === cart.restaurantId) { sel.selectedIndex = i; break; }
      }
    }

    if (sel) {
      sel.addEventListener('change', function () {
        const newVenue = sel.value;
        const newName = sel.options[sel.selectedIndex] && sel.options[sel.selectedIndex].text;
        const cart = getCart();

        if (cart && cart.items && cart.items.length && cart.restaurantId && cart.restaurantId !== newVenue) {
          const existingSummary = {
            restaurantId: cart.restaurantId,
            restaurantName: cart.restaurantName || cart.restaurantId,
            itemCount: cart.items.reduce((s, i) => s + Number(i.qty || 0), 0),
            total: cart.items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.price || 0), 0)
          };

          createModal(existingSummary,
            function onReplace() {
              const newCart = { userId: cart.userId || null, restaurantId: newVenue, restaurantName: newName, items: [] };
              saveCart(newCart);
              showToast('Cart replaced and emptied');
            },
            function onKeep() {
              for (let i = 0; i < sel.options.length; i++) {
                if (sel.options[i].value === cart.restaurantId) { sel.selectedIndex = i; break; }
              }
              showToast('Current cart kept');
            },
            function onView() { window.location.href = 'cart.html'; }
          );
        }
      });
    }
  });
})();
