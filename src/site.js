const steps = [...document.querySelectorAll('.steps details')]
const screens = document.querySelectorAll('.phone img')
function activate(index) {
  // Start the selected image immediately, even when the phone is still below the fold.
  screens[index].loading = 'eager'
  screens.forEach((screen, i) => (screen.hidden = i !== index))
  steps.forEach((step, i) => (step.open = i === index))
}
steps.forEach((step, index) => {
  const label = step.querySelector('summary')
  label.addEventListener('click', (event) => {
    event.preventDefault()
    activate(index)
  })
  label.addEventListener('keydown', (event) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const i =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? steps.length - 1
          : (index + (event.key === 'ArrowUp' ? -1 : 1) + steps.length) % steps.length
    activate(i)
    steps[i].querySelector('summary').focus()
  })
})
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('seen')
        observer.unobserve(entry.target)
      })
    },
    { threshold: 0.12 },
  )
  document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el))
}
