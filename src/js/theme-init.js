(function () {
  try {
    var stored = localStorage.getItem("portfolio-theme");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    // Default to dark theme unless user explicitly chose light
    var isDark = stored ? stored === "dark" : prefersDark || stored === null;
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (_) {
    document.documentElement.classList.add("dark");
  }
})();
