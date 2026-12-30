import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useRequest } from '../hooks/useRequest'
import { api } from '../services/api'
import { EmptyState, Loading, Notice } from '../components/Notice'
import { PostCard } from '../components/PostCard'
import { formatDate } from '../utils/date'
import { PostForm } from '../components/PostForm'
import styles from './PostsPage.module.css'

export function DiscoverPage() {
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const { isLoading, error, run } = useRequest()

  const loadPage = useCallback(async () => {
    const data = await run(() => api.listPosts(page))
    if (data) setResult(data)
  }, [page, run])

  useEffect(() => { void Promise.resolve().then(loadPage) }, [loadPage])

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>A JOURNAL FOR THE IN-BETWEEN</p>
            <h1>Stories for a life<br /> <em>well noticed.</em></h1>
            <p className={styles.heroDescription}>A gathering place for little observations, long thoughts, and the good things we almost missed.</p>
            <a className={styles.heroLink} href="#stories">Wander through the journal <span aria-hidden="true">↓</span></a>
          </div>
          <div className={styles.heroArt} role="img" aria-label="Illustration of the sun setting over a quiet landscape">
            <span className={styles.sun} />
            <span className={styles.hillBack} />
            <span className={styles.hillFront} />
            <span className={styles.artLabel}>take the<br />long way</span>
          </div>
        </div>
      </section>
      <section className={styles.stories} id="stories">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>FRESH FROM THE JOURNAL</p>
            <h2>Recent stories</h2>
          </div>
          <span className={styles.headingNote}>Read slowly. Stay awhile.</span>
        </div>
        <Notice>{error}</Notice>
        {isLoading && !result ? <Loading label="Gathering stories" /> : null}
        {!isLoading && result?.posts.length === 0 && (
          <EmptyState title="A fresh page">There are no stories here yet. Be the first to share one.</EmptyState>
        )}
        {result?.posts.length > 0 && (
          <>
            <div className={styles.grid}>
              {result.posts.map((post, index) => <PostCard key={post.id} post={post} index={index} />)}
            </div>
            <div className={styles.pagination} aria-label="Post pages">
              <button type="button" disabled={page <= 1 || isLoading} onClick={() => setPage((current) => current - 1)}>← Newer</button>
              <span>Page {result.pagination.page} of {Math.max(result.pagination.pages, 1)}</span>
              <button type="button" disabled={page >= result.pagination.pages || isLoading} onClick={() => setPage((current) => current + 1)}>Older →</button>
            </div>
          </>
        )}
        {error && result && <button className={styles.retry} type="button" onClick={loadPage}>Try again</button>}
      </section>
      <section className={styles.invitation}>
        <p className={styles.eyebrow}>A LITTLE ROOM TO THINK</p>
        <h2>Have something on<br /><em>your mind?</em></h2>
        <p>Every good story starts with paying attention.</p>
        <Link to="/signup">Find your place here <span aria-hidden="true">↗</span></Link>
      </section>
    </>
  )
}

