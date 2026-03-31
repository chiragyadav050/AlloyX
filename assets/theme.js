/**
 * AlloyKraft India — Theme JavaScript
 * Cart drawer, mobile menu, utility functions.
 * No dependencies — pure vanilla JS.
 */

(function () {
  'use strict';

  /* ============================================
     CART DRAWER
     ============================================ */

  var CartDrawer = {
    drawer: null,
    overlay: null,
    itemsContainer: null,
    subtotalEl: null,
    countEls: null,
    shippingBar: null,

    init: function () {
      this.drawer = document.getElementById('cart-drawer');
      this.overlay = document.getElementById('cart-overlay');
      if (!this.drawer) return;

      this.itemsContainer = this.drawer.querySelector('[data-cart-items]');
      this.subtotalEl = this.drawer.querySelector('[data-cart-subtotal]');
      this.countEls = document.querySelectorAll('[data-cart-count]');
      this.shippingBar = this.drawer.querySelector('[data-shipping-bar]');

      this.bindEvents();
    },

    bindEvents: function () {
      var self = this;

      /* Open triggers */
      document.querySelectorAll('[data-cart-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          self.open();
        });
      });

      /* Close triggers */
      if (this.overlay) {
        this.overlay.addEventListener('click', function () { self.close(); });
      }

      this.drawer.querySelectorAll('[data-cart-close]').forEach(function (btn) {
        btn.addEventListener('click', function () { self.close(); });
      });

      /* Escape key */
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && self.drawer.classList.contains('is-open')) {
          self.close();
        }
      });

      /* Quantity & remove (delegated) */
      if (this.itemsContainer) {
        this.itemsContainer.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-qty-change]');
          if (btn) {
            e.preventDefault();
            var key = btn.closest('[data-line-key]').dataset.lineKey;
            var dir = parseInt(btn.dataset.qtyChange, 10);
            var input = btn.closest('.qty').querySelector('.qty__input');
            var newQty = Math.max(0, parseInt(input.value, 10) + dir);
            self.updateItem(key, newQty);
          }

          var removeBtn = e.target.closest('[data-cart-remove]');
          if (removeBtn) {
            e.preventDefault();
            var lineKey = removeBtn.closest('[data-line-key]').dataset.lineKey;
            self.updateItem(lineKey, 0);
          }
        });
      }
    },

    open: function () {
      this.drawer.classList.add('is-open');
      if (this.overlay) this.overlay.classList.add('is-active');
      document.body.style.overflow = 'hidden';
      this.drawer.querySelector('[data-cart-close]').focus();
    },

    close: function () {
      this.drawer.classList.remove('is-open');
      if (this.overlay) this.overlay.classList.remove('is-active');
      document.body.style.overflow = '';
    },

    updateItem: function (key, qty) {
      var self = this;
      fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity: qty })
      })
        .then(function (r) { return r.json(); })
        .then(function (cart) { self.renderCart(cart); })
        .catch(function (err) { console.error('Cart update failed:', err); });
    },

    renderCart: function (cart) {
      /* Update count badges */
      this.countEls.forEach(function (el) {
        el.textContent = cart.item_count;
        el.style.display = cart.item_count > 0 ? '' : 'none';
      });

      /* Update subtotal */
      if (this.subtotalEl) {
        this.subtotalEl.textContent = formatMoney(cart.total_price);
      }

      /* Update shipping bar */
      if (this.shippingBar) {
        var threshold = parseInt(this.shippingBar.dataset.threshold, 10) || 999900;
        var remaining = threshold - cart.total_price;
        var pct = Math.min(100, (cart.total_price / threshold) * 100);
        var bar = this.shippingBar.querySelector('[data-shipping-progress]');
        var msg = this.shippingBar.querySelector('[data-shipping-message]');

        if (bar) bar.style.width = pct + '%';
        if (msg) {
          msg.textContent = remaining > 0
            ? 'Add ' + formatMoney(remaining) + ' more for free shipping!'
            : 'You\'ve unlocked free shipping!';
        }
      }

      /* Re-fetch the full cart drawer HTML from section rendering API */
      this.refreshDrawerHTML();
    },

    refreshDrawerHTML: function () {
      var self = this;
      fetch('/?sections=cart-drawer')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data['cart-drawer']) {
            var temp = document.createElement('div');
            temp.innerHTML = data['cart-drawer'];
            var newItems = temp.querySelector('[data-cart-items]');
            if (newItems && self.itemsContainer) {
              self.itemsContainer.innerHTML = newItems.innerHTML;
            }
          }
        })
        .catch(function (err) { console.error('Cart drawer refresh failed:', err); });
    }
  };

  /* ============================================
     ADD TO CART (AJAX)
     ============================================ */

  function initAddToCart() {
    document.addEventListener('submit', function (e) {
      var form = e.target.closest('form[action="/cart/add"]');
      if (!form || form.dataset.ajaxDisabled) return;

      e.preventDefault();

      var btn = form.querySelector('[type="submit"]');
      var originalText = btn ? btn.innerHTML : '';
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="loading-spinner"></span>';
      }

      fetch('/cart/add.js', {
        method: 'POST',
        body: new FormData(form)
      })
        .then(function (r) {
          if (!r.ok) throw new Error('Add to cart failed');
          return r.json();
        })
        .then(function () {
          /* Open cart drawer after adding */
          CartDrawer.open();
          return fetch('/cart.js');
        })
        .then(function (r) { return r.json(); })
        .then(function (cart) {
          CartDrawer.renderCart(cart);
        })
        .catch(function (err) {
          console.error(err);
          alert('Could not add to cart. Please try again.');
        })
        .finally(function () {
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalText;
          }
        });
    });
  }

  /* ============================================
     MOBILE MENU
     ============================================ */

  function initMobileMenu() {
    var toggle = document.querySelector('[data-menu-toggle]');
    var menu = document.getElementById('mobile-menu');
    var overlay = document.getElementById('menu-overlay');
    if (!toggle || !menu) return;

    function openMenu() {
      menu.classList.add('is-open');
      if (overlay) overlay.classList.add('is-active');
      document.body.style.overflow = 'hidden';
      toggle.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      menu.classList.remove('is-open');
      if (overlay) overlay.classList.remove('is-active');
      document.body.style.overflow = '';
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function () {
      var isOpen = menu.classList.contains('is-open');
      isOpen ? closeMenu() : openMenu();
    });

    if (overlay) {
      overlay.addEventListener('click', closeMenu);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
      }
    });
  }

  /* ============================================
     UTILITIES
     ============================================ */

  /**
   * Format Shopify money (paise) to INR display string.
   * 100000 → ₹1,000
   */
  function formatMoney(paise) {
    var rupees = (paise / 100).toFixed(0);
    /* Indian numbering system: 1,00,000 */
    var parts = rupees.toString().split('.');
    var lastThree = parts[0].slice(-3);
    var remaining = parts[0].slice(0, -3);
    if (remaining !== '') {
      lastThree = ',' + lastThree;
    }
    var formatted = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
    return '₹' + formatted;
  }

  /* Expose globally for snippets */
  window.AlloyKraft = {
    formatMoney: formatMoney,
    CartDrawer: CartDrawer
  };

  /* ============================================
     INIT
     ============================================ */

  function init() {
    CartDrawer.init();
    initAddToCart();
    initMobileMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
