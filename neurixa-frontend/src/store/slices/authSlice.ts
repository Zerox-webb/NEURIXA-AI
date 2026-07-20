import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UserProfile {
  email: string;
  full_name: string;
  language_preference: string;
}

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
}

const getInitialState = (): AuthState => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("neurixa_token");
    const userJson = localStorage.getItem("neurixa_user");
    if (token) {
      try {
        const user = userJson ? JSON.parse(userJson) : null;
        return {
          token,
          user,
          isAuthenticated: true,
        };
      } catch (e) {
        localStorage.removeItem("neurixa_token");
        localStorage.removeItem("neurixa_user");
      }
    }
  }
  return {
    token: null,
    user: null,
    isAuthenticated: false,
  };
};

const authSlice = createSlice({
  name: "auth",
  initialState: getInitialState(),
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ token: string; user: UserProfile }>
    ) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      if (typeof window !== "undefined") {
        localStorage.setItem("neurixa_token", action.payload.token);
        localStorage.setItem("neurixa_user", JSON.stringify(action.payload.user));
      }
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      if (typeof window !== "undefined") {
        localStorage.removeItem("neurixa_token");
        localStorage.removeItem("neurixa_user");
      }
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
