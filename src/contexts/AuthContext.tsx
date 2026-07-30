import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type AppRole = "admin" | "employee";

interface User {
  id: string;
  username: string;
  role: AppRole;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => void;
  isAdmin: boolean;
  displayName: string | null;
  role: AppRole | null;
  createUser: (username: string, password: string, role: AppRole) => Promise<{ error: Error | null }>;
  deleteUser: (userId: string) => Promise<{ error: Error | null }>;
  updateUserRole: (userId: string, role: AppRole) => Promise<{ error: Error | null }>;
  getAllUsers: () => User[];
}

// Demo users stored in localStorage
const USERS_KEY = "twelve_users";
const CURRENT_USER_KEY = "currentUser";

// Default demo users
const defaultUsers: Array<User & { password: string }> = [
  { id: "1", username: "admin", password: "admin123", role: "admin" },
  { id: "2", username: "employee", password: "employee123", role: "employee" },
];

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize users in localStorage if not present
  useEffect(() => {
    const storedUsers = localStorage.getItem(USERS_KEY);
    if (!storedUsers) {
      localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
    }
    
    // Check for existing session
    const currentUser = localStorage.getItem(CURRENT_USER_KEY);
    if (currentUser) {
      try {
        const parsed = JSON.parse(currentUser);
        setUser(parsed);
      } catch {
        localStorage.removeItem(CURRENT_USER_KEY);
      }
    }
    
    setLoading(false);
  }, []);

  const getUsers = (): Array<User & { password: string }> => {
    const stored = localStorage.getItem(USERS_KEY);
    return stored ? JSON.parse(stored) : defaultUsers;
  };

  const saveUsers = (users: Array<User & { password: string }>) => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  };

  const signIn = async (username: string, password: string): Promise<{ error: Error | null }> => {
    const users = getUsers();
    const foundUser = users.find(
      (u) => u.username === username && u.password === password
    );

    if (!foundUser) {
      return { error: new Error("Invalid username or password") };
    }

    const userWithoutPassword: User = {
      id: foundUser.id,
      username: foundUser.username,
      role: foundUser.role,
    };

    setUser(userWithoutPassword);
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userWithoutPassword));
    
    return { error: null };
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
  };

  const createUser = async (
    username: string,
    password: string,
    role: AppRole
  ): Promise<{ error: Error | null }> => {
    const users = getUsers();
    
    // Check if username already exists
    if (users.some((u) => u.username === username)) {
      return { error: new Error("Username already exists") };
    }

    const newUser = {
      id: Date.now().toString(),
      username,
      password,
      role,
    };

    users.push(newUser);
    saveUsers(users);
    
    return { error: null };
  };

  const deleteUser = async (userId: string): Promise<{ error: Error | null }> => {
    const users = getUsers();
    
    // Prevent deleting current user
    if (user?.id === userId) {
      return { error: new Error("Cannot delete your own account") };
    }

    const filteredUsers = users.filter((u) => u.id !== userId);
    saveUsers(filteredUsers);
    
    return { error: null };
  };

  const updateUserRole = async (
    userId: string,
    newRole: AppRole
  ): Promise<{ error: Error | null }> => {
    const users = getUsers();
    const userIndex = users.findIndex((u) => u.id === userId);
    
    if (userIndex === -1) {
      return { error: new Error("User not found") };
    }

    users[userIndex].role = newRole;
    saveUsers(users);

    // Update current user if it's the same
    if (user?.id === userId) {
      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updatedUser));
    }
    
    return { error: null };
  };

  const getAllUsers = (): User[] => {
    return getUsers().map(({ password, ...user }) => user);
  };

  const value: AuthContextType = {
    user,
    loading,
    signIn,
    signOut,
    isAdmin: user?.role === "admin",
    displayName: user?.username || null,
    role: user?.role || null,
    createUser,
    deleteUser,
    updateUserRole,
    getAllUsers,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
