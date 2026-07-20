import { useAppDispatch, useAppSelector } from "./storeHooks";
import {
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
} from "@/store/slices/sessionSlice";

export const useSession = () => {
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.session);
  const user = useAppSelector((state) => state.auth.user);

  // Return the active session language, defaulting to user's preference
  const language = session.language || user?.language_preference || "en";

  return {
    ...session,
    language,
    setLanguage: (lang: string) => dispatch(setLanguage(lang)),
    setSessionId: (id: string | null) => dispatch(setSessionId(id)),
    addSymptom: (s: string) => dispatch(addSymptom(s)),
    removeSymptom: (s: string) => dispatch(removeSymptom(s)),
    addDrug: (d: string) => dispatch(addDrug(d)),
    removeDrug: (d: string) => dispatch(removeDrug(d)),
    addUploadedFile: (file: { name: string; type: string; size: number; base64?: string }) =>
      dispatch(addUploadedFile(file)),
    clearUploadedFiles: () => dispatch(clearUploadedFiles()),
    setStep: (step: number) => dispatch(setStep(step)),
    resetSession: () => dispatch(resetSession()),
  };
};
