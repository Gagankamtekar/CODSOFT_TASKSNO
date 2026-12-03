export const LISTS_KEY = 'todo-lists'
export const DEFAULT_LISTS = ['Work', 'Personal', 'Study']
export const PROTECTED_LIST = 'Personal' // can't be deleted; tasks fall back to it
export const LIST_NAME_MAX = 20

// Loads saved lists, or the defaults if nothing valid is saved
export function loadLists() {
  try {
    const data = JSON.parse(localStorage.getItem(LISTS_KEY))
    if (!Array.isArray(data)) return DEFAULT_LISTS
    const clean = data
      .filter(name => typeof name === 'string' && name.trim())
      .map(name => name.trim())
    const unique = [...new Set(clean)]
    return unique.length ? unique : DEFAULT_LISTS
  } catch {
    return DEFAULT_LISTS
  }
}

// Returns an error message, or '' if the name is valid
export function validateListName(name, existing) {
  const n = name.trim()
  if (!n) return 'Please enter a list name.'
  if (n.length > LIST_NAME_MAX) return `List name must be ${LIST_NAME_MAX} characters or fewer.`
  if (n.toLowerCase() === 'all') return 'That name is reserved.'
  if (existing.some(e => e.toLowerCase() === n.toLowerCase())) {
    return 'A list with this name already exists.'
  }
  return ''
}