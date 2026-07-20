import { useAppDispatch, useAppSelector } from "./storeHooks";
import { logout, setCredentials } from "@/store/slices/authSlice";

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const { token, user, isAuthenticated } = useAppSelector((state) => state.auth);

  return {
    token,
    user,
    isAuthenticated,
    setCredentials: (token: string, user: { email: string; full_name: string; language_preference: string }) =>
      dispatch(setCredentials({ token, user })),
    logout: () => dispatch(logout()),
  };
};
