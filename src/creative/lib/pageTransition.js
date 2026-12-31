// tiny bridge: the <PageTransition> overlay registers its runner here,
// and the router asks it to cover the screen, swap the page, then reveal.
let runner = null;
export const registerTransition = (fn) => { runner = fn; return () => { if (runner === fn) runner = null; }; };
export const runTransition = (swap) => (runner ? runner(swap) : Promise.resolve(swap()));

// router hook-up: App registers how to go to a URL inside the site (no page reload)
let go = null;
export const registerNavigate = (fn) => { go = fn; return () => { if (go === fn) go = null; }; };
export const navigate = (href) => { if (go) go(href); else window.location.href = href; };
