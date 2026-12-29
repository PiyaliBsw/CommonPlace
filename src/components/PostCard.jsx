import { Link } from 'react-router-dom'
import styles from './PostCard.module.css'
import { formatDate } from '../utils/date'

export function PostCard({ post, index = 0 }) {
  const excerpt = post.content.length > 150 ? `${post.content.slice(0, 150).trim()}…` : post.content
  return (
    <article className={styles.card}>
      <div className={`${styles.art} ${styles[`art${(index % 4) + 1}`]}`} aria-hidden="true">
        <span>{['A moment to notice', 'Notes from the garden', 'The everyday edit', 'Small beginnings'][index % 4]}</span>
        <i />
      </div>
      <div className={styles.copy}>
        <p className={styles.kicker}>FIELD NOTES <span>·</span> {formatDate(post.createdAt)}</p>
        <h2><Link to={`/posts/${post.id}`}>{post.title}</Link></h2>
        <p className={styles.excerpt}>{excerpt}</p>
        <Link className={styles.readLink} to={`/posts/${post.id}`}>Read story <span aria-hidden="true">↗</span></Link>
      </div>
    </article>
  )
}
