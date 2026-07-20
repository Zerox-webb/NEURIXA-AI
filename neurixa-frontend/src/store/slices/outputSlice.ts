import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { FinalOutput } from "@/types/neurixa";

interface OutputState {
  finalOutput: FinalOutput | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: OutputState = {
  finalOutput: null,
  isLoading: false,
  error: null,
};

const outputSlice = createSlice({
  name: "output",
  initialState,
  reducers: {
    setOutput: (state, action: PayloadAction<FinalOutput | null>) => {
      state.finalOutput = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    resetOutputState: (state) => {
      state.finalOutput = null;
      state.isLoading = false;
      state.error = null;
    },
  },
});

export const { setOutput, setLoading, setError, resetOutputState } = outputSlice.actions;
export default outputSlice.reducer;
