(() => {
  'use strict';
  const compact = new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 1 });
  const postSelector = 'article[data-testid="tweet"]';
  const svgNS = 'http://www.w3.org/2000/svg';

  function readViews(post, id) {
    const key = Object.keys(post).find(name => name.startsWith('__reactFiber$'));
    let waiting = false;
    for (let fiber = post[key]; fiber; fiber = fiber.return) {
      for (const branch of [fiber, fiber.alternate]) {
        const tweet = branch?.memoizedProps?.tweet;
        const original = tweet?.retweeted_status ?? tweet;
        if (original?.id_str !== id) continue;
        const views = original.views;
        if (views?.state === 'Disabled') return;
        const count = views?.count;
        if (/^\d+$/.test(count) && Number.isSafeInteger(Number(count))) return Number(count);
        if (views?.state === 'Enabled') waiting = true;
      }
    }
    return waiting ? null : undefined;
  }

  function createBadge(id) {
    const badge = document.createElement('div');
    badge.dataset.xvr = id;
    const link = document.createElement('a');
    link.href = '/i/status/' + id + '/analytics';
    link.addEventListener('click', event => event.stopPropagation());
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M4.5 11V22M9.5 2V22M14.5 14V22M19.5 8V22');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    svg.append(path);
    link.append(svg, document.createElement('span'));
    badge.append(link);
    return badge;
  }

  function render(post) {
    const time = post.querySelector('a time')?.closest('a');
    const id = time?.pathname.match(/\/status\/(\d+)\/?$/)?.[1];
    const like = post.querySelector('[data-testid="like"],[data-testid="unlike"]');
    const row = like?.closest('[role="group"]');
    let badge = post.querySelector('[data-xvr]');
    if (!id || !row || location.pathname.replace(/\/$/, '').endsWith('/status/' + id)) {
      return badge?.remove();
    }
    const native = Array.from(post.querySelectorAll('a[href*="/analytics"]'))
      .some(a => !a.closest('[data-xvr]') && a.pathname.endsWith('/status/' + id + '/analytics'));
    const count = native ? undefined : readViews(post, id);
    if (count === undefined) return badge?.remove();
    if (badge?.dataset.xvr !== id) {
      badge?.remove();
      badge = createBadge(id);
    }
    const link = badge.firstElementChild;
    const label = count === null ? '浏览量暂未公布' : count.toLocaleString('zh-CN') + ' 次浏览';
    if (link.title !== label) {
      link.title = label;
      link.setAttribute('aria-label', label + '，查看帖子分析');
      link.lastElementChild.textContent = count === null ? '' : compact.format(count);
      link.lastElementChild.hidden = count === null;
    }
    badge.style.color = getComputedStyle(time).color;
    let cell = like;
    while (cell.parentElement !== row) cell = cell.parentElement;
    if (cell.nextElementSibling !== badge) cell.after(badge);
    return count === null;
  }

  const waiting = new Set();
  let retry;
  function retryWaiting() {
    retry = undefined;
    if (document.hidden) return;
    for (const post of waiting) {
      if (!post.isConnected || !render(post)) waiting.delete(post);
    }
    scheduleRetry();
  }

  function scheduleRetry() {
    if (!retry && waiting.size && !document.hidden) retry = setTimeout(retryWaiting, 5000);
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      waiting.clear();
      for (const post of document.querySelectorAll(postSelector)) {
        if (render(post)) waiting.add(post);
      }
      scheduleRetry();
    });
  }
  new MutationObserver(schedule).observe(document, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['href', 'data-testid']
  });
  window.addEventListener('popstate', schedule);
  document.addEventListener('visibilitychange', schedule);
  schedule();
})();
