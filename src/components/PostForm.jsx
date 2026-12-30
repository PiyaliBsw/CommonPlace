import { useState } from 'react'
import styles from './PostForm.module.css'
import { Notice } from './Notice'

export function PostForm({ initialValues = { title: '', content: '', tags: [] }, submitLabel, onSubmit, error, isLoading }) {
  const [title, setTitle] = useState(initialValues.title)
  const [content, setContent] = useState(initialValues.content)
  const [tagsText, setTagsText] = useState((initialValues.tags ?? []).join(', '))
  const [validation, setValidation] = useState({})

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (title.trim().length < 3) nextErrors.title = 'Use at least 3 characters for your title.'
    if (title.trim().length > 120) nextErrors.title = 'Keep your title under 120 characters.'
    if (content.trim().length < 10) nextErrors.content = 'Your story needs at least 10 characters.'
    if (content.trim().length > 20000) nextErrors.content = 'Keep your story under 20,000 characters.'
    const tags = tagsText.split(',').map((tag) => tag.trim()).filter(Boolean)
    if (tags.length > 10 || tags.some((tag) => tag.length > 32)) {
      nextErrors.tags = 'Use up to 10 tags, each no longer than 32 characters.'
    }
    setValidation(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      await onSubmit({ title: title.trim(), content: content.trim(), tags })
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Notice>{error}</Notice>
      <div className={styles.field}>
        <label htmlFor="post-title">Story title</label>
        <input id="post-title" name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} aria-invalid={Boolean(validation.title)} aria-describedby={validation.title ? 'title-error' : 'title-hint'} />
        <span id={validation.title ? 'title-error' : 'title-hint'} className={validation.title ? styles.validation : styles.hint}>
          {validation.title || `${title.length}/120 characters`}
        </span>
      </div>
      <div className={styles.field}>
        <label htmlFor="post-tags">Tags</label>
        <input id="post-tags" name="tags" value={tagsText} onChange={(event) => setTagsText(event.target.value)} aria-invalid={Boolean(validation.tags)} aria-describedby={validation.tags ? 'tags-error' : 'tags-hint'} />
        <span id={validation.tags ? 'tags-error' : 'tags-hint'} className={validation.tags ? styles.validation : styles.hint}>
          {validation.tags || 'Separate up to 10 tags with commas.'}
        </span>
      </div>
      <div className={styles.field}>
        <label htmlFor="post-content">Your story</label>
        <textarea id="post-content" name="content" rows="12" value={content} onChange={(event) => setContent(event.target.value)} maxLength={20000} aria-invalid={Boolean(validation.content)} aria-describedby={validation.content ? 'content-error' : 'content-hint'} />
        <span id={validation.content ? 'content-error' : 'content-hint'} className={validation.content ? styles.validation : styles.hint}>
          {validation.content || 'Take your time. A good story can start anywhere.'}
        </span>
      </div>
      <button className={styles.submit} type="submit" disabled={isLoading}>{isLoading ? 'Saving…' : submitLabel} <span aria-hidden="true">↗</span></button>
    </form>
  )
}
