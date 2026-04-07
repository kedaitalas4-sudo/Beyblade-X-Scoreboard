import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { ensureAdmins, verifyAdmin } from "@/lib/auth";

interface AuthContextType {
  isAdmin: boolean;
  currentUser: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isAdmin: false,
  currentUser: null,
  login: async () => false,
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("bey_admin_user");
    if (saved) {
      setIsAdmin(true);
      setCurrentUser(saved);
    }
    ensureAdmins().catch(console.error);
  }, []);

  async function login(username: string, password: string): Promise<boolean> {
    const ok = await verifyAdmin(username, password);
    if (ok) {
      setIsAdmin(true);
      setCurrentUser(username);
      sessionStorage.setItem("bey_admin_user", username);
    }
    return ok;
  }

  function logout() {
    setIsAdmin(false);
    setCurrentUser(null);
    sessionStorage.removeItem("bey_admin_user");
  }

  return (
    <AuthContext.Provider value={{ isAdmin, currentUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
