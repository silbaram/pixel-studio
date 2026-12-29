// Keep shared view, seed, input history, frame and fragment on old research URLs.
location.replace(document.querySelector('a').href + location.search + location.hash);
