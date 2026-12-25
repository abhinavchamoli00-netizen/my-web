/* =========================================================
   NEXUS — Global Script
   Comments, Feedback, Search, Posts Toggle, Bookmark
   ========================================================= */

(function () {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  /* =========================================================
     COMMENTS
     ========================================================= */
  const commentName = document.getElementById('commentName');
  const commentMessage = document.getElementById('commentMessage');
  const commentSubmit = document.getElementById('commentSubmit');
  const commentStatus = document.getElementById('commentStatus');
  const commentsList = document.getElementById('commentsList');

  function renderComments(comments) {
    if (!commentsList) return;

    if (!comments || !comments.length) {
      commentsList.innerHTML = '<p class="comments-empty">No reviews yet. Be the first!</p>';
      return;
    }

    commentsList.innerHTML = comments.map(c => {
      const initial = (c.name || 'A').trim().charAt(0).toUpperCase() || 'A';
      const name = esc(c.name || 'Anonymous');
      const message = esc(c.message || '');
      const time = formatTime(c.timestamp);

      let replyHtml = '';
      if (c.reply) {
        replyHtml = `
          <div class="comment-reply">
            <span class="comment-reply-label">Reply from Admin</span>
            <p class="comment-reply-text">${esc(c.reply)}</p>
          </div>
        `;
      }

      return `
        <div class="comment-card">
          <div class="comment-header">
            <span class="comment-avatar">${esc(initial)}</span>
            <div class="comment-meta">
              <span class="comment-name">${name}</span>
              <span class="comment-time">${esc(time)}</span>
            </div>
          </div>
          <p class="comment-text">${message}</p>
          ${replyHtml}
        </div>
      `;
    }).join('');
  }

  async function loadComments() {
    if (!commentsList) return;
    try {
      const res = await fetch('/api/comments');
      const data = await res.json();
      if (data.success) {
        renderComments(data.comments);
      } else {
        commentsList.innerHTML = '<p class="comments-empty">Could not load reviews.</p>';
      }
    } catch (e) {
      commentsList.innerHTML = '<p class="comments-empty">Network error loading reviews.</p>';
    }
  }

  if (commentSubmit) {
    commentSubmit.addEventListener('click', async () => {
      const name = (commentName && commentName.value || '').trim();
      const message = (commentMessage && commentMessage.value || '').trim();

      if (!message) {
        if (commentStatus) commentStatus.textContent = 'Please write a review first.';
        return;
      }

      commentSubmit.disabled = true;
      const originalText = commentSubmit.textContent;
      commentSubmit.textContent = 'Posting...';
      if (commentStatus) commentStatus.textContent = '';

      try {
        const res = await fetch('/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            message: message,
            page: location.pathname.split('/').pop() || 'index.html'
          })
        });
        const data = await res.json();

        if (res.ok && data.success) {
          if (commentStatus) commentStatus.textContent = '✅ Posted!';
          if (commentMessage) commentMessage.value = '';
          loadComments();
        } else {
          if (commentStatus) commentStatus.textContent = '❌ ' + (data.error || 'Failed to post');
        }
      } catch (e) {
        if (commentStatus) commentStatus.textContent = '❌ Network error';
      } finally {
        commentSubmit.disabled = false;
        commentSubmit.textContent = originalText;
      }
    });
  }

  if (commentsList) {
    loadComments();
  }

  /* =========================================================
     FEEDBACK
     ========================================================= */
  const feedbackForm = document.getElementById('feedbackForm');
  const feedbackStatus = document.getElementById('feedbackStatus');

  if (feedbackForm) {
    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('feedbackName');
      const msgEl = document.getElementById('feedbackMessage');
      const name = (nameEl && nameEl.value || '').trim();
      const message = (msgEl && msgEl.value || '').trim();
      if (!message) return;

      if (feedbackStatus) feedbackStatus.textContent = 'Sending...';

      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, message })
        });
        const data = await res.json();
        if (res.ok) {
          if (feedbackStatus) feedbackStatus.textContent = '✅ Feedback sent!';
          feedbackForm.reset();
        } else {
          if (feedbackStatus) feedbackStatus.textContent = '❌ ' + (data.error || 'Failed to send');
        }
      } catch (e) {
        if (feedbackStatus) feedbackStatus.textContent = '❌ Network error';
      }
    });
  }

  /* =========================================================
     UNIVERSAL SEARCH
     ========================================================= */
  const searchInput = document.getElementById('nexusSearchInput');
  const searchResults = document.getElementById('nexusSearchResults');

  const searchData = [
    { title: 'Movies', url: 'movies.html', cat: 'Movies' },
    { title: 'Games', url: 'games.html', cat: 'Games' },
    { title: 'Reading', url: 'reading.html', cat: 'Reading' },
    { title: 'Marvel', url: 'marvel.html', cat: 'Marvel' },
    { title: 'Inception', url: 'inception.html', cat: 'Movie' },
    { title: 'Interstellar', url: 'interstellar.html', cat: 'Movie' },
    { title: 'Fight Club', url: 'fightclub.html', cat: 'Movie' },
    { title: 'Forrest Gump', url: 'forrestgump.html', cat: 'Movie' },
    { title: 'The Matrix', url: 'matrix.html', cat: 'Movie' },
    { title: 'Shutter Island', url: 'shutterisland.html', cat: 'Movie' },
    { title: 'Tenet', url: 'tenet.html', cat: 'Movie' },
    { title: 'The Prestige', url: 'theprestige.html', cat: 'Movie' },
    { title: 'Memento', url: 'memento.html', cat: 'Movie' },
    { title: 'The Martian', url: 'martian.html', cat: 'Movie' },
    { title: 'Shawshank Redemption', url: 'shawshank.html', cat: 'Movie' },
    { title: 'Se7en', url: 'seven.html', cat: 'Movie' },
    { title: 'The Social Network', url: 'socialnetwork.html', cat: 'Movie' },
    { title: 'Apollo 13', url: 'apollo13.html', cat: 'Movie' },
    { title: 'Spider-Man 2', url: 'spiderman2.html', cat: 'Movie' },
    { title: 'Cast Away', url: 'castaway.html', cat: 'Movie' },
    { title: 'Gravity', url: 'gravity.html', cat: 'Movie' },
    { title: 'Looper', url: 'looper.html', cat: 'Movie' },
    { title: 'Meet Joe Black', url: 'meetjoeblack.html', cat: 'Movie' },
    { title: 'Number 23', url: 'number23.html', cat: 'Movie' },
    { title: 'Project Hail Mary', url: 'projecthailmary.html', cat: 'Movie' },
    { title: 'Perks of Being a Wallflower', url: 'perksofbeingawallflower.html', cat: 'Movie' },
    { title: 'Who Am I', url: 'whoami.html', cat: 'Movie' },
    { title: 'Event Horizon', url: 'eventhorizon.html', cat: 'Movie' },
    { title: 'The Exorcist', url: 'theexorcist.html', cat: 'Movie' },
    { title: 'Bring Her Back', url: 'bringherback.html', cat: 'Movie' },
    { title: 'When Evil Lurks', url: 'whenevillurks.html', cat: 'Movie' },
    { title: 'Insidious', url: 'insidious.html', cat: 'Movie' },
    { title: 'Iron Man', url: 'ironman.html', cat: 'Movie' },
    { title: 'Iron Man 2', url: 'ironman2.html', cat: 'Movie' },
    { title: 'Thor', url: 'thor.html', cat: 'Movie' },
    { title: 'RDR1', url: 'rdr1.html', cat: 'Game' },
    { title: 'Listening', url: 'listening.html', cat: 'Music' }
  ];

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchResults.innerHTML = '';
        return;
      }
      const matches = searchData.filter(item =>
        item.title.toLowerCase().includes(q) ||
        item.cat.toLowerCase().includes(q)
      );
      if (!matches.length) {
        searchResults.innerHTML = '<div class="search-no-results">No results found</div>';
        return;
      }
      searchResults.innerHTML = matches.map(m => `
        <a class="search-result-item" href="${m.url}">
          <div class="search-result-info">
            <p class="search-result-title">${esc(m.title)}</p>
            <span class="search-result-category">${esc(m.cat)}</span>
          </div>
        </a>
      `).join('');
    });
  }

  /* =========================================================
     POSTS TOGGLE
     ========================================================= */
  document.querySelectorAll('.posts-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      const content = btn.nextElementSibling;
      if (content && content.classList.contains('posts-content')) {
        content.classList.toggle('expanded');
      }
    });
  });

  /* =========================================================
     BOOKMARK / LIKE BUTTON (localStorage)
     ========================================================= */
  const pathKey = 'nexus_bookmark_' + location.pathname;
  const bookmarkBtns = document.querySelectorAll('.bookmark-btn');

  if (bookmarkBtns.length) {
    let saved = false;
    try { saved = localStorage.getItem(pathKey) === '1'; } catch (e) {}
    bookmarkBtns.forEach(btn => {
      if (saved) btn.classList.add('active');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isActive = btn.classList.toggle('active');
        try {
          if (isActive) localStorage.setItem(pathKey, '1');
          else localStorage.removeItem(pathKey);
        } catch (err) {}
      });
    });
  }
})();