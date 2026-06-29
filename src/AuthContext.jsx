import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext();

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    // Mock user to bypass login screen
    const [currentUser, setCurrentUser] = useState({
        uid: 'local-user',
        email: 'local@user.com'
    });
    const [loading, setLoading] = useState(false);

    function signup(email, password) {
        console.log("Mock signup", email);
        return Promise.resolve();
    }

    function login(email, password) {
        console.log("Mock login", email);
        return Promise.resolve();
    }

    function logout() {
        console.log("Mock logout");
        // Optional: clear local storage on logout if desired? 
        // For this prototype, we likely just want to stay logged in.
        return Promise.resolve();
    }

    const value = {
        currentUser,
        signup,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {loading ? <div className="flex items-center justify-center min-h-screen">Loading...</div> : children}
        </AuthContext.Provider>
    );
}
