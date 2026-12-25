import { createContext, useState, useEffect } from 'react'

const AuthContext = createContext()

export { AuthContext }

function readStorage(key, fallback, storage = localStorage) {
    const savedValue = storage.getItem(key)
    if (!savedValue) return fallback

    try {
        return JSON.parse(savedValue)
    } catch (error) {
        console.error(`Não foi possível ler os dados salvos em "${key}":`, error)
        storage.removeItem(key)
        return fallback
    }
}

function getPublicUser(user) {
    const publicUser = { ...user }
    delete publicUser.senha
    delete publicUser.confirmarSenha
    return publicUser
}

export function AuthProvider({ children }) {
    const [users, setUsers] = useState(() => {
        const savedUsers = readStorage('users', [])
        return Array.isArray(savedUsers)
            ? savedUsers
                .filter(savedUser => savedUser && typeof savedUser === 'object')
                .map(savedUser => {
                    const user = { ...savedUser }
                    delete user.confirmarSenha
                    if (typeof user.email === 'string') {
                        user.email = user.email.trim().toLowerCase()
                    }
                    return user
                })
            : []
    })

    const [user, setUser] = useState(() => {
        const savedUser = readStorage('sessionUser', null, sessionStorage)
            ?? readStorage('sessionUser', null)
            ?? readStorage('currentUser', null)
        localStorage.removeItem('currentUser')
        if (!savedUser || typeof savedUser !== 'object') return null

        const matchingUser = users.find(
            registeredUser =>
                registeredUser.id === savedUser.id &&
                typeof savedUser.email === 'string' &&
                registeredUser.email === savedUser.email.trim().toLowerCase()
        )

        if (!matchingUser) {
            localStorage.removeItem('sessionUser')
            localStorage.removeItem('currentUser')
            sessionStorage.removeItem('sessionUser')
            return null
        }

        return getPublicUser(matchingUser)
    })

    useEffect(() => {
        localStorage.setItem('users', JSON.stringify(users))
    }, [users])

    const register = (userData) => {
        const email = userData.email.trim().toLowerCase()
        const existingUser = users.find(u => u.email === email)
        if (existingUser) {
            throw new Error('Email já cadastrado')
        }

        const newUser = {
            id: Date.now(),
            nome: userData.nome.trim(),
            email,
            senha: userData.senha,
            telefone: userData.telefone?.trim() ?? '',
            createdAt: new Date().toISOString()
        }

        setUsers([...users, newUser])
        return getPublicUser(newUser)
    }

    const login = (email, password, rememberMe = true) => {
        const normalizedEmail = email.trim().toLowerCase()
        const matchingUser = users.find(
            registeredUser =>
                registeredUser.email === normalizedEmail &&
                registeredUser.senha === password
        )
        if (!matchingUser) {
            throw new Error('Email ou senha incorretos')
        }

        const publicUser = getPublicUser(matchingUser)
        setUser(publicUser)
        localStorage.removeItem('currentUser')
        localStorage.removeItem('sessionUser')
        sessionStorage.removeItem('sessionUser')
        const storage = rememberMe ? localStorage : sessionStorage
        storage.setItem('sessionUser', JSON.stringify(publicUser))
        return publicUser
    }

    const logout = () => {
        setUser(null)
        localStorage.removeItem('sessionUser')
        localStorage.removeItem('currentUser')
        sessionStorage.removeItem('sessionUser')
    }

    return (
        <AuthContext.Provider value={{
            user,
            isAuthenticated: Boolean(user),
            register,
            login,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    )
}
