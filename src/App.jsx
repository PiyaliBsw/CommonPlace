import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { AuthPage } from './auth/AuthPages'
import { AppLayout } from './components/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { DiscoverPage, MyPostsPage, PostDetailsPage, PostEditorPage } from './posts/PostsPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DiscoverPage />} />
            <Route path="posts/:id" element={<PostDetailsPage />} />
            <Route path="signin" element={<AuthPage mode="signin" />} />
            <Route path="signup" element={<AuthPage mode="signup" />} />
            <Route path="my-posts" element={<ProtectedRoute><MyPostsPage /></ProtectedRoute>} />
            <Route path="posts/new" element={<ProtectedRoute><PostEditorPage /></ProtectedRoute>} />
            <Route path="posts/:id/edit" element={<ProtectedRoute><PostEditorPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
