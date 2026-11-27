(function () {
  var pl = document.getElementById('preloader');
  try {
    if (sessionStorage.getItem('cc-pl-seen') === '1') {
      if (pl) pl.remove();
      document.body.classList.remove('is-loading', 'hero-hold');
      return;
    }
    sessionStorage.setItem('cc-pl-seen', '1');
  } catch (e) {}

  var f = pl && pl.querySelector('.pl-film');
  if (!f) return;
  f.playbackRate = 1;
  var show = function () {
    f.dataset.playing = '1';
    pl.classList.add('film-on');
  };
  f.addEventListener('playing', show, { once: true });
  f.addEventListener('error', function () {
    f.dataset.err = '1';
  }, { once: true });
  var p = f.play();
  if (p && p.catch) p.catch(function () {});
})();
