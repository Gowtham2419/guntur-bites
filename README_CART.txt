SWIGGY_CLONE - Added Frontend Cart (localStorage)
--------------------------------------------------
What's included:
- assets/js/cart.js  -> frontend cart logic using localStorage (single-restaurant cart)
- cart.html          -> cart viewer and clear button
- Navbar injected at top of pages with Venue select, Signup, Cart (badge)
- Add to Cart buttons injected into restaurant pages near H1/H2 headings

How to use:
- Open index.html in browser or run a local server (python3 -m http.server 8000).
- Select a Venue from the top navbar (optional).
- Click 'Add to Cart' on a restaurant page. Cart stored in localStorage key 'swiggy_clone_cart_v1'.
- If an item with the same data-item-id is added from a different restaurant, it increments qty in the existing cart silently.
- If a different item from another restaurant is added, you'll be shown a modal to Replace / Keep / View.

Debug helpers (open DevTools Console):
- getSwiggyCart() -> returns current cart object
- clearSwiggyCart() -> removes cart from localStorage
