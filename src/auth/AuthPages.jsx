import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'
import { useRequest } from '../hooks/useRequest'
import { Notice } from '../components/Notice'
import styles from './AuthPages.module.css'

export function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const { signin, signup } = useAuth()
  const { isLoading, error, run } = useRequest()
  const navigate = useNavigate()
  const location = useLocation()
  const [validation, setValidation] = useState({})
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const errors = {}
    if (isSignup && name.trim().length < 2) errors.name = 'Your name needs at least 2 characters.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (password.length < (isSignup ? 8 : 1)) {
      errors.password = isSignup ? 'Use at least 8 characters for your password.' : 'Enter your password.'
    }
    if (isSignup && (!/[a-z]/i.test(password) || !/\d/.test(password))) {
      errors.password = 'Your password needs at least one letter and one number.'
    }
    setValidation(errors)
    if (Object.keys(errors).length > 0) {
      return
    }
    const operation = isSignup
      ? () => signup({ name: name.trim(), email: email.trim(), password })
      : () => signin({ email: email.trim(), password })
    const user = await run(operation)
    if (user) navigate(location.state?.from?.pathname || '/', { replace: true })
  }

  return (
    <section className={styles.authPage}>
      <div className={styles.authArt}>
        <span className={styles.artCircle} />
        <span className={styles.artWords}>a place<br />to begin</span>
        <span className={styles.artCaption}>EVERY STORY HAS A FIRST LINE</span>
      </div>
      <div className={styles.authFormWrap}>
        <p className={styles.eyebrow}>{isSignup ? 'PULL UP A CHAIR' : 'WELCOME BACK'}</p>
        <h1>{isSignup ? 'Make yourself at home.' : 'Good to have you back.'}</h1>
        <p className={styles.intro}>{isSignup ? 'Create a little corner for the things you notice.' : 'Come back to the stories and thoughts you care about.'}</p>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Notice>{error}</Notice>
          {isSignup && <div className={styles.field}>
            <label htmlFor="name">Your name</label>
            <input id="name" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={60} aria-invalid={Boolean(validation.name)} aria-describedby={validation.name ? 'name-error' : undefined} />
            {validation.name && <span id="name-error" className={styles.validation}>{validation.name}</span>}
          </div>}
          <div className={styles.field}>
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} aria-invalid={Boolean(validation.email)} aria-describedby={validation.email ? 'email-error' : undefined} />
            {validation.email && <span id="email-error" className={styles.validation}>{validation.email}</span>}
          </div>
          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={isSignup ? 8 : undefined} maxLength={128} aria-invalid={Boolean(validation.password)} aria-describedby={validation.password ? 'password-error' : isSignup ? 'password-hint' : undefined} />
            {validation.password ? <span id="password-error" className={styles.validation}>{validation.password}</span> : isSignup && <span id="password-hint" className={styles.hint}>At least 8 characters, including a number.</span>}
          </div>
          <button className={styles.submit} type="submit" disabled={isLoading}>{isLoading ? 'One moment…' : isSignup ? 'Create your account' : 'Sign in'} <span aria-hidden="true">↗</span></button>
        </form>
        <p className={styles.switchMode}>{isSignup ? 'Already have a seat here?' : 'New around here?'}{' '}
          <Link to={isSignup ? '/signin' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </div>
    </section>
  )
}
