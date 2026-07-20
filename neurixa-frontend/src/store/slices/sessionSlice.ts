import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface SessionState {
  session_id: string | null;
  symptoms: string[];
  drugNames: string[];
  uploadedFiles: { name: string; type: string; size: number; base64?: string }[];
  currentStep: number;
  language: string;
}

const initialState: SessionState = {
  session_id: null,
  symptoms: [],
  drugNames: [],
  uploadedFiles: [],
  currentStep: 1,
  language: "en",
};

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    setSessionId: (state, action: PayloadAction<string | null>) => {
      state.session_id = action.payload;
    },
    setLanguage: (state, action: PayloadAction<string>) => {
      state.language = action.payload;
    },
    addSymptom: (state, action: PayloadAction<string>) => {
      if (!state.symptoms.includes(action.payload.trim())) {
        state.symptoms.push(action.payload.trim());
      }
    },
    removeSymptom: (state, action: PayloadAction<string>) => {
      state.symptoms = state.symptoms.filter((s) => s !== action.payload);
    },
    addDrug: (state, action: PayloadAction<string>) => {
      if (!state.drugNames.includes(action.payload.trim())) {
        state.drugNames.push(action.payload.trim());
      }
    },
    removeDrug: (state, action: PayloadAction<string>) => {
      state.drugNames = state.drugNames.filter((d) => d !== action.payload);
    },
    addUploadedFile: (
      state,
      action: PayloadAction<{ name: string; type: string; size: number; base64?: string }>
    ) => {
      state.uploadedFiles.push(action.payload);
    },
    clearUploadedFiles: (state) => {
      state.uploadedFiles = [];
    },
    setStep: (state, action: PayloadAction<number>) => {
      state.currentStep = action.payload;
    },
    resetSession: (state) => {
      state.session_id = null;
      state.symptoms = [];
      state.drugNames = [];
      state.uploadedFiles = [];
      state.currentStep = 1;
      state.language = "en";
    },
  },
});

export const {
  setSessionId,
  setLanguage,
  addSymptom,
  removeSymptom,
  addDrug,
  removeDrug,
  addUploadedFile,
  clearUploadedFiles,
  setStep,
  resetSession,
} = sessionSlice.actions;

export default sessionSlice.reducer;
