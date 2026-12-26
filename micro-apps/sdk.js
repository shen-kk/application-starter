;(() => {
  const id = location.pathname.split('/').at(-2)
  const key = 'kit.local.' + id + '.draft.v1'
  function theme({ dark, accent, large }) {
    const root = document.documentElement
    root.dataset.dark = String(dark === true)
    root.style.fontSize = large ? '19px' : '16px'
    if (/^#[a-f0-9]{6}$/i.test(accent)) root.style.setProperty('--accent', accent)
  }
  const init = new URLSearchParams(location.search)
  theme({
    dark: init.get('dark') === '1',
    large: init.get('large') === '1',
    accent: init.get('accent'),
  })
  addEventListener('message', (e) => {
    if (e.source === parent && e.origin === location.origin && e.data?.type === 'kit.theme')
      theme(e.data)
  })
  window.localApp = Object.freeze({
    read: () => localStorage.getItem(key) ?? '',
    write: (value) => localStorage.setItem(key, value),
    ready: () => {
      if (parent !== window) parent.postMessage({ type: 'kit.ready', id }, location.origin)
    },
  })
})()
