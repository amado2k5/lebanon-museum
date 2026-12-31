const root = document.documentElement
const control = document.querySelector('#tone')
const device = matchMedia('(prefers-color-scheme: dark)')
const current = () => root.dataset.theme ?? (device.matches ? 'dark' : 'light')
function label() {
  control.textContent = current() === 'dark' ? 'Use Paper' : 'Use Ink'
}
control.addEventListener('click', () => {
  root.dataset.theme = current() === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem('theme', root.dataset.theme)
  } catch {
    // The page still follows the selection if storage is unavailable.
  }
  label()
})
device.addEventListener('change', label)
label()
