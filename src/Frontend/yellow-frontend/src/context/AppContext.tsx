import { createContext, useContext, useState, useEffect } from 'react'
 
interface User {
  id: number
  name: string
  email: string
  role: string       
}
 
interface AppContextType {
  user: User | null
  cart: any[]
  setUser: (user: User, token: string) => void
  setCart: (cart: any[]) => void
  logout: () => void
}
 
const AppContext = createContext<AppContextType | null>(null)
 
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })
  const [cart, setCart] = useState<any[]>([])
 
  const setUser = (userData: User, token: string) => {
    localStorage.setItem('user', JSON.stringify(userData))  
    localStorage.setItem('token', token)
    setUserState(userData)
  }
 
  const logout = () => {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    setUserState(null)
    setCart([])
  }
 
  return (
    <AppContext.Provider value={{ user, cart, setUser, setCart, logout }}>
      {children}
    </AppContext.Provider>
  )
}
 
export function useApp() {
  return useContext(AppContext)!
}
