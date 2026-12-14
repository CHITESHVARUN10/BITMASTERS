// Each product has a bookmarkable address. History and Escape both return to the shelf.
// All artwork and copy passed here are local product definitions.
function collection(items, choose) {
  const shelf = document.querySelector('.shop-shelf')
  const panel = document.querySelector('.shop-product')
  const title = document.title
  const link = (item) => '#piece-' + item.slug
  const price = (item) => '₹' + item.price.toLocaleString('en-IN') + ' ' + item.unit
  shelf.innerHTML = items
    .map(
      (item) => `<a href="${link(item)}">
    <div class="shop-art">${item.art}</div>
    <strong>${item.name}</strong><span>${price(item)} <i aria-hidden="true">↗</i></span></a>`,
    )
    .join('')
  // Use distinct paint IDs for the enlarged inline SVG.
  const detailArt = (item) =>
    item.art.replaceAll('id="', 'id="detail-').replaceAll('url(#', 'url(#detail-')
  let current
  const back = () => {
    history.replaceState(null, '', '#collection')
    panel.close()
    document.title = title
    shelf.querySelector('a[href="' + link(current) + '"]').focus({ preventScroll: true })
    shelf.scrollIntoView({ block: 'center' })
  }
  function show() {
    const index = items.findIndex((item) => link(item) === location.hash)
    if (index === -1) {
      if (panel.open) panel.close()
      document.title = title
      return
    }
    current = items[index]
    document.title = current.name + ' · ' + title
    const next = items[(index + 1) % items.length]
    panel.innerHTML = `<div class="shop-page">
      <nav><button type="button">← Collection</button><a href="${link(next)}">Next · ${next.name} →</a></nav>
      <div class="shop-art">${detailArt(current)}</div>
      <div class="shop-story"><h2 id="product-title">${current.name}</h2><strong>${price(current)}</strong>
      <p>${current.description}</p><p>${current.detail}</p>
      <button type="button" class="shop-use">${current.action}</button>
      <small>Catalog demo · No purchase or booking</small></div></div>`
    panel.querySelector('nav button').onclick = back
    panel.querySelector('.shop-use').onclick = () => {
      panel.close()
      document.title = title
      history.replaceState(null, '', current.target)
      choose(current)
      const target = document.querySelector(current.target)
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
    panel.querySelector('nav button').focus({ preventScroll: true })
  }
  panel.oncancel = (e) => {
    e.preventDefault()
    back()
  }
  window.addEventListener('hashchange', show)
  show()
}
