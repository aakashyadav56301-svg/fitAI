
type SignupDraft = {
  email: string;
  password: string;
  confirmPassword: string;
  name?: string;
};

type LoginDraft = {
  email: string;
  password: string;
};

let signupDraft: SignupDraft | null = null;
let loginDraft: LoginDraft | null = null;

export const authDraft = {
  setSignup(
    email: string,
    password: string,
    confirmPassword: string,
    name?: string
  ) {
    signupDraft = { email, password, confirmPassword, name };
  },

  getSignup() {
    return signupDraft;
  },

  clearSignup() {
    signupDraft = null;
  },

  setLogin(email: string, password: string) {
    loginDraft = { email, password };
  },

  getLogin() {
    return loginDraft;
  },

  clearLogin() {
    loginDraft = null;
  },
};
