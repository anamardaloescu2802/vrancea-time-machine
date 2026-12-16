export function mountTabs(onChange) {
  const views = [...document.querySelectorAll("#side-panel > [data-view]")];
  const tabs = [...document.querySelectorAll('.topbar a[href^="#"]')];

  function apply() {
    const wanted = location.hash.slice(1);
    const current = (views.find((v) => v.dataset.view === wanted) ?? views[0]).dataset.view;
    views.forEach((v) => { v.hidden = v.dataset.view !== current; });
    tabs.forEach((tab) => {
      const active = tab.hash === `#${current}`;
      tab.classList.toggle("active", active);
      if (active) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    onChange(current);
  }

  window.addEventListener("hashchange", apply);
  apply();
}
