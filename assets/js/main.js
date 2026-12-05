(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var body = document.body;

  /* ---------- reading progress + back to top ---------- */
  var bar = $(".progress");
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  var topBtn = $(".to-top");
  if (topBtn) topBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* ---------- mobile sidebar drawer ---------- */
  var toggle = $(".sidebar-toggle");
  var sidebar = $("#sidebar");
  function setNav(open) {
    body.classList.toggle("nav-open", open);
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (toggle && sidebar) {
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      setNav(!body.classList.contains("nav-open"));
    });
    document.addEventListener("click", function (e) {
      if (!body.classList.contains("nav-open")) return;
      if (sidebar.contains(e.target) || toggle.contains(e.target)) return;
      setNav(false);
    });
    // Close the drawer after choosing a page on mobile.
    sidebar.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) setNav(false);
    });
  }

  /* ---------- search ---------- */
  var box = $("#search");
  var input = $("#search-input");
  var results = $("#search-results");
  var hint = $("#search-hint");
  var index = null, loading = null, activeIdx = -1, shown = [];

  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    loading = fetch(box.getAttribute("data-index"))
      .then(function (r) { return r.json(); })
      .then(function (j) { index = j; return j; })
      .catch(function () { index = []; return index; });
    return loading;
  }

  function openSearch() {
    if (!box) return;
    box.hidden = false;
    body.style.overflow = "hidden";
    input.value = "";
    render("");
    loadIndex();
    input.focus();
  }
  function closeSearch() {
    if (!box || box.hidden) return;
    box.hidden = true;
    body.style.overflow = "";
  }

  function score(item, terms) {
    var t = (item.title || "").toLowerCase();
    var s = (item.section || "").toLowerCase();
    var x = (item.text || "").toLowerCase();
    var total = 0;
    for (var i = 0; i < terms.length; i++) {
      var q = terms[i];
      var inTitle = t.indexOf(q) !== -1;
      var inSec = s.indexOf(q) !== -1;
      var inText = x.indexOf(q) !== -1;
      if (!inTitle && !inSec && !inText) return -1;
      total += inTitle ? 6 : 0;
      total += inSec ? 2 : 0;
      total += inText ? 1 : 0;
    }
    if (t.indexOf(terms.join(" ")) !== -1) total += 10;
    return total;
  }

  function snippet(text, q) {
    if (!text) return "";
    var i = q ? text.toLowerCase().indexOf(q.split(/\s+/)[0]) : -1;
    var start = i > 60 ? i - 60 : 0;
    var out = text.substr(start, 160);
    return (start > 0 ? "..." : "") + out + (text.length > start + 160 ? "..." : "");
  }

  function render(query) {
    results.innerHTML = "";
    activeIdx = -1;
    var q = (query || "").trim().toLowerCase();
    var terms = q ? q.split(/\s+/) : [];
    if (!index) { hint.textContent = "Loading index..."; return; }
    if (!terms.length) {
      shown = index.slice(0, 0);
      hint.innerHTML = 'Type to search methodology and writeups. <kbd>&uarr;</kbd><kbd>&darr;</kbd> to move, <kbd>Enter</kbd> to open.';
      return;
    }
    var scored = [];
    index.forEach(function (item) {
      var sc = score(item, terms);
      if (sc >= 0) scored.push({ item: item, sc: sc });
    });
    scored.sort(function (a, b) { return b.sc - a.sc; });
    shown = scored.slice(0, 25).map(function (r) { return r.item; });
    if (!shown.length) {
      var li = document.createElement("li");
      li.className = "sr-none";
      li.style.cssText = "padding:14px 12px;font-family:var(--mono);font-size:13px;color:var(--muted)";
      li.textContent = "No matches for \u201c" + query + "\u201d";
      results.appendChild(li);
      hint.textContent = "Try fewer words or a tool name.";
      return;
    }
    shown.forEach(function (item, i) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = item.url;
      a.setAttribute("role", "option");
      a.dataset.i = i;
      var sec = document.createElement("span"); sec.className = "sr-sec"; sec.textContent = item.section || "";
      var tt = document.createElement("span"); tt.className = "sr-title"; tt.textContent = item.title || "";
      var sn = document.createElement("span"); sn.className = "sr-snip"; sn.textContent = snippet(item.text, q);
      a.appendChild(sec); a.appendChild(tt); a.appendChild(sn);
      li.appendChild(a);
      results.appendChild(li);
    });
    hint.innerHTML = shown.length + " result" + (shown.length === 1 ? "" : "s") + ' <span style="margin-left:8px">&uarr;&darr; move, Enter open</span>';
    moveSel(0);
  }

  function links() { return $$("#search-results a"); }
  function moveSel(n) {
    var ls = links();
    if (!ls.length) return;
    activeIdx = (n + ls.length) % ls.length;
    ls.forEach(function (a, i) { a.classList.toggle("sel", i === activeIdx); });
    ls[activeIdx].scrollIntoView({ block: "nearest" });
  }

  if (box && input) {
    input.addEventListener("input", function () {
      loadIndex().then(function () { render(input.value); });
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); moveSel(activeIdx + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); moveSel(activeIdx - 1); }
      else if (e.key === "Enter") {
        var ls = links();
        if (ls[activeIdx]) { e.preventDefault(); window.location.href = ls[activeIdx].href; }
      }
    });
    box.addEventListener("click", function (e) {
      if (e.target.hasAttribute && e.target.hasAttribute("data-search-close")) closeSearch();
    });
  }
  $$("[data-search-open]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.stopPropagation(); openSearch(); });
  });
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
    if (e.key === "Escape") { closeSearch(); setNav(false); return; }
    if (box && box.hidden && !typing && e.key === "/") { e.preventDefault(); openSearch(); }
    if (box && box.hidden && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
  });

  /* ---------- article enhancements ---------- */
  var content = $("#content");
  if (content) {
    // wrap tables so wide ones scroll instead of breaking the layout
    $$("table", content).forEach(function (t) {
      if (t.parentNode && t.parentNode.classList && t.parentNode.classList.contains("table-wrap")) return;
      var w = document.createElement("div");
      w.className = "table-wrap";
      t.parentNode.insertBefore(w, t);
      w.appendChild(t);
    });

    // anchor links on headings
    $$("h2[id], h3[id]", content).forEach(function (h) {
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.className = "heading-anchor";
      a.setAttribute("aria-label", "Link to this section");
      a.textContent = "#";
      a.style.cssText = "margin-left:.45em;font-family:var(--mono);font-size:.7em;font-weight:500;color:var(--line);text-decoration:none;opacity:0;transition:opacity .15s";
      h.appendChild(a);
      h.addEventListener("mouseenter", function () { a.style.opacity = "1"; });
      h.addEventListener("mouseleave", function () { a.style.opacity = "0"; });
    });

    // table of contents + scroll-spy
    var tocNav = $("#toc");
    var heads = $$("h2[id], h3[id]", content);
    if (tocNav && heads.length) {
      var tocLinks = heads.map(function (h) {
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent : h.textContent;
        if (h.tagName === "H3") a.className = "l3";
        tocNav.appendChild(a);
        return a;
      });
      if ("IntersectionObserver" in window) {
        var current = null;
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              var i = heads.indexOf(e.target);
              if (current !== null) tocLinks[current].classList.remove("on");
              tocLinks[i].classList.add("on");
              current = i;
            }
          });
        }, { rootMargin: "-80px 0px -70% 0px" });
        heads.forEach(function (h) { io.observe(h); });
      }
    } else if (tocNav) {
      var aside = tocNav.closest(".rail");
      if (aside) aside.style.display = "none";
    }

    // code blocks: header bar + copy button
    $$("div.highlighter-rouge", content).forEach(function (block) {
      var m = /language-([\w+#-]+)/.exec(block.className);
      var lang = m ? m[1] : "text";
      if (lang === "plaintext") lang = "text";

      var head = document.createElement("div");
      head.className = "code-head";
      head.innerHTML = '<span class="lang"><span class="dots"><i></i><i></i><i></i></span>' + lang + "</span>";

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "Copy";
      btn.addEventListener("click", function () {
        var src = $(".rouge-code", block) || $("code", block);
        var text = src ? src.innerText.replace(/\n$/, "") : "";
        var done = function () {
          btn.textContent = "Copied";
          btn.classList.add("done");
          setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("done"); }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {});
        } else {
          var ta = document.createElement("textarea");
          ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); done(); } catch (err) {}
          document.body.removeChild(ta);
        }
      });
      head.appendChild(btn);
      block.insertBefore(head, block.firstChild);
    });
  }
})();
