import { createContext } from 'react'

/**
 * Holds { user, token, isAuthenticated, login, signup, logout }.
 * The value is provided by AuthProvider; read it with the useAuth() hook.
 */
const AuthContext = createContext(null)

export default AuthContext
