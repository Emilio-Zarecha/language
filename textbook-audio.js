(function () {
  'use strict';

  // Any element with data-audio="<name>" and data-audio-group="<folder>" becomes
  // a clickable/keyboard-activatable button that plays
  // audio/<folder>/<name>-<voice>.mp3, where <voice> is 'male' or 'female',
  // toggled globally via the injected voice-toggle control and persisted in
  // localStorage so it carries over between pages and visits.
  //
  // .audio-drill elements (see setupDrill below) are a separate "guess the
  // sound" flashcard widget built on the same audio files and voice setting.

  var VOICE_KEY = 'lang-voice';
  var voice = localStorage.getItem(VOICE_KEY) === 'female' ? 'female' : 'male';
  var currentAudio = null;

  function stopCurrentAudio() {
    if (currentAudio) { currentAudio.pause(); currentAudio.currentTime = 0; }
    document.querySelectorAll('[data-audio].playing, .audio-drill-card.playing').forEach(function (e) {
      e.classList.remove('playing');
    });
  }

  function playFile(src, onEnded) {
    stopCurrentAudio();
    var audio = new Audio(src);
    currentAudio = audio;
    audio.addEventListener('ended', function () { onEnded && onEnded(true); });
    audio.addEventListener('error', function () { onEnded && onEnded(false); });
    audio.play().catch(function () { onEnded && onEnded(false); });
    return audio;
  }

  var style = document.createElement('style');
  style.textContent = [
    '[data-audio] { cursor: pointer; position: relative; transition: transform .1s, border-color .15s; }',
    '[data-audio]:hover { border-color: var(--accent); }',
    '[data-audio]:active { transform: scale(0.96); }',
    '[data-audio].playing { border-color: var(--correct); }',
    '[data-audio] .audio-badge {',
    '  position: absolute; top: 4px; right: 6px; font-size: 0.7rem; opacity: 0.55;',
    '}',
    '.voice-toggle-wrap {',
    '  display: flex; align-items: center; gap: 8px; margin-bottom: 20px;',
    '  font-size: 0.8rem; color: var(--muted);',
    '}',
    '.voice-toggle-btn {',
    '  background: var(--panel); border: 1px solid var(--border); color: var(--muted);',
    '  font-size: 0.78rem; padding: 5px 14px; border-radius: 20px; cursor: pointer;',
    '  transition: border-color .15s, color .15s;',
    '}',
    '.voice-toggle-btn:hover { border-color: var(--accent); color: var(--accent); }',
    '.voice-toggle-btn.active { border-color: var(--accent); color: var(--accent); font-weight: 600; }',
    '.audio-drill-card {',
    '  cursor: pointer; user-select: none; text-align: center;',
    '  font-size: 3.2rem; line-height: 1; padding: 32px; margin: 12px 0;',
    '  background: var(--surface); border: 2px solid var(--border); border-radius: 10px;',
    '  transition: border-color .15s, transform .1s;',
    '}',
    '.audio-drill-card:hover { border-color: var(--accent); }',
    '.audio-drill-card:active { transform: scale(0.98); }',
    '.audio-drill-card.playing { border-color: var(--correct); }',
    '.audio-drill-card.idle { color: var(--muted); font-size: 1.5rem; cursor: default; }',
    '.audio-drill-controls { display: flex; justify-content: center; }',
    '.audio-drill-btn {',
    '  background: var(--panel); border: 1px solid var(--border); color: var(--text);',
    '  font-size: 0.85rem; padding: 8px 20px; border-radius: 6px; cursor: pointer;',
    '  transition: border-color .15s, color .15s;',
    '}',
    '.audio-drill-btn:hover { border-color: var(--accent); color: var(--accent); }',
  ].join('\n');
  document.head.appendChild(style);

  function audioSrc(name, group) {
    return 'audio/' + (group ? group + '/' : '') + name + '-' + voice + '.mp3';
  }

  function playAudio(el) {
    var name  = el.getAttribute('data-audio');
    var group = el.getAttribute('data-audio-group') || '';
    if (!name) return;
    el.classList.add('playing');
    playFile(audioSrc(name, group), function () { el.classList.remove('playing'); });
  }

  function setupCard(el) {
    if (el.dataset.audioBound) return;
    el.dataset.audioBound = '1';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    var name = el.getAttribute('data-audio');
    el.setAttribute('aria-label', 'Play pronunciation of ' + name);

    var badge = document.createElement('span');
    badge.className = 'audio-badge';
    badge.textContent = '🔊';
    badge.setAttribute('aria-hidden', 'true');
    el.appendChild(badge);

    el.addEventListener('click', function () { playAudio(el); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playAudio(el); }
    });
  }

  // .audio-drill: a "guess the sound" flashcard widget. Markup:
  //   <div class="audio-drill" data-audio-group="vowels"
  //        data-audio-pool="a:ㅏ,ya:ㅑ,...">
  //     <div class="audio-drill-card"></div>
  //     <div class="audio-drill-controls">
  //       <button class="audio-drill-start">...</button>
  //       <button class="audio-drill-stop" style="display:none">...</button>
  //     </div>
  //   </div>
  // Shows one random pool item's DISPLAY glyph (no romanization) at a time;
  // clicking/Enter/Space plays that item's AUDIO CODE's file. 2s after the
  // audio ends, a new (never-repeating) item is shown — the learner must
  // click again to hear it, nothing auto-plays.
  function setupDrill(drill) {
    if (drill.dataset.drillBound) return;
    drill.dataset.drillBound = '1';

    var pool = drill.getAttribute('data-audio-pool').split(',').map(function (pair) {
      var parts = pair.split(':');
      return { code: parts[0], display: parts[1] };
    });
    var group    = drill.getAttribute('data-audio-group') || '';
    var card     = drill.querySelector('.audio-drill-card');
    var startBtn = drill.querySelector('.audio-drill-start');
    var stopBtn  = drill.querySelector('.audio-drill-stop');
    var running  = false;
    var advanceTimer = null;
    var lastCode = null;

    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.classList.add('idle');
    card.textContent = 'Press Start, then click the vowel that appears';

    function pickNext() {
      var choices = pool.length > 1 ? pool.filter(function (p) { return p.code !== lastCode; }) : pool;
      var item = choices[Math.floor(Math.random() * choices.length)];
      lastCode = item.code;
      return item;
    }

    function showItem(item) {
      card.classList.remove('idle');
      card.textContent = item.display;
      card.dataset.code = item.code;
      card.setAttribute('aria-label', 'Click to hear this vowel');
    }

    function playCurrent() {
      if (!running || !card.dataset.code) return;
      if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
      card.classList.add('playing');
      playFile(audioSrc(card.dataset.code, group), function () {
        card.classList.remove('playing');
        if (running) {
          advanceTimer = setTimeout(function () { showItem(pickNext()); }, 2000);
        }
      });
    }

    function stopDrill() {
      running = false;
      if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
      stopCurrentAudio();
      startBtn.style.display = '';
      stopBtn.style.display  = 'none';
      card.classList.add('idle');
      card.textContent = 'Press Start, then click the vowel that appears';
      delete card.dataset.code;
    }

    card.addEventListener('click', playCurrent);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playCurrent(); }
    });

    startBtn.addEventListener('click', function () {
      running = true;
      startBtn.style.display = 'none';
      stopBtn.style.display  = '';
      showItem(pickNext());
    });
    stopBtn.addEventListener('click', stopDrill);
  }

  function applyVoiceUI(wrap) {
    var maleBtn   = wrap.querySelector('[data-voice="male"]');
    var femaleBtn = wrap.querySelector('[data-voice="female"]');
    maleBtn.classList.toggle('active', voice === 'male');
    femaleBtn.classList.toggle('active', voice === 'female');
  }

  function injectVoiceToggle() {
    var anchor = document.querySelector('[data-audio]');
    if (!anchor) return;
    var container = anchor.closest('.formula') || anchor.parentElement;

    var wrap = document.createElement('div');
    wrap.className = 'voice-toggle-wrap';
    wrap.innerHTML =
      '<span>Voice:</span>' +
      '<button type="button" class="voice-toggle-btn" data-voice="male">♂ Male</button>' +
      '<button type="button" class="voice-toggle-btn" data-voice="female">♀ Female</button>';

    container.parentNode.insertBefore(wrap, container);

    wrap.querySelectorAll('.voice-toggle-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        voice = btn.getAttribute('data-voice');
        localStorage.setItem(VOICE_KEY, voice);
        document.querySelectorAll('.voice-toggle-wrap').forEach(applyVoiceUI);
      });
    });

    applyVoiceUI(wrap);
  }

  function init() {
    document.querySelectorAll('[data-audio]').forEach(setupCard);
    document.querySelectorAll('.audio-drill').forEach(setupDrill);
    injectVoiceToggle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
