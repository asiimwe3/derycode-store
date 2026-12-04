/* Derycode Store front end: filters, cart, WhatsApp checkout. */
(function () {
  var C = window.CATALOG || [];
  var WHATSAPP = "256762306675";
  var FREE_DELIVERY_FROM = 1500000, DELIVERY = 20000;

  var state = {cat:"All", brands:new Set(), cond:new Set(), max:0, sort:"relevance", q:""};
  var cart = load();

  function money(n){ return "UGX " + n.toLocaleString("en-UG"); }
  function off(p){ return p.was ? Math.round((1 - p.price/p.was)*100) : 0; }

  function load(){
    try { return JSON.parse(localStorage.getItem("derycode-cart") || "[]"); } catch(e){ return []; }
  }
  function save(){
    try { localStorage.setItem("derycode-cart", JSON.stringify(cart)); } catch(e){}
    paintCartCount();
  }


  /* A photograph where one exists, line art only if the file is missing. */
  function photo(p){
    if (!p.img) return ART[p.art] || ART.laptop;
    return '<img class="shot" src="assets/' + p.img + '.webp" alt="' + p.title.replace(/"/g,"") +
           '" loading="lazy" decoding="async" onerror="this.parentNode.innerHTML=\'\'">';
  }

  /* ── line art per category, kept as a fallback ────────────────────────── */
  var ART = {
    laptop:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="22" y="18" width="76" height="46" rx="4"/><path d="M12 70h96l-6 8H18z"/><path d="M30 26h40" stroke="#22D3EE"/></svg>',
    tablet:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="32" y="12" width="56" height="66" rx="6"/><circle cx="60" cy="70" r="2.5" fill="#22D3EE" stroke="none"/><path d="M44 24h32" stroke="#22D3EE"/></svg>',
    desktop:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="18" y="16" width="50" height="38" rx="3"/><rect x="76" y="16" width="26" height="52" rx="3"/><path d="M10 68h70l-5 8H15z"/><path d="M86 30h8" stroke="#22D3EE"/></svg>',
    monitor:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="14" y="16" width="92" height="50" rx="4"/><path d="M52 66h16l3 10H49z"/><path d="M26 28h48" stroke="#22D3EE"/></svg>',
    printer:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="30" y="12" width="60" height="22" rx="2"/><rect x="16" y="34" width="88" height="30" rx="4"/><rect x="36" y="52" width="48" height="24" rx="2"/><path d="M24 44h10" stroke="#22D3EE"/></svg>',
    ups:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="30" y="14" width="60" height="62" rx="6"/><path d="M58 26l-12 20h10l-4 18 16-24H56z" stroke="#22D3EE"/></svg>',
    keyboard:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="12" y="30" width="96" height="34" rx="5"/><path d="M24 40h8M40 40h8M56 40h8M72 40h8M88 40h8M24 50h64" stroke="#22D3EE"/></svg>',
    mouse:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="46" y="14" width="28" height="60" rx="14"/><path d="M60 14v22" stroke="#22D3EE"/></svg>',
    drive:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="30" y="24" width="60" height="44" rx="5"/><path d="M42 38h36" stroke="#22D3EE"/><circle cx="60" cy="54" r="4"/></svg>',
    router:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="18" y="52" width="84" height="22" rx="4"/><path d="M38 52V26M60 52V18M82 52V26" stroke="#22D3EE"/><circle cx="30" cy="63" r="2.5" fill="#22D3EE" stroke="none"/></svg>',
    bag:'<svg viewBox="0 0 120 90" fill="none" stroke="#4F7CFF" stroke-width="3"><rect x="24" y="26" width="72" height="48" rx="6"/><path d="M44 26v-8a8 8 0 0116 0v8" stroke="#22D3EE"/><path d="M24 44h72"/></svg>'
  };
  function art(kind){ return ART[kind] || ART.laptop; }

  /* ── rendering ───────────────────────────────────────────────────────── */
  function matches(p){
    if (state.cat === "Deals"){
      if (off(p) < 15) return false;
    } else if (state.cat !== "All" && p.cat !== state.cat) return false;
    if (state.brands.size && !state.brands.has(p.brand)) return false;
    if (state.cond.size && !state.cond.has(p.condition)) return false;
    if (state.max && p.price > state.max) return false;
    if (state.q){
      var hay = (p.title + " " + p.spec + " " + p.brand + " " + p.cat).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
    }
    return true;
  }

  function sorted(list){
    var l = list.slice();
    if (state.sort === "low") l.sort(function(a,b){ return a.price-b.price; });
    else if (state.sort === "high") l.sort(function(a,b){ return b.price-a.price; });
    else if (state.sort === "off") l.sort(function(a,b){ return off(b)-off(a); });
    else if (state.sort === "name") l.sort(function(a,b){ return a.title.localeCompare(b.title); });
    return l;
  }

  function card(p){
    var d = document.createElement("article");
    d.className = "card";
    d.innerHTML =
      '<div class="art">' + photo(p) +
        '<span class="cond">' + p.condition + '</span>' +
        (off(p) > 0 ? '<span class="off">-' + off(p) + '%</span>' : '') +
      '</div>' +
      '<div class="body">' +
        '<div class="brandline">' + p.brand + '</div>' +
        '<div class="title">' + p.title + '</div>' +
        '<div class="spec">' + p.spec + '</div>' +
        '<div class="stock' + (p.stock <= 5 ? ' low' : '') + '">' +
          (p.stock <= 5 ? 'Only ' + p.stock + ' left' : 'In stock') + '</div>' +
        '<div class="price">' + money(p.price) +
          (p.was ? '<span class="was">' + money(p.was) + '</span>' : '') + '</div>' +
        '<button class="add" data-add="' + p.id + '">Add to cart</button>' +
      '</div>';
    d.querySelector(".art").addEventListener("click", function(){ openModal(p); });
    d.querySelector(".title").addEventListener("click", function(){ openModal(p); });
    return d;
  }

  function render(){
    var list = sorted(C.filter(matches));
    var grid = document.getElementById("grid");
    grid.innerHTML = "";
    document.getElementById("count").textContent =
      list.length + (list.length === 1 ? " product" : " products") +
      (state.cat === "All" ? "" : state.cat === "Deals" ? " on offer" : " in " + state.cat);
    if (!list.length){
      grid.innerHTML = '<div class="empty">Nothing matches that yet. Try clearing a filter.</div>';
      return;
    }
    list.forEach(function(p){ grid.appendChild(card(p)); });
  }


  /* ── offers ──────────────────────────────────────────────────────────── */
  function offerCard(p){
    var b = document.createElement("button");
    b.className = "ocard";
    b.type = "button";
    b.innerHTML =
      '<span class="oimg">' + photo(p) + '</span>' +
      '<span class="otxt">' +
        '<span class="otag">Save ' + money(p.was - p.price) + '</span>' +
        '<span class="ot">' + p.title + '</span>' +
        '<span class="op">' + money(p.price) +
          (p.was ? '<span class="ow">' + money(p.was) + '</span>' : '') + '</span>' +
      '</span>';
    b.addEventListener("click", function(){ openModal(p); });
    return b;
  }

  function renderOffers(){
    var rail = document.getElementById("orail");
    if (!rail) return;
    rail.innerHTML = "";
    C.filter(function(p){ return off(p) >= 15; })
     .sort(function(a,b){ return off(b) - off(a); })
     .slice(0, 4)
     .forEach(function(p){ rail.appendChild(offerCard(p)); });
  }

  /* Three kits, priced from the catalogue, so the saving is real arithmetic. */
  function bundleSpecs(){
    return [
      {name:"Student starter kit", ids:["hp-stream-11","laptop-bag","hp-mouse"], cut:0.08,
       line:"Small laptop, bag and mouse. Word processing, browsing and class work."},
      {name:"Office desk kit", ids:["dell-5320","hp-22-mon","logitech-k120"], cut:0.07,
       line:"Business laptop, 22 inch screen and keyboard set for a working desk."},
      {name:"Reception kit", ids:["prodesk-400","hp-22-mon","hp-107a","apc-650"], cut:0.06,
       line:"Desktop, screen, laser printer and UPS for a front desk that must not stop."}
    ];
  }

  function bundleParts(spec){
    return spec.ids.map(function(id){
      return C.filter(function(p){ return p.id === id; })[0];
    }).filter(Boolean);
  }


  function kitSaving(spec, parts){
    var full = parts.reduce(function(n,p){ return n + p.price; }, 0);
    return Math.round((full * spec.cut) / 1000) * 1000;
  }

  /* A kit saves money only when every part is actually in the cart. */
  function bundleDiscount(){
    var total = 0;
    bundleSpecs().forEach(function(spec){
      var parts = bundleParts(spec);
      if (parts.length !== spec.ids.length) return;
      var present = spec.ids.every(function(id){
        return cart.some(function(l){ return l.id === id; });
      });
      if (present) total += kitSaving(spec, parts);
    });
    return total;
  }

  function renderBundles(){
    var host = document.getElementById("bundles");
    if (!host) return;
    host.innerHTML = "";
    bundleSpecs().forEach(function(spec){
      var parts = bundleParts(spec);
      if (parts.length !== spec.ids.length) return;
      var full = parts.reduce(function(n,p){ return n + p.price; }, 0);
      var price = full - kitSaving(spec, parts);
      var box = document.createElement("div");
      box.className = "bundle";
      box.innerHTML =
        '<h3>' + spec.name + '</h3>' +
        '<p class="bl">' + spec.line + '<br>' + parts.length + ' items, one price.</p>' +
        '<div class="bp"><b>' + money(price) + '</b><span>' + money(full) + '</span></div>' +
        '<button type="button">Add the kit</button>';
      box.querySelector("button").addEventListener("click", function(){
        parts.forEach(function(p){ add(p.id); });
        toast(spec.name + " added to your cart");
      });
      host.appendChild(box);
    });
  }

  /* ── cart ────────────────────────────────────────────────────────────── */
  function add(id){
    var p = C.find(function(x){ return x.id === id; });
    if (!p) return;
    var line = cart.find(function(x){ return x.id === id; });
    if (line) line.qty += 1; else cart.push({id:id, qty:1});
    save(); renderCart(); paintCartCount(); addedPopup(p);
  }
  function setQty(id, delta){
    var line = cart.find(function(x){ return x.id === id; });
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) cart = cart.filter(function(x){ return x.id !== id; });
    save(); renderCart();
  }
  function removeLine(id){
    cart = cart.filter(function(x){ return x.id !== id; });
    save(); renderCart();
  }
  function subtotal(){
    var gross = cart.reduce(function(s, l){
      var p = C.find(function(x){ return x.id === l.id; });
      return s + (p ? p.price * l.qty : 0);
    }, 0);
    return Math.max(0, gross - bundleDiscount());
  }
  function paintCartCount(){
    var n = cart.reduce(function(s, l){ return s + l.qty; }, 0);
    document.getElementById("cartCount").textContent = n;
    var legacy = document.getElementById("cartBadge");
    if (legacy){
      legacy.textContent = n;
      legacy.style.display = n ? "block" : "none";
    }
  }
  function renderCart(){
    var box = document.getElementById("items");
    box.innerHTML = "";
    if (!cart.length){
      box.innerHTML = '<div class="empty">Your cart is empty.<br>Pick a laptop, tablet or accessory to begin.</div>';
    }
    cart.forEach(function(l){
      var p = C.find(function(x){ return x.id === l.id; });
      if (!p) return;
      var row = document.createElement("div");
      row.className = "ditem";
      row.innerHTML =
        '<div class="mini">' + photo(p) + '</div>' +
        '<div><h5>' + p.title + '</h5><div class="p">' + money(p.price) + '</div>' +
          '<div class="qty"><button data-minus="' + p.id + '">-</button><span>' + l.qty +
          '</span><button data-plus="' + p.id + '">+</button>' +
          '<button class="rm" data-rm="' + p.id + '">Remove</button></div></div>' +
        '<div class="p">' + money(p.price * l.qty) + '</div>';
      box.appendChild(row);
    });
    var sub = subtotal();
    var ship = sub === 0 ? 0 : (sub >= FREE_DELIVERY_FROM ? 0 : DELIVERY);
    var save = bundleDiscount();
    var kitRow = document.getElementById("kitRow");
    if (kitRow){
      kitRow.style.display = save ? "flex" : "none";
      document.getElementById("kitSave").textContent = "-" + money(save);
    }
    document.getElementById("sub").textContent = money(sub);
    document.getElementById("del").textContent = sub === 0 ? money(0) : (ship ? money(ship) : "Free");
    document.getElementById("total").textContent = money(sub + ship);
    document.getElementById("checkout").disabled = !cart.length;
  }

  /* ── checkout ────────────────────────────────────────────────────────── */
  function order(){
    var name = document.getElementById("cName").value.trim();
    var phone = document.getElementById("cPhone").value.trim();
    var place = document.getElementById("cPlace").value.trim();
    var notes = document.getElementById("cNotes").value.trim();
    if (!name || !phone){ toast("Add your name and phone so we can confirm delivery"); return; }
    var sub = subtotal();
    var ship = sub >= FREE_DELIVERY_FROM ? 0 : DELIVERY;
    var lines = cart.map(function(l){
      var p = C.find(function(x){ return x.id === l.id; });
      return "- " + p.title + " x" + l.qty + " = " + money(p.price * l.qty);
    }).join("\n");
    var msg =
      "Hello Derycode, I would like to order:\n\n" + lines +
      "\n\nSubtotal: " + money(sub) +
      "\nDelivery: " + (ship ? money(ship) : "Free") +
      "\nTotal: " + money(sub + ship) +
      "\n\nName: " + name + "\nPhone: " + phone + "\nDelivery place: " + (place || "to confirm") +
      (notes ? "\nNotes: " + notes : "");
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg), "_blank");
    toast("Order ready in WhatsApp. Send it and we confirm stock and delivery.");
  }

  /* ── modal ───────────────────────────────────────────────────────────── */
  function openModal(p){
    var m = document.getElementById("modal");
    document.getElementById("mBody").innerHTML =
      '<div class="mgrid">' +
        '<div class="mart">' + photo(p) + '</div>' +
        '<div class="minfo">' +
          '<div class="brandline">' + p.brand + ' · ' + p.condition + '</div>' +
          '<h3>' + p.title + '</h3>' +
          '<div class="mprice">' + money(p.price) +
            (p.was ? '<span class="was">' + money(p.was) + '</span>' : '') + '</div>' +
          '<div class="kv"><b>Specification</b><span>' + p.spec + '</span>' +
            '<b>Category</b><span>' + p.cat + '</span>' +
            '<b>Availability</b><span>' + (p.stock > 0 ? p.stock + ' in stock' : 'On order') + '</span>' +
            '<b>Warranty</b><span>3 months on refurbished, 12 months on new</span></div>' +
          '<button class="add" data-add="' + p.id + '">Add to cart</button>' +
          '<p class="note" style="margin-top:12px">Price benchmarked against Jumia Uganda, checked December 2026. ' +
          'We confirm stock and the final price before dispatch. Pay on delivery in Kampala.</p>' +
        '</div>' +
      '</div>';
    m.classList.add("on");
  }

  /* ── toast ───────────────────────────────────────────────────────────── */
  var toastTimer;
  function toast(msg){
    var t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ t.classList.remove("on"); }, 2600);
  }


  /* ── popups ──────────────────────────────────────────────────────────── */
  var popTimer = null;

  function popup(html){
    var el = document.getElementById("pop");
    el.innerHTML = html;
    el.classList.add("on");
    document.getElementById("popScrim").classList.add("on");
    clearTimeout(popTimer);
    el.onmouseenter = function(){ clearTimeout(popTimer); };
    el.onmouseleave = function(){ popTimer = setTimeout(closePopup, 4000); };
    popTimer = setTimeout(closePopup, 7000);
  }

  function closePopup(){
    clearTimeout(popTimer);
    var el = document.getElementById("pop");
    if (!el) return;
    el.classList.remove("on");
    document.getElementById("popScrim").classList.remove("on");
  }

  /* Jumia's add-to-cart panel: the item, the price, and Go to cart. */
  function addedPopup(p){
    var line = cart.find(function(x){ return x.id === p.id; });
    var qty = line ? line.qty : 1;
    popup(
      '<button class="pclose" data-popclose aria-label="Close">×</button>' +
      '<div class="phead"><span class="ptick">✓</span> Item added to cart</div>' +
      '<div class="pitem">' +
        '<div class="pphoto">' + photo(p) + '</div>' +
        '<div class="pinfo">' +
          '<div class="ptitle">' + p.title + '</div>' +
          '<div class="pspec">' + p.spec + '</div>' +
          '<div class="pprice">' + money(p.price) + '</div>' +
          '<div class="pqty">' +
            '<button data-popminus="' + p.id + '" aria-label="One less">−</button>' +
            '<span>' + qty + '</span>' +
            '<button data-popplus="' + p.id + '" aria-label="One more">+</button>' +
            '<span class="pnote">in your cart</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pacts">' +
        '<button class="btn ghost" data-popclose>Continue shopping</button>' +
        '<button class="btn" data-popcart>Go to cart · ' + cartCount() + '</button>' +
      '</div>'
    );
  }

  function cartCount(){
    return cart.reduce(function(n, l){ return n + l.qty; }, 0);
  }


  /* Jumia greets you with the deal of the day; this does the same honestly. */
  function entryPopup(){
    var best = C.slice().sort(function(a,b){ return off(b) - off(a); }).slice(0, 2);
    if (!best.length) return;
    var rows = best.map(function(p){
      return '<button class="pdeal" data-deal="' + p.id + '">' +
        '<div class="pphoto sm">' + photo(p) + '</div>' +
        '<div><div class="ptitle">' + p.title + '</div>' +
          '<div class="pprice">' + money(p.price) +
            (p.was ? ' <s>' + money(p.was) + '</s>' : '') + '</div>' +
          '<div class="psave">Save ' + money(p.was - p.price) + '</div></div>' +
      '</button>';
    }).join("");
    popup(
      '<button class="pclose" data-popclose aria-label="Close">×</button>' +
      '<div class="phead">Best offers in stock</div>' +
      '<div class="pdeals">' + rows + '</div>' +
      '<div class="pacts">' +
        '<button class="btn ghost" data-popclose>Keep browsing</button>' +
        '<button class="btn" id="popAllOffers">See all offers</button>' +
      '</div>'
    );
  }

  /* ── wiring ──────────────────────────────────────────────────────────── */
  function drawer(open){
    document.getElementById("drawer").classList.toggle("on", open);
    document.getElementById("scrim").classList.toggle("on", open);
  }

  document.addEventListener("click", function(e){
    var t = e.target.closest("[data-add],[data-plus],[data-minus],[data-rm],[data-cat],[data-deal],[data-popclose],[data-popcart],[data-popminus],[data-popplus]");
    if (!t) return;
    if (t.dataset.deal) add(t.dataset.deal);
    else if (t.dataset.add) add(t.dataset.add);
    else if (t.hasAttribute("data-popclose")) closePopup();
    else if (t.hasAttribute("data-popcart")){ closePopup(); drawer(true); }
    else if (t.dataset.popminus || t.dataset.popplus){
      var pid = t.dataset.popminus || t.dataset.popplus;
      setQty(pid, t.dataset.popplus ? 1 : -1);
      var pp = C.find(function(x){ return x.id === pid; });
      if (pp && cart.some(function(l){ return l.id === pid; })) addedPopup(pp); else closePopup();
    }
    else if (t.dataset.plus) setQty(t.dataset.plus, 1);
    else if (t.dataset.minus) setQty(t.dataset.minus, -1);
    else if (t.dataset.rm) removeLine(t.dataset.rm);
    else if (t.dataset.cat){
      state.cat = t.dataset.cat;
      document.querySelectorAll("[data-cat]").forEach(function(b){
        b.classList.toggle("on", b.dataset.cat === state.cat);
      });
      render();
    }
  });

  document.addEventListener("DOMContentLoaded", function(){
    // brands and conditions come from the catalogue, never a hardcoded list
    var brands = Array.from(new Set(C.map(function(p){ return p.brand; }))).sort();
    var conds  = Array.from(new Set(C.map(function(p){ return p.condition; }))).sort();
    var bBox = document.getElementById("brands");
    brands.forEach(function(b){
      var l = document.createElement("label");
      l.innerHTML = '<input type="checkbox" value="' + b + '"> ' + b;
      l.querySelector("input").addEventListener("change", function(e){
        e.target.checked ? state.brands.add(b) : state.brands.delete(b);
        render();
      });
      bBox.appendChild(l);
    });
    var cBox = document.getElementById("conds");
    conds.forEach(function(c){
      var l = document.createElement("label");
      l.innerHTML = '<input type="checkbox" value="' + c + '"> ' + c;
      l.querySelector("input").addEventListener("change", function(e){
        e.target.checked ? state.cond.add(c) : state.cond.delete(c);
        render();
      });
      cBox.appendChild(l);
    });
    document.querySelectorAll("[data-max]").forEach(function(b){
      b.addEventListener("click", function(){
        state.max = Number(b.dataset.max);
        document.querySelectorAll("[data-max]").forEach(function(x){ x.classList.remove("on"); });
        b.classList.add("on");
        render();
      });
    });
    document.getElementById("sort").addEventListener("change", function(e){
      state.sort = e.target.value; render();
    });
    document.getElementById("q").addEventListener("input", function(e){
      state.q = e.target.value; render();
    });
    document.getElementById("searchForm").addEventListener("submit", function(e){
      e.preventDefault(); state.q = document.getElementById("q").value; render();
    });
    document.getElementById("openCart").addEventListener("click", function(){ drawer(true); });

    var allOffers = document.getElementById("allOffers");
    if (allOffers) allOffers.addEventListener("click", function(){
      state.cat = "Deals";
      document.querySelectorAll("[data-cat]").forEach(function(b){
        b.classList.toggle("on", b.dataset.cat === "Deals");
      });
      render();
      document.getElementById("grid").scrollIntoView({behavior:"smooth", block:"start"});
    });
    document.getElementById("closeCart").addEventListener("click", function(){ drawer(false); });
    document.getElementById("scrim").addEventListener("click", function(){ drawer(false); });
    document.getElementById("popScrim").addEventListener("click", closePopup);
    document.addEventListener("keydown", function(e){ if (e.key === "Escape"){ closePopup(); drawer(false); } });
    document.getElementById("checkout").addEventListener("click", order);
    document.getElementById("modal").addEventListener("click", function(e){
      if (e.target.id === "modal") e.target.classList.remove("on");
    });
    paintCartCount(); renderCart(); renderOffers(); renderBundles(); render();

    if (!sessionStorage.getItem("derycode-greeted") && !cart.length){
      setTimeout(function(){ entryPopup(); sessionStorage.setItem("derycode-greeted", "1"); }, 1400);
    }
  });
})();
