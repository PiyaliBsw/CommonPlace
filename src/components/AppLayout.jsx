import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { Notice } from './Notice'
import { ChatWidget } from './ChatWidget'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const { user, signout, loadError, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [signoutError, setSignoutError] = useState('')

  async function handleSignout() {
    try {
      await signout()
      setSignoutError('')
      navigate('/', { replace: true })
    } catch (error) {
      setSignoutError(error.message)
    }
  }

  return (
    <>
      <a className={styles.skipLink} href="#main">Skip to content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} to="/" aria-label="Commonplace home">
            <span className={styles.brandMark} aria-hidden="true">c.</span>
            commonplace
          </Link>
          <nav className={styles.nav} aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => isActive ? styles.active : undefined}>Discover</NavLink>
            {user && <NavLink to="/my-posts" className={({ isActive }) => isActive ? styles.active : undefined}>My posts</NavLink>}
            {user ? (
              <>
                <Link className={styles.writeLink} to="/posts/new">Write a post <span aria-hidden="true">↗</span></Link>
                <span className={styles.userName}>Hi, {user.name.split(' ')[0]}</span>
                <button className={styles.textButton} type="button" onClick={handleSignout}>Sign out</button>
              </>
            ) : (
              <>
                <NavLink to="/signin" className={({ isActive }) => isActive ? styles.active : undefined}>Sign in</NavLink>
                <Link className={styles.writeLink} to="/signup">Join the journal <span aria-hidden="true">↗</span></Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className={styles.main}>
        <div className={styles.globalNotice}>
          <Notice>{loadError || signoutError}</Notice>
          {loadError && <button type="button" onClick={refreshUser}>Retry session check</button>}
        </div>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <Link className={styles.footerBrand} to="/">commonplace</Link>
        <span>A quieter corner of the internet.</span>
        <span>© {new Date().getFullYear()} Commonplace Journal</span>
      </footer>
      <ChatWidget />
    </>
  )
}