export function PostDetailsPage() {
  const { id } = useParams()
  const location = useLocation()
  const { user, isLoading: isAuthLoading } = useAuth()
  const [post, setPost] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [liked, setLiked] = useState(false)
  const [isLiking, setIsLiking] = useState(false)
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [likeError, setLikeError] = useState('')

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (!active) return null
        setIsLoading(true)
        setError('')
        setPost(null)
        setLiked(false)
        setShowLoginPrompt(false)
        setLikeError('')
        return api.getPost(id)
      })
      .then((result) => {
        if (result && active) {
          setPost(result.post)
          setLiked(result.liked)
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [id])

  async function handleLike() {
    if (isAuthLoading || isLiking || liked) return
    if (!user) {
      setShowLoginPrompt(true)
      return
    }

    setShowLoginPrompt(false)
    setLikeError('')
    setIsLiking(true)
    try {
      const result = await api.likePost(id)
      setPost((current) => current ? { ...current, likes: result.likes } : current)
      setLiked(result.liked)
    } catch (requestError) {
      if (requestError.status === 401) setShowLoginPrompt(true)
      else setLikeError(requestError.message)
    } finally {
      setIsLiking(false)
    }
  }

  if (isLoading) return <Loading label="Opening story" />
  if (error) return <section className={styles.messagePage}><Notice>{error}</Notice><Link to="/">Back to the journal</Link></section>
  return (
    <article className={styles.article}>
      <Link className={styles.backLink} to="/">← Back to stories</Link>
      <p className={styles.eyebrow}>FIELD NOTES <span>·</span> {formatDate(post.createdAt)}</p>
      <h1>{post.title}</h1>
      <div className={styles.articleMeta}>
        <span className={styles.articleStat}>{post.views} views</span>
        <button
          className={styles.likeButton}
          type="button"
          aria-label={liked ? `You liked ${post.title}` : `Like ${post.title}`}
          aria-pressed={liked}
          disabled={isAuthLoading || isLiking || liked}
          onClick={handleLike}
        >
          <svg className={`${styles.likeIcon} ${liked ? styles.likeIconFilled : ''}`} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <span>{isLiking ? 'Liking…' : liked ? 'Liked' : 'Like'}</span>
          <span aria-hidden="true">·</span>
          <span>{post.likes}</span>
        </button>
        {post.updatedAt !== post.createdAt && <span>Updated {formatDate(post.updatedAt)}</span>}
        {user?.id === post.authorId && <Link className={styles.articleEdit} to={`/posts/${post.id}/edit`}>Edit story</Link>}
      </div>
      {showLoginPrompt && (
        <p className={styles.likePrompt} role="status">
          Sign in to like this story. <Link to="/signin" state={{ from: location }}>Sign in</Link>
          {' or '}<Link to="/signup" state={{ from: location }}>create an account</Link>.
        </p>
      )}
      {likeError && <p className={styles.likeError} role="alert">{likeError}</p>}
      {post.tags?.length > 0 && <div className={styles.articleTags}>{post.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
      <div className={styles.articleBody}>{post.content.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      <div className={styles.articleEnd}>— End of story —</div>
    </article>
  )
}

export function MyPostsPage() {
  const { user } = useAuth()
  const [posts, setPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPosts = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const result = await api.listMyPosts()
      setPosts(result.posts)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { void Promise.resolve().then(loadPosts) }, [loadPosts])

  async function handleDelete(post) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return
    setError('')
    setMessage('')
    try {
      await api.deletePost(post.id)
      setPosts((current) => current.filter((item) => item.id !== post.id))
      setMessage('Your story has been deleted.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <section className={styles.dashboard}>
      <div className={styles.pageTopline}>
        <div><p className={styles.eyebrow}>YOUR CORNER OF THE JOURNAL</p><h1>My stories</h1></div>
        <Link className={styles.primaryLink} to="/posts/new">Write a story <span aria-hidden="true">↗</span></Link>
      </div>
      <p className={styles.welcome}>A collection of your thoughts, {user.name.split(' ')[0]}.</p>
      <Notice>{error}</Notice>
      <Notice tone="success" role="status">{message}</Notice>
      {isLoading ? <Loading label="Loading your stories" /> : null}
      {!isLoading && !error && posts.length === 0 && (
        <EmptyState title="Your first story is waiting">Start with something small you noticed today.</EmptyState>
      )}
      {!isLoading && posts.length > 0 && (
        <div className={styles.myPosts}>
          {posts.map((post, index) => (
            <article key={post.id} className={styles.myPostRow}>
              <div><p className={styles.kicker}>{formatDate(post.updatedAt === post.createdAt ? post.createdAt : post.updatedAt)}{post.updatedAt !== post.createdAt && ' · EDITED'}</p><h2><Link to={`/posts/${post.id}`}>{post.title}</Link></h2><p>{post.content.slice(0, 130)}{post.content.length > 130 ? '…' : ''}</p></div>
              <div className={styles.postActions}>
                <Link to={`/posts/${post.id}/edit`} aria-label={`Edit ${post.title}`}>Edit</Link>
                <button type="button" onClick={() => handleDelete(post)} aria-label={`Delete ${post.title}`}>Delete</button>
              </div>
              <span className={styles.rowNumber}>{String(index + 1).padStart(2, '0')}</span>
            </article>
          ))}
        </div>
      )}
      {error && <button className={styles.retry} type="button" onClick={loadPosts}>Try again</button>}
    </section>
  )
}

export function PostEditorPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { isLoading, error, run } = useRequest()
  const [initialValues, setInitialValues] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [isLoadingPost, setIsLoadingPost] = useState(Boolean(id))

  useEffect(() => {
    if (!id) return
    let active = true
    api.getPost(id)
      .then(({ post }) => {
        if (!active) return
        if (post.authorId !== user.id) {
          setLoadError('You can only edit your own stories.')
          return
        }
        setInitialValues({ title: post.title, content: post.content, tags: post.tags ?? [] })
      })
      .catch((requestError) => { if (active) setLoadError(requestError.message) })
      .finally(() => { if (active) setIsLoadingPost(false) })
    return () => { active = false }
  }, [id, user.id])

  async function handleSubmit(fields) {
    const result = await run(() => id ? api.updatePost(id, fields) : api.createPost(fields))
    if (result?.post) navigate(`/posts/${result.post.id}`)
  }

  if (isLoadingPost) return <Loading label="Loading your draft" />
  if (loadError) return <section className={styles.messagePage}><Notice>{loadError}</Notice><Link to="/my-posts">Back to my stories</Link></section>

  return (
    <section className={styles.editorPage}>
      <Link className={styles.backLink} to={id ? '/my-posts' : '/'}>← {id ? 'Back to my stories' : 'Back to the journal'}</Link>
      <p className={styles.eyebrow}>{id ? 'A STORY IN PROGRESS' : 'MAKE A LITTLE SPACE'}</p>
      <h1>{id ? 'Edit your story' : 'Put it into words.'}</h1>
      <p className={styles.editorIntro}>Write what you noticed. It does not have to be finished all at once.</p>
      <PostForm initialValues={initialValues ?? undefined} submitLabel={id ? 'Save changes' : 'Publish story'} onSubmit={handleSubmit} error={error} isLoading={isLoading} />
    </section>
  )
}
