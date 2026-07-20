import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import sessionReducer from "./slices/sessionSlice";
import outputReducer from "./slices/outputSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    session: sessionReducer,
    output: outputReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;
export type AppGetState = typeof store.getState;
