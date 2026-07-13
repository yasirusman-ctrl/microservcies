export function validateEmail(email) {
  if (!email?.trim()) return 'Email is required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Invalid email format'
  return ''
}

export function validateName(name) {
  if (!name?.trim()) return 'Name is required'
  if (name.trim().length < 2) return 'Name must be at least 2 characters'
  if (name.trim().length > 100) return 'Name must be under 100 characters'
  return ''
}

export function validatePassword(password) {
  if (!password) return ''
  if (password.length < 6) return 'Password must be at least 6 characters'
  return ''
}

export function validateUserForm(values) {
  const errors = {}
  const nameErr = validateName(values.name)
  if (nameErr) errors.name = nameErr
  const emailErr = validateEmail(values.email)
  if (emailErr) errors.email = emailErr
  const passErr = validatePassword(values.password)
  if (passErr) errors.password = passErr
  return errors
}

export function validateEmailList(text) {
  const emails = text.split('\n').map(l => l.trim()).filter(Boolean)
  const errors = []
  const valid = []
  emails.forEach((email, i) => {
    const err = validateEmail(email)
    if (err) errors.push({ line: i + 1, email, error: err })
    else valid.push(email)
  })
  return { valid, errors }
}
